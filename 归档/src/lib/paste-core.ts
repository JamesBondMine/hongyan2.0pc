// 轻量工具：类型判别、空闲调度、零拷贝读取

export const looksLikeImage = (f: File) =>
  f.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|tiff?|ico|heic|heif)$/i.test(f.name || "")

export const looksLikeHeic = (f: File) => /image\/hei[cf]/i.test(f.type) || /\.(heic|heif)$/i.test(f.name || "")

export type Idle = (cb: () => void) => void

export function createIdle(): Idle {
  return "requestIdleCallback" in window ? (cb) => (window as any).requestIdleCallback(cb) : (cb) => setTimeout(cb, 0)
}

export function fileToTransferable(file: File) {
  return new Promise<ArrayBuffer>((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(fr.result as ArrayBuffer)
    fr.onerror = reject
    fr.readAsArrayBuffer(file)
  })
}
