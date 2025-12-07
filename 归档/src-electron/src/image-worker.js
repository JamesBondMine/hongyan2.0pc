const { parentPort, workerData } = require("worker_threads")
const { nativeImage } = require("electron")
const fs = require("fs/promises")

;(async () => {
  try {
    const buf = await fs.readFile(workerData.filePath)
    let img = nativeImage.createFromBuffer(buf)
    if (img.isEmpty()) throw new Error("无法解码图片")

    const { width, height } = img.getSize()
    const pixels = width * height
    if (pixels > workerData.maxPixels) {
      const scale = Math.sqrt(workerData.maxPixels / pixels)
      img = img.resize({ width: Math.max(1, Math.floor(width * scale)) })
    }

    const png = img.toPNG()
    parentPort.postMessage({ ok: true, png })
  } catch (e) {
    parentPort.postMessage({ ok: false, err: e.message || String(e) })
  }
})()
