/// <reference lib="webworker" />

import heic2any from "heic2any"

type Req =
  | {
      id: number
      type: "thumbnail"
      payload: { buffer: ArrayBuffer; type: string; max: number }
    }
  | {
      id: number
      type: "heic2png"
      payload: { buffer: ArrayBuffer; name: string }
    }

type Res = { id: number; ok: true; payload: any } | { id: number; ok: false; error: string }

self.onmessage = async (e: MessageEvent<Req>) => {
  const msg = e.data

  try {
    if (msg.type === "thumbnail") {
      const { buffer, type, max } = msg.payload
      const inputBlob = new Blob([buffer], { type })
      const out = await makeThumbnailInWorker(inputBlob, max)
      const outBuf = await out.arrayBuffer()

      postOk(msg.id, { buffer: outBuf, type: out.type }, [outBuf])

      return
    }

    if (msg.type === "heic2png") {
      const { buffer, name } = msg.payload
      // 标注类型仅作参考
      const input = new Blob([buffer], { type: "image/heic" })
      const outBlob = await heicToPngInWorker(input)
      const outBuf = await outBlob.arrayBuffer()

      postOk(msg.id, { buffer: outBuf, type: outBlob.type || "image/png", name }, [outBuf])

      return
    }

    throw new Error("未知的消息类型")
  } catch (err: any) {
    postErr(msg.id, err?.message || String(err))
  }
}

function postOk(id: number, payload: any, transfer: Transferable[] = []) {
  const res: Res = { id, ok: true, payload }
  ;(self as any).postMessage(res, transfer)
}

function postErr(id: number, error: string) {
  const res: Res = { id, ok: false, error }
  ;(self as any).postMessage(res)
}

async function makeThumbnailInWorker(input: Blob, max = 640): Promise<Blob> {
  // Worker 环境通常可用 createImageBitmap，性能与主线程一致但不阻塞 UI
  const bitmap = await createImageBitmap(input)
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height))
  const w = Math.max(1, Math.round(bitmap.width * scale))
  const h = Math.max(1, Math.round(bitmap.height * scale))

  if (typeof (self as any).OffscreenCanvas === "function") {
    const off = new (self as any).OffscreenCanvas(w, h)
    const ctx = off.getContext("2d") as OffscreenCanvasRenderingContext2D
    ctx.drawImage(bitmap, 0, 0, w, h)
    // 用 JPEG，体积更小；若想无损可改为 image/png
    const blob = await off.convertToBlob({
      type: "image/jpeg",
      quality: 0.85,
    })

    return blob
  }

  return input
}

async function heicToPngInWorker(input: Blob): Promise<Blob> {
  const out = await heic2any({ blob: input, toType: "image/png" })
  const blob: Blob = Array.isArray(out) ? out[0] : out

  if (!(blob instanceof Blob)) {
    throw new Error("heic2any 返回结果不是 Blob")
  }

  return blob
}
