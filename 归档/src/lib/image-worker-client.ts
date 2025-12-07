/// <reference lib="webworker" />

import { fileToTransferable } from "./paste-core"

type RPCType = "thumbnail" | "heic2png"
let __msgId = 0
const __pending = new Map<number, (v: any) => void>()

export type WorkerSpecifier = URL | string

export function createImageWorkerClient(workerSpecifier: WorkerSpecifier) {
  let worker: Worker
  try {
    worker = new Worker(workerSpecifier as any, { type: "module" })
  } catch (e) {
    const hint =
      typeof workerSpecifier === "string"
        ? `收到字符串 "${workerSpecifier}"。如果请求返回 404 或返回的是 HTML，请改用 Vite 的 '?worker&url' 导入。`
        : `收到 URL ${workerSpecifier.toString()}。请确认该文件位于 src/ 目录下`

    throw new Error(`创建模块 worker 失败。${hint}\n原始错误：${String(e)}`)
  }

  worker.onmessage = (e: MessageEvent) => {
    const { id, ok, payload, error } = e.data || {}
    const resolver = __pending.get(id)

    if (!resolver) return

    __pending.delete(id)

    if (ok) resolver({ ok: true, payload })
    else resolver({ ok: false, error })
  }

  function callWorker<T = any>(type: RPCType, payload: any): Promise<T> {
    return new Promise((resolve, reject) => {
      const id = ++__msgId
      __pending.set(id, (res) => {
        if (res.ok) resolve(res.payload as T)
        else reject(res.error ?? new Error("worker error"))
      })
      worker.postMessage({ id, type, payload }, payload?.transfer ?? [])
    })
  }

  async function makeThumbnail(file: File, max = 640): Promise<Blob> {
    const buf = await fileToTransferable(file)
    const { buffer, type } = await callWorker<{
      buffer: ArrayBuffer
      type: string
    }>("thumbnail", { buffer: buf, type: file.type, max, transfer: [buf] })

    return new Blob([buffer], { type })
  }

  async function heicToPng(file: File): Promise<File> {
    const buf = await fileToTransferable(file)
    const { buffer, type, name } = await callWorker<{
      buffer: ArrayBuffer
      type: string
      name: string
    }>("heic2png", { buffer: buf, name: file.name, transfer: [buf] })

    const blob = new Blob([buffer], { type })
    const outName = (name || file.name).replace(/\.(heic|heif)$/i, ".png")

    return new File([blob], outName, { type })
  }

  return { worker, callWorker, makeThumbnail, heicToPng }
}
