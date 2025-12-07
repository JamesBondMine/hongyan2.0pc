import { session } from "~/session"
import { copyImageToClipboard } from "~/utils"
import { getCacheImgByUrl } from "~/utils/fileCache"

// TODO: 复制图片 windows 无法快速复制,还会阻塞主进程 暂时不用
/**
 * 优化的图片复制功能
 * 优先使用 Electron 主进程的高效复制方案，降级到原有方案
 *
 * 性能优化：
 * 1. 异步非阻塞处理
 * 2. 避免重复解密
 * 3. 提供用户反馈
 *
 * @param imageUrl 图片 URL
 * @returns Promise<boolean> 复制是否成功
 */
export async function optimizedImageCopy(imageUrl: string): Promise<boolean> {
  try {
    if (!imageUrl) {
      console.error("图片 URL 不能为空")

      return false
    }

    // 显示复制进度提示
    // showCopyProgress("正在准备图片...")

    // 获取缓存的图片 URL
    const imgUrl = await getCacheImgByUrl(imageUrl)
    console.log("=>(optimizedImageCopy.ts) 原始图片 URL:", imgUrl)

    // console.log("=>(optimizedImageCopy.ts) 缓存图片 URL:", imgUrl)

    // 若是第一次接收的图片 imgUrl 会返回 blob:http://localhost:1420/d88debc4-8d5e-4ee4-b0ce-fc43870d0666

    // 优先使用 Electron 主进程方案（适用于 file:// 协议的本地文件）
    if (imgUrl && imgUrl.startsWith("file://")) {
      // 将 file:// URL 转换为本地文件路径
      const filePath = decodeURIComponent(imgUrl.replace("file://", ""))

      // 调用优化后的 Electron 主进程图片复制接口
      if (window.__ELECTRON_CONTEXT_BRIDGE__?.copyImageToClipboardAsync && session.platform === "MAC") {
        console.log("使用 Electron 主进程复制图片")
        showCopyProgress("正在复制图片...")

        const result = await window.__ELECTRON_CONTEXT_BRIDGE__.copyImageToClipboardAsync(filePath)

        if (result.success) {
          console.log("图片复制成功 (Electron 主进程):", result.message)
          hideCopyProgress()

          return true
        } else {
          console.error("Electron 主进程复制失败:", result.message)
          // 继续降级到原有方案
        }
      }
    }

    // 处理 blob URL（如 blob:http://localhost:1420/07568fe3-1104-4c50-954f-ebc6cdcb0f8a）
    if (imgUrl && imgUrl.startsWith("blob:")) {
      console.log("处理 blob URL 复制图片:", imgUrl)
      showCopyProgress("正在处理图片数据...")

      try {
        // 异步获取图片数据，避免阻塞主线程
        const blob = await fetchBlobAsync(imgUrl)

        showCopyProgress("正在复制到剪贴板...")

        // 使用 Clipboard API 复制图片
        if (navigator.clipboard && navigator.clipboard.write) {
          await navigator.clipboard.write([
            new ClipboardItem({
              [blob.type]: blob,
            }),
          ])
          console.log("blob URL 图片复制成功")
          hideCopyProgress()

          return true
        } else {
          // 降级到 canvas 方案
          console.log("使用 canvas 方案复制 blob 图片")
          await copyBlobImageViaCanvas(blob)
          hideCopyProgress()

          return true
        }
      } catch (error) {
        console.error("blob URL 复制失败，降级到原有方案:", error)
        hideCopyProgress()
        // 继续降级到原有方案
      }
    }

    // 降级到原有方案（适用于其他情况）
    console.log("使用降级方案复制图片")
    showCopyProgress("使用备用方案复制...")

    try {
      await copyImageToClipboardAsync(imageUrl)
      hideCopyProgress()

      return true
    } catch (error) {
      hideCopyProgress()
      throw error
    }
  } catch (error) {
    console.error("图片复制失败:", error)
    hideCopyProgress()

    return false
  }
}

/**
 * 通过 Canvas 复制 Blob 图片到剪贴板
 * 用于不支持 Clipboard API 的环境
 *
 * @param blob 图片 Blob 对象
 */
