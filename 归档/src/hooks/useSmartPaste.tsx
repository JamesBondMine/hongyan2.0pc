import { useEffect, useMemo, useRef, useState, useTransition } from "react"

import { copyImageFromObjectUrl, copyText } from "../lib/clipboard"
import { createImageWorkerClient } from "../lib/image-worker-client"
import { createIdle, looksLikeHeic, looksLikeImage } from "../lib/paste-core"

export type PastedItem = {
  id: string
  name: string
  type: string
  size: number
  url?: string
  thumbUrl?: string
  text?: string
  note?: string
}

export type UseSmartPasteOptions = {
  batchSize?: number
  thumbMax?: number
  workerUrl?: URL
}

export function useSmartPaste(opts: UseSmartPasteOptions) {
  const { batchSize = 2, thumbMax = 640, workerUrl } = opts
  const [items, setItems] = useState<PastedItem[]>([])
  const [logs, setLogs] = useState<Array<{ id: string; msg: string }>>([])
  const [isPending, startTransition] = useTransition()
  const idle = useMemo(createIdle, [])
  const boxRef = useRef<HTMLDivElement>(null)

  const clientRef = useRef<ReturnType<typeof createImageWorkerClient> | null>(null)

  useEffect(() => {
    if (!workerUrl) {
      throw new Error("必须提供 workerUrl")
    }

    const client = createImageWorkerClient(workerUrl)
    clientRef.current = client

    return () => {
      try {
        client.worker.terminate()
      } finally {
        clientRef.current = null
      }
    }
  }, [workerUrl instanceof URL ? workerUrl.href : String(workerUrl)])

  const client = clientRef.current

  function log(msg: string) {
    const entry = {
      id: crypto.randomUUID(),
      msg: new Date().toLocaleTimeString() + " " + msg,
    }
    setLogs((prev) => [entry, ...prev].slice(0, 40))
    console.log("[useSmartPaste]", entry.msg)
  }

  async function processImages(files: File[]) {
    for (let i = 0; i < files.length; i += batchSize) {
      const batch = files.slice(i, i + batchSize)
      await new Promise<void>((r) => requestAnimationFrame(() => r()))

      await Promise.allSettled(
        batch.map(async (file) => {
          try {
            let effective = file

            if (looksLikeHeic(file)) {
              await new Promise<void>((r) => idle(() => r()))

              if (!client) {
                throw new Error("图像处理客户端未初始化")
              }

              effective = await client.heicToPng(file)
            }

            const id = crypto.randomUUID()
            const url = URL.createObjectURL(effective)
            setItems((prev) => [
              {
                id,
                name: effective.name || "image",
                type: effective.type,
                size: effective.size,
                url,
              },
              ...prev,
            ])

            await new Promise<void>((r) =>
              idle(async () => {
                try {
                  if (!client) {
                    throw new Error("图像处理客户端未初始化")
                  }

                  const thumbBlob = await client.makeThumbnail(effective, thumbMax)
                  const thumbUrl = URL.createObjectURL(thumbBlob)
                  setItems((prev) => prev.map((it) => (it.id === id ? { ...it, thumbUrl } : it)))
                  log(`缩略图就绪：${effective.name}（${Math.round(thumbBlob.size / 1024)} KB）`)
                } catch (err) {
                  log(`生成缩略图失败：${effective.name}：${String(err)}`)
                } finally {
                  r()
                }
              }),
            )
          } catch (err) {
            log(`处理图片失败：${String(err)}`)
          }
        }),
      )
    }
  }

  async function copyItemText(it: PastedItem) {
    if (!it.text) return

    const m = await copyText(it.text, "文本")
    log(m)
  }

  async function copyItemImage(it: PastedItem) {
    if (!it.url || !it.type.startsWith("image/")) return

    const m = await copyImageFromObjectUrl(it.url)
    log(m)
  }

  async function copyItemUrl(it: PastedItem) {
    if (!it.url) return

    const m = await copyText(it.url, "预览链接")
    log(m)
  }

  const onPaste = (e: React.ClipboardEvent<HTMLDivElement>) => {
    const t0 = performance.now()
    const cd = e.clipboardData

    if (!cd) return

    const itemsArr = cd.items ? Array.from(cd.items) : []
    const files = cd.files ? Array.from(cd.files) : []
    const fromItems = itemsArr
      .filter((it) => it.kind === "file")
      .map((it) => it.getAsFile())
      .filter((f): f is File => !!f)

    const all = [...fromItems, ...files]
    const imgFiles = all.filter((f) => looksLikeImage(f))

    if (imgFiles.length) {
      e.preventDefault()
      e.stopPropagation()
      requestAnimationFrame(() => {
        startTransition(() => {
          void processImages(imgFiles)
        })
      })
      const dt = Math.round(performance.now() - t0)
      log(`粘贴回调已快速返回（图片已入队），耗时 ${dt}ms`)

      return
    }

    const txt = cd.getData?.("text/plain")

    if (txt) {
      e.preventDefault()
      setItems((prev) => [
        {
          id: crypto.randomUUID(),
          name: "粘贴的文本",
          type: "text/plain",
          size: txt.length,
          text: txt,
          note: txt.slice(0, 200),
        },
        ...prev,
      ])
      const dt = Math.round(performance.now() - t0)
      log(`已粘贴文本（${txt.length} 字符），耗时 ${dt}ms`)
    }
  }

  return {
    boxRef,
    items,
    logs,
    isPending,
    onPaste,
    setItems,
    clearLogs: () => setLogs([]),
    copyItemText,
    copyItemImage,
    copyItemUrl,
  }
}
