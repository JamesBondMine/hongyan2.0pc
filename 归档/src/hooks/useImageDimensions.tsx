//获取图片 宽度 高度
import { useCallback } from "react"

function getImageDimensions(file: File): Promise<{ width: number; height: number; size: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = function (event) {
      const img = new Image()
      img.onload = function () {
        resolve({
          width: img.width,
          height: img.height,
          size: file.size,
        })
      }
      img.onerror = function () {
        reject("无法读取图片尺寸")
      }
      img.src = event.target?.result as string
    }
    reader.onerror = function () {
      reject("无法读取图片文件")
    }
    reader.readAsDataURL(file)
  })
}

export function useImageDimensions() {
  return useCallback((file: File) => getImageDimensions(file), [])
}

function compressImage(canvas: HTMLCanvasElement, quality: number): Promise<string> {
  return new Promise((resolve) => {
    canvas.toBlob(
      (blob) => {
        const reader = new FileReader()
        reader.onloadend = () => {
          resolve(reader.result as string)
        }
        reader.readAsDataURL(blob!)
      },
      "image/jpeg",
      quality,
    )
  })
}

export function useCompressImage() {
  return useCallback((canvas: HTMLCanvasElement, quality: number) => compressImage(canvas, quality), [])
}