async function copyBlobImageViaCanvas(blob: Blob): Promise<void> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")

    if (!ctx) {
      reject(new Error("无法获取 Canvas 上下文"))

      return
    }

    img.onload = () => {
      canvas.width = img.width
      canvas.height = img.height
      ctx.drawImage(img, 0, 0)

      canvas.toBlob(async (pngBlob) => {
        if (!pngBlob) {
          reject(new Error("Canvas 转换 Blob 失败"))

          return
        }

        try {
          // 尝试使用现代 Clipboard API
          if (navigator.clipboard && navigator.clipboard.write) {
            await navigator.clipboard.write([
              new ClipboardItem({
                "image/png": pngBlob,
              }),
            ])
          } else {
            // 如果都不支持，抛出错误让上层处理
            throw new Error("不支持剪贴板 API")
          }

          resolve()
        } catch (error) {
          reject(error)
        } finally {
          // 清理资源
          URL.revokeObjectURL(img.src)
        }
      }, "image/png")
    }

    img.onerror = () => {
      reject(new Error("图片加载失败"))
    }

    // 创建临时 URL 用于加载图片
    img.src = URL.createObjectURL(blob)
  })
}

/**
 * 异步获取 Blob 数据，避免阻塞主线程
 * @param blobUrl blob URL
 * @returns Promise<Blob>
 */
async function fetchBlobAsync(blobUrl: string): Promise<Blob> {
  return new Promise((resolve, reject) => {
    // 使用 setTimeout 确保异步执行，避免阻塞主线程
    setTimeout(async () => {
      try {
        const response = await fetch(blobUrl)
        const blob = await response.blob()
        resolve(blob)
      } catch (error) {
        reject(error)
      }
    }, 0)
  })
}

/**
 * 异步版本的图片复制到剪贴板
 * @param imageUrl 图片 URL
 */
async function copyImageToClipboardAsync(imageUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    // 使用 setTimeout 确保异步执行
    setTimeout(() => {
      try {
        copyImageToClipboard(imageUrl)
        resolve()
      } catch (error) {
        reject(error)
      }
    }, 0)
  })
}

/**
 * 显示复制进度提示
 * @param message 提示消息
 */
function showCopyProgress(message: string): void {
  console.log("显示复制进度提示:", message)
  // 创建或更新进度提示
  // let progressElement = document.getElementById("image-copy-progress")
  //
  // if (!progressElement) {
  //   progressElement = document.createElement("div")
  //   progressElement.id = "image-copy-progress"
  //   progressElement.style.cssText = `
  //     position: fixed;
  //     top: 20px;
  //     right: 20px;
  //     background: rgba(0, 0, 0, 0.8);
  //     color: white;
  //     padding: 8px 16px;
  //     border-radius: 4px;
  //     font-size: 12px;
  //     z-index: 10000;
  //     pointer-events: none;
  //   `
  //   document.body.appendChild(progressElement)
  // }
  //
  // progressElement.textContent = message
  // progressElement.style.display = "block"
}

/**
 * 隐藏复制进度提示
 */
function hideCopyProgress(): void {
  const progressElement = document.getElementById("image-copy-progress")

  if (progressElement) {
    progressElement.style.display = "none"
    // 延迟移除元素，避免频繁创建/删除
    setTimeout(() => {
      if (progressElement.parentNode) {
        progressElement.parentNode.removeChild(progressElement)
      }
    }, 1000)
  }
}

/**
 * 测试 blob URL 复制功能
 * 用于开发和调试
 *
 * @param blobUrl blob URL，如 "blob:http://localhost:1420/07568fe3-1104-4c50-954f-ebc6cdcb0f8a"
 */
export async function testBlobImageCopy(blobUrl: string): Promise<void> {
  console.log("开始测试 blob URL 复制功能:", blobUrl)

  try {
    const result = await optimizedImageCopy(blobUrl)

    if (result) {
      console.log("✅ blob URL 复制测试成功")
    } else {
      console.log("❌ blob URL 复制测试失败")
    }
  } catch (error) {
    console.error("❌ blob URL 复制测试出错:", error)
  }
}
