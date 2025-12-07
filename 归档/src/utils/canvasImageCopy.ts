import { getCacheImgByUrl } from "~/utils/fileCache"

/**
 * 图片压缩配置选项
 */
interface CompressionOptions {
  /** 最大宽度 */
  maxWidth: number
  /** 最大高度 */
  maxHeight: number
  /** 图片质量 (0.1-1.0) */
  quality: number
  /** 输出格式 */
  format: "image/png" | "image/jpeg" | "image/webp"
  /** 是否启用智能压缩 */
  smartCompression: boolean
}

/**
 * 预设的压缩配置
 */
const COMPRESSION_PRESETS = {
  /** 快速复制 - 最大压缩，最快速度 */
  fast: {
    maxWidth: 1024,
    maxHeight: 1024,
    quality: 0.7,
    format: "image/png" as const,
    smartCompression: true,
  },
  /** 平衡模式 - 平衡质量和性能 */
  balanced: {
    maxWidth: 1536,
    maxHeight: 1536,
    quality: 0.8,
    format: "image/png" as const,
    smartCompression: true,
  },
  /** 高质量 - 保持较好质量 */
  quality: {
    maxWidth: 2048,
    maxHeight: 2048,
    quality: 0.9,
    format: "image/png" as const,
    smartCompression: false,
  },
} as const

/**
 * 默认压缩配置（平衡模式）
 */
const DEFAULT_COMPRESSION: CompressionOptions = COMPRESSION_PRESETS.balanced

/**
 * 验证图片 URL 是否有效
 * @param url 图片 URL
 * @returns 是否有效
 */
function isValidImageUrl(url: string): boolean {
  if (!url || typeof url !== "string") {
    return false
  }

  // 检查基本的 URL 格式
  try {
    if (url.startsWith("blob:") || url.startsWith("file://") || url.startsWith("data:")) {
      return true
    }

    // 尝试创建 URL 对象验证格式
    new URL(url)

    return true
  } catch {
    return false
  }
}

/**
 * 获取 URL 的类型
 * @param url 图片 URL
 * @returns URL 类型描述
 */
function getUrlType(url: string): string {
  if (!url) return "空 URL"

  if (url.startsWith("blob:")) return "Blob URL"

  if (url.startsWith("file://")) return "本地文件 URL"

  if (url.startsWith("data:")) return "Data URL"

  if (url.startsWith("http://")) return "HTTP URL"

  if (url.startsWith("https://")) return "HTTPS URL"

  return "未知类型 URL"
}

/**
 * 基于 Canvas 的图片复制功能
 * 使用 Canvas 快速复制图片到剪贴板，支持智能压缩
 *
 * 特点：
 * 1. 使用 Canvas 重新渲染图片，适合快速复制
 * 2. 支持 blob: 和 file:// 两种 URL 格式
 * 3. 智能压缩大图片提升性能
 * 4. 多种压缩预设可选
 * 5. 根据图片大小自动选择最优策略
 *
 * @param imageUrl 原始图片 URL
 * @param compressionMode 压缩模式 ('fast' | 'balanced' | 'quality')
 * @returns Promise<boolean> 复制是否成功
 */
export async function canvasImageCopy(
  imageUrl: string,
  compressionMode: keyof typeof COMPRESSION_PRESETS = "fast",
): Promise<boolean> {
  try {
    const compressionConfig = COMPRESSION_PRESETS[compressionMode]
    console.log("🚀 开始使用 Canvas 方式复制图片")
    console.log("📍 原始图片 URL:", imageUrl)
    console.log("🔍 URL 类型:", getUrlType(imageUrl))
    console.log("⚙️ 压缩模式:", compressionMode)
    console.log("📐 压缩配置:", compressionConfig)

    if (!imageUrl) {
      console.error("❌ 图片 URL 不能为空")

      return false
    }

    // 获取缓存的图片 URL (返回 blob: 或 file:// 格式)
    console.log("📦 正在获取缓存图片 URL...")
    const cachedImgUrl = await getCacheImgByUrl(imageUrl)

    if (!cachedImgUrl) {
      console.error("❌ 无法获取缓存图片 URL")
      console.warn("💡 可能原因:")
      console.warn("  1. 图片尚未下载完成")
      console.warn("  2. 图片解密失败")
      console.warn("  3. 网络连接问题")

      return false
    }

    console.log("✅ 获取到缓存图片 URL:", cachedImgUrl)
    console.log("🔍 缓存 URL 类型:", getUrlType(cachedImgUrl))

    // 验证缓存的 URL 是否有效
    if (!isValidImageUrl(cachedImgUrl)) {
      console.error("❌ 缓存的图片 URL 格式无效:", cachedImgUrl)

      return false
    }

    // 使用 Canvas 方式处理图片
    console.log("🎨 开始 Canvas 处理...")
    const success = await copyImageViaCanvas(cachedImgUrl, compressionConfig)

    if (success) {
      console.log("🎉 Canvas 图片复制成功!")

      return true
    } else {
      console.error("❌ Canvas 图片复制失败")

      return false
    }
  } catch (error) {
    console.error("💥 Canvas 图片复制过程出错:", error)
    console.error("📊 错误堆栈:", error instanceof Error ? error.stack : "无堆栈信息")

    return false
  }
}

/**
 * 通过 Canvas 处理并复制图片到剪贴板
 * 支持 blob: 和 file:// URL，以及智能压缩
 *
 * @param imageUrl 图片 URL (blob: 或 file://)
 * @param compressionConfig 压缩配置
 * @returns Promise<boolean> 是否成功
 */
async function copyImageViaCanvas(imageUrl: string, compressionConfig: CompressionOptions): Promise<boolean> {
  return new Promise((resolve) => {
    const img = new Image()
    const canvas = document.createElement("canvas")
    const ctx = canvas.getContext("2d")
    let isResolved = false // 防止重复调用 resolve
    let timeoutId: NodeJS.Timeout | null = null

    console.log("🖼️ 开始加载图片:", imageUrl)

    if (!ctx) {
      console.error("❌ 无法获取 Canvas 上下文")
      resolve(false)

      return
    }

    // 验证 URL 格式
    if (!isValidImageUrl(imageUrl)) {
      console.error("❌ 无效的图片 URL 格式:", imageUrl)
      resolve(false)

      return
    }

    // 统一的清理和完成函数
    const cleanup = (success: boolean) => {
      if (isResolved) return // 防止重复执行

      isResolved = true

      // 清理超时
      if (timeoutId) {
        clearTimeout(timeoutId)
        timeoutId = null
      }

      try {
        // 清理图片资源（不清理外部 blob URL）
        cleanupImageResource(img, false)
        // 清理 Canvas
        canvas.width = 0
        canvas.height = 0
      } catch (error) {
        console.warn("清理资源时出错:", error)
      }

      console.log("🧹 资源清理完成，返回结果:", success)
      resolve(success)
    }

    img.onload = async () => {
      if (isResolved) return // 防止重复执行

      console.log("✅ 图片加载成功，尺寸:", img.width, "x", img.height)

      try {
        // 使用智能压缩计算画布尺寸
        const { width, height, actualQuality, recommendedFormat } = calculateSmartCompression(
          img.width,
          img.height,
          compressionConfig,
        )

        console.log("📐 原始尺寸:", img.width, "x", img.height)
        console.log("📐 压缩后尺寸:", width, "x", height)
        console.log("🎯 压缩比例:", Math.round(((width * height) / (img.width * img.height)) * 100) + "%")
        console.log("📊 图片质量:", actualQuality)
        console.log("📄 输出格式:", recommendedFormat)

        canvas.width = width
        canvas.height = height

        // 清空画布并绘制图片
        ctx.clearRect(0, 0, width, height)

        // 如果需要高质量缩放，使用平滑算法
        if (width !== img.width || height !== img.height) {
          ctx.imageSmoothingEnabled = true
          ctx.imageSmoothingQuality = "high"
        }

        ctx.drawImage(img, 0, 0, width, height)
        console.log("🎨 图片已绘制到 Canvas")

        // 将 Canvas 转换为 Blob
        canvas.toBlob(
          async (blob) => {
            if (isResolved) return // 防止重复执行

            if (!blob) {
              console.error("❌ Canvas 转换 Blob 失败")
              cleanup(false)

              return
            }

            const compressionRatio = Math.round((blob.size / (img.width * img.height * 4)) * 100)
            console.log("📦 Canvas 转换为 Blob 成功")
            console.log("📊 文件大小:", formatFileSize(blob.size))
            console.log("🗜️ 压缩效率:", compressionRatio + "%")

            try {
              // 复制到剪贴板
              const success = await copyBlobToClipboard(blob)
              console.log("📋 剪贴板复制结果:", success ? "成功" : "失败")
              cleanup(success)
            } catch (error) {
              console.error("❌ 复制 Blob 到剪贴板失败:", error)
              cleanup(false)
            }
          },
          recommendedFormat,
          actualQuality,
        )
      } catch (error) {
        console.error("❌ Canvas 处理图片失败:", error)
        cleanup(false)
      }
    }

    img.onerror = (error) => {
      if (isResolved) return // 防止重复执行

      console.error("❌ 图片加载失败!")
      console.error("📍 失败的 URL:", imageUrl)
      console.error("🔍 URL 类型:", getUrlType(imageUrl))

      // 安全地记录错误详情
      if (error && typeof error === "object" && "type" in error) {
        const event = error as Event
        console.error("📝 错误详情:", {
          type: event.type,
          target: event.target,
          timeStamp: event.timeStamp,
        })
      } else {
        console.error("📝 错误详情:", error)
      }

      // 提供可能的解决建议
      console.warn("💡 可能的原因:")
      console.warn("  1. URL 格式不正确")
      console.warn("  2. 图片文件不存在或已损坏")
      console.warn("  3. 网络连接问题")
      console.warn("  4. CORS 跨域限制")
      console.warn("  5. 图片格式不支持")

      cleanup(false)
    }

    // 设置超时，防止无限等待
    timeoutId = setTimeout(() => {
      if (!isResolved) {
        console.error("⏰ 图片加载超时")
        cleanup(false)
      }
    }, 10000) // 10秒超时

    // 根据 URL 类型设置不同的加载策略
    if (imageUrl.startsWith("blob:")) {
      // blob URL 不需要跨域设置
      console.log("🔗 检测到 blob URL，使用标准加载方式")
    } else if (imageUrl.startsWith("file://")) {
      // file URL 也不需要跨域设置
      console.log("📁 检测到 file URL，使用本地文件加载方式")
    } else {
      // 其他 URL 设置跨域属性
      console.log("🌐 检测到网络 URL，设置跨域属性")
      img.crossOrigin = "anonymous"
    }

    // 加载图片
    console.log("🚀 开始加载图片...")
    img.src = imageUrl
  })
}

/**
 * 智能压缩计算结果
 */
interface SmartCompressionResult {
  width: number
  height: number
  actualQuality: number
  recommendedFormat: "image/png" | "image/jpeg" | "image/webp"
}

/**
 * 智能压缩算法
 * 根据图片尺寸和内容智能选择最优的压缩策略
 *
 * @param originalWidth 原始宽度
 * @param originalHeight 原始高度
 * @param config 压缩配置
 * @returns 智能压缩结果
 */
function calculateSmartCompression(
  originalWidth: number,
  originalHeight: number,
  config: CompressionOptions,
): SmartCompressionResult {
  const { maxWidth, maxHeight, quality, format, smartCompression } = config

  // 计算原始像素数
  const originalPixels = originalWidth * originalHeight

  // 如果图片尺寸在限制范围内，直接使用原尺寸
  if (originalWidth <= maxWidth && originalHeight <= maxHeight) {
    return {
      width: originalWidth,
      height: originalHeight,
      actualQuality: quality,
      recommendedFormat: format,
    }
  }

  // 计算缩放比例，保持宽高比
  const scale = Math.min(maxWidth / originalWidth, maxHeight / originalHeight)
  const scaledWidth = Math.floor(originalWidth * scale)
  const scaledHeight = Math.floor(originalHeight * scale)

  if (!smartCompression) {
    return {
      width: scaledWidth,
      height: scaledHeight,
      actualQuality: quality,
      recommendedFormat: format,
    }
  }

  // 智能压缩逻辑
  const scaledPixels = scaledWidth * scaledHeight
  let actualQuality = quality
  let recommendedFormat = format

  // 根据图片大小调整质量
  if (originalPixels > 4000000) {
    // 超过 4MP 的大图
    console.log("🔍 检测到大图片，启用积极压缩")
    actualQuality = Math.max(0.6, quality - 0.1)

    // 大图片优先使用 PNG（因为剪贴板兼容性更好）
    if (format === "image/jpeg") {
      recommendedFormat = "image/png"
      console.log("📄 大图片切换到 PNG 格式以确保剪贴板兼容性")
    }
  } else if (originalPixels > 1000000) {
    // 1-4MP 的中等图片
    console.log("🔍 检测到中等图片，使用标准压缩")
    actualQuality = Math.max(0.7, quality - 0.05)

    // 中等图片也优先使用 PNG
    if (format === "image/jpeg") {
      recommendedFormat = "image/png"
      console.log("📄 中等图片切换到 PNG 格式以确保剪贴板兼容性")
    }
  } else {
    console.log("🔍 检测到小图片，保持高质量")

    // 小图片保持原质量，但确保格式兼容
    if (format === "image/jpeg") {
      recommendedFormat = "image/png"
      console.log("📄 小图片切换到 PNG 格式以确保剪贴板兼容性")
    }
  }

  // 计算压缩比例
  const compressionRatio = scaledPixels / originalPixels
  console.log("📊 尺寸压缩比:", Math.round(compressionRatio * 100) + "%")

  return {
    width: scaledWidth,
    height: scaledHeight,
    actualQuality,
    recommendedFormat,
  }
}

/**
 * 格式化文件大小
 * @param bytes 字节数
 * @returns 格式化的文件大小
 */
function formatFileSize(bytes: number): string {
  if (bytes === 0) return "0 Bytes"

  const k = 1024
  const sizes = ["Bytes", "KB", "MB", "GB"]
  const i = Math.floor(Math.log(bytes) / Math.log(k))

  return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + " " + sizes[i]
}

/**
 * 计算最优的画布尺寸（保留兼容性）
 * @deprecated 请使用 calculateSmartCompression
 */
function calculateOptimalSize(originalWidth: number, originalHeight: number): { width: number; height: number } {
  const result = calculateSmartCompression(originalWidth, originalHeight, DEFAULT_COMPRESSION)

  return { width: result.width, height: result.height }
}

/**
 * 检查剪贴板支持的图片格式
 */
async function getSupportedClipboardFormats(): Promise<string[]> {
  const supportedFormats: string[] = []

  // 常见的图片格式
  const testFormats = ["image/png", "image/jpeg", "image/webp", "image/gif"]

  for (const format of testFormats) {
    try {
      // 创建一个小的测试 blob
      const testBlob = new Blob([new Uint8Array(1)], { type: format })
      const testItem = new ClipboardItem({ [format]: testBlob })

      // 尝试写入剪贴板（但立即取消，不实际写入）
      if (navigator.clipboard && typeof navigator.clipboard.write === "function") {
        supportedFormats.push(format)
      }
    } catch (error) {
      // 格式不支持，跳过
    }
  }

  // 如果检测失败，返回最基本的 PNG 支持
  return supportedFormats.length > 0 ? supportedFormats : ["image/png"]
}

/**
 * 将 Blob 复制到剪贴板，支持格式自动降级
 *
 * @param blob 图片 Blob
 * @returns Promise<boolean> 是否成功
 */
async function copyBlobToClipboard(blob: Blob): Promise<boolean> {
  try {
    // 检查是否支持 Clipboard API
    if (!navigator.clipboard || !navigator.clipboard.write) {
      console.warn("❌ 不支持 Clipboard API")

      return false
    }

    console.log("🔍 尝试复制格式:", blob.type)

    // 首先尝试原始格式
    try {
      await navigator.clipboard.write([
        new ClipboardItem({
          [blob.type]: blob,
        }),
      ])
      console.log("✅ 使用原始格式复制成功:", blob.type)

      return true
    } catch (formatError) {
      const errorMessage = formatError instanceof Error ? formatError.message : String(formatError)
      console.warn("⚠️ 原始格式不支持:", blob.type, errorMessage)

      // 如果原始格式不支持，尝试转换为 PNG
      if (blob.type !== "image/png") {
        console.log("🔄 尝试转换为 PNG 格式...")

        try {
          const pngBlob = await convertBlobToPNG(blob)

          await navigator.clipboard.write([
            new ClipboardItem({
              "image/png": pngBlob,
            }),
          ])
          console.log("✅ 转换为 PNG 格式复制成功")

          return true
        } catch (convertError) {
          console.error("❌ PNG 转换失败:", convertError)
        }
      }
    }

    return false
  } catch (error) {
    console.error("❌ 复制到剪贴板失败:", error)

    return false
  }
}

/**
 * 将任意格式的图片 Blob 转换为 PNG
 * @param blob 原始图片 Blob
 * @returns Promise<Blob> PNG 格式的 Blob
 */
async function convertBlobToPNG(blob: Blob): Promise<Blob> {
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

      // 绘制图片到 Canvas
      ctx.drawImage(img, 0, 0)

      // 转换为 PNG Blob
      canvas.toBlob(
        (pngBlob) => {
          if (pngBlob) {
            console.log("🔄 格式转换成功:", blob.type, "→ PNG")
            resolve(pngBlob)
          } else {
            reject(new Error("PNG 转换失败"))
          }

          // 清理内部创建的 blob URL
          console.log("🧹 清理格式转换时创建的临时 blob URL")
          URL.revokeObjectURL(img.src)
        },
        "image/png",
        1.0,
      ) // 使用最高质量的 PNG
    }

    img.onerror = () => {
      reject(new Error("图片加载失败"))
      console.log("🧹 清理格式转换时创建的临时 blob URL（加载失败）")
      URL.revokeObjectURL(img.src)
    }

    // 加载图片
    img.src = URL.createObjectURL(blob)
  })
}

/**
 * 清理图片资源
 * 注意：不会清理外部传入的 blob URL，只清理内部创建的
 *
 * @param img Image 元素
 * @param shouldCleanupBlob 是否清理 blob URL（仅对内部创建的 blob 设为 true）
 */
function cleanupImageResource(img: HTMLImageElement, shouldCleanupBlob = false): void {
  try {
    // 只有在明确指定且是内部创建的 blob 时才清理
    if (shouldCleanupBlob && img.src && img.src.startsWith("blob:")) {
      console.log("🧹 清理内部创建的 blob URL:", img.src.substring(0, 50) + "...")
      URL.revokeObjectURL(img.src)
    } else if (img.src && img.src.startsWith("blob:")) {
      console.log("🔒 保留外部 blob URL，不进行清理:", img.src.substring(0, 50) + "...")
    }

    // 清空 src 属性
    img.src = ""
  } catch (error) {
    console.error("清理图片资源失败:", error)
  }
}

/**
 * 调试图片加载问题的辅助函数
 * 专门用于排查图片加载失败的原因
 *
 * @param imageUrl 图片 URL
 */
export async function debugImageLoading(imageUrl: string): Promise<void> {
  console.log("🔍 开始调试图片加载问题")
  console.log("=".repeat(50))

  try {
    // 1. 检查原始 URL
    console.log("1️⃣ 检查原始 URL:")
    console.log("   📍 URL:", imageUrl)
    console.log("   🔍 类型:", getUrlType(imageUrl))
    console.log("   ✅ 格式有效:", isValidImageUrl(imageUrl))

    // 2. 测试缓存获取
    console.log("\n2️⃣ 测试缓存获取:")
    const cachedUrl = await getCacheImgByUrl(imageUrl)
    console.log("   📦 缓存 URL:", cachedUrl || "null")

    if (!cachedUrl) {
      console.error("   ❌ 无法获取缓存 URL，停止调试")

      return
    }

    console.log("   🔍 缓存类型:", getUrlType(cachedUrl))
    console.log("   ✅ 缓存格式有效:", isValidImageUrl(cachedUrl))

    // 3. 测试直接图片加载
    console.log("\n3️⃣ 测试直接图片加载:")
    await testDirectImageLoad(cachedUrl)

    // 4. 测试 Canvas 处理
    console.log("\n4️⃣ 测试 Canvas 处理:")
    const canvasResult = await copyImageViaCanvas(cachedUrl, DEFAULT_COMPRESSION)
    console.log("   🎨 Canvas 处理结果:", canvasResult ? "成功" : "失败")
  } catch (error) {
    console.error("💥 调试过程出错:", error)
  }

  console.log("=".repeat(50))
  console.log("🔍 调试完成")
}

/**
 * 快速复制 - 最大压缩，最快速度
 * @param imageUrl 图片 URL
 */
export async function fastCanvasImageCopy(imageUrl: string): Promise<boolean> {
  return canvasImageCopy(imageUrl, "fast")
}

/**
 * 高质量复制 - 保持较好质量
 * @param imageUrl 图片 URL
 */
export async function qualityCanvasImageCopy(imageUrl: string): Promise<boolean> {
  return canvasImageCopy(imageUrl, "quality")
}

/**
 * 获取压缩预设信息
 */
export function getCompressionPresets() {
  return {
    presets: COMPRESSION_PRESETS,
    default: DEFAULT_COMPRESSION,
    modes: Object.keys(COMPRESSION_PRESETS) as Array<keyof typeof COMPRESSION_PRESETS>,
  }
}

/**
 * 测试剪贴板格式兼容性
 */
export async function testClipboardCompatibility(): Promise<void> {
  console.log("🧪 开始测试剪贴板格式兼容性")
  console.log("=".repeat(50))

  if (!navigator.clipboard || !navigator.clipboard.write) {
    console.error("❌ 浏览器不支持 Clipboard API")

    return
  }

  const testFormats = [
    { format: "image/png", name: "PNG" },
    { format: "image/jpeg", name: "JPEG" },
    { format: "image/webp", name: "WebP" },
    { format: "image/gif", name: "GIF" },
  ]

  console.log("🔍 测试各种格式支持情况:")

  for (const { format, name } of testFormats) {
    try {
      // 创建一个 1x1 像素的测试图片
      const canvas = document.createElement("canvas")
      canvas.width = 1
      canvas.height = 1

      const testBlob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob(
          (blob) => {
            if (blob) resolve(blob)
            else reject(new Error("创建测试 blob 失败"))
          },
          format,
          1.0,
        )
      })

      // 尝试写入剪贴板
      await navigator.clipboard.write([new ClipboardItem({ [format]: testBlob })])

      console.log(`  ✅ ${name.padEnd(6)}: 支持`)
    } catch (error) {
      console.log(`  ❌ ${name.padEnd(6)}: 不支持 (${(error as Error).message})`)
    }
  }

  console.log("\n💡 建议:")
  console.log("  • PNG 格式兼容性最好，推荐优先使用")
  console.log("  • JPEG 在某些浏览器中可能不被剪贴板支持")
  console.log("  • 代码已自动处理格式降级，无需手动调整")
  console.log("=".repeat(50))
}

/**
 * 测试 blob URL 资源管理
 * 验证复制后外部 blob URL 是否仍然可用
 */
export async function testBlobResourceManagement(): Promise<void> {
  console.log("🧪 开始测试 blob URL 资源管理")
  console.log("=".repeat(50))

  try {
    // 创建一个测试用的 blob URL（模拟外部传入的情况）
    const canvas = document.createElement("canvas")
    canvas.width = 100
    canvas.height = 100
    const ctx = canvas.getContext("2d")

    if (!ctx) {
      console.error("❌ 无法创建测试 Canvas")

      return
    }

    // 绘制一个简单的测试图片
    ctx.fillStyle = "red"
    ctx.fillRect(0, 0, 50, 50)
    ctx.fillStyle = "blue"
    ctx.fillRect(50, 50, 50, 50)

    const testBlob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob)
        else reject(new Error("创建测试 blob 失败"))
      }, "image/png")
    })

    const testBlobUrl = URL.createObjectURL(testBlob)
    console.log("✅ 创建测试 blob URL:", testBlobUrl.substring(0, 50) + "...")

    // 测试在复制前 blob URL 是否可用
    console.log("\n1️⃣ 复制前测试 blob URL 可用性:")
    const img1 = new Image()
    const loadTest1 = new Promise<boolean>((resolve) => {
      img1.onload = () => {
        console.log("   ✅ 复制前 blob URL 可正常加载")
        resolve(true)
      }
      img1.onerror = () => {
        console.log("   ❌ 复制前 blob URL 加载失败")
        resolve(false)
      }
      img1.src = testBlobUrl
    })

    await loadTest1

    // 执行复制操作
    console.log("\n2️⃣ 执行复制操作:")
    const copyResult = await canvasImageCopy(testBlobUrl)
    console.log("   复制结果:", copyResult ? "成功" : "失败")

    // 测试在复制后 blob URL 是否仍然可用
    console.log("\n3️⃣ 复制后测试 blob URL 可用性:")
    const img2 = new Image()
    const loadTest2 = new Promise<boolean>((resolve) => {
      img2.onload = () => {
        console.log("   ✅ 复制后 blob URL 仍可正常加载")
        resolve(true)
      }
      img2.onerror = () => {
        console.log("   ❌ 复制后 blob URL 已无法加载")
        resolve(false)
      }
      img2.src = testBlobUrl
    })

    const stillWorking = await loadTest2

    console.log("\n📊 测试结果:")

    if (stillWorking) {
      console.log("✅ 资源管理正确：外部 blob URL 在复制后仍然可用")
    } else {
      console.log("❌ 资源管理有问题：外部 blob URL 在复制后被错误清理")
    }

    // 手动清理测试用的 blob URL
    console.log("\n🧹 清理测试资源")
    URL.revokeObjectURL(testBlobUrl)
  } catch (error) {
    console.error("💥 测试过程出错:", error)
  }

  console.log("=".repeat(50))
  console.log("🧪 blob URL 资源管理测试完成")
}

/**
 * 测试直接图片加载（不使用 Canvas）
 * @param imageUrl 图片 URL
 */
async function testDirectImageLoad(imageUrl: string): Promise<void> {
  return new Promise((resolve) => {
    const img = new Image()
    const startTime = Date.now()

    img.onload = () => {
      const duration = Date.now() - startTime
      console.log("   ✅ 图片加载成功")
      console.log("   📐 尺寸:", img.width, "x", img.height)
      console.log("   ⏱️ 耗时:", duration + "ms")

      // 不清理外部 blob URL，只清空 src
      if (img.src.startsWith("blob:")) {
        console.log("   🔒 保留外部 blob URL，不进行清理")
      }

      img.src = ""

      resolve()
    }

    img.onerror = (error) => {
      const duration = Date.now() - startTime
      console.error("   ❌ 图片加载失败")
      console.error("   ⏱️ 耗时:", duration + "ms")
      console.error("   📝 错误:", error)

      // 不清理外部 blob URL，只清空 src
      if (img.src.startsWith("blob:")) {
        console.log("   🔒 保留外部 blob URL，不进行清理")
      }

      img.src = ""

      resolve()
    }

    // 根据 URL 类型设置加载策略
    if (!imageUrl.startsWith("blob:") && !imageUrl.startsWith("file://")) {
      img.crossOrigin = "anonymous"
    }

    console.log("   🚀 开始加载图片...")
    img.src = imageUrl
  })
}

/**
 * 测试 Canvas 图片复制功能
 * 用于开发和调试
 *
 * @param imageUrl 图片 URL
 * @param compressionMode 压缩模式
 */
export async function testCanvasImageCopy(
  imageUrl: string,
  compressionMode: keyof typeof COMPRESSION_PRESETS = "balanced",
): Promise<void> {
  console.log("🧪 开始测试 Canvas 图片复制功能:", imageUrl)
  console.log("⚙️ 使用压缩模式:", compressionMode)

  const startTime = Date.now()

  try {
    const result = await canvasImageCopy(imageUrl, compressionMode)
    const endTime = Date.now()
    const duration = endTime - startTime

    if (result) {
      console.log(`✅ Canvas 图片复制测试成功 (耗时: ${duration}ms)`)
    } else {
      console.log(`❌ Canvas 图片复制测试失败 (耗时: ${duration}ms)`)
      console.log("💡 建议运行详细调试:")
      console.log(`   debugImageLoading("${imageUrl}")`)
    }
  } catch (error) {
    const endTime = Date.now()
    const duration = endTime - startTime
    console.error(`❌ Canvas 图片复制测试出错 (耗时: ${duration}ms):`, error)
    console.log("💡 建议运行详细调试:")
    console.log(`   debugImageLoading("${imageUrl}")`)
  }
}

/**
 * 批量测试多个图片 URL
 * 用于性能测试
 *
 * @param imageUrls 图片 URL 数组
 */
export async function batchTestCanvasImageCopy(imageUrls: string[]): Promise<void> {
  console.log(`🧪 开始批量测试 Canvas 图片复制功能，共 ${imageUrls.length} 张图片`)

  const results = []
  const startTime = Date.now()

  for (let i = 0; i < imageUrls.length; i++) {
    const imageUrl = imageUrls[i]
    console.log(`测试第 ${i + 1}/${imageUrls.length} 张图片:`, imageUrl)

    const itemStartTime = Date.now()
    try {
      const result = await canvasImageCopy(imageUrl)
      const itemDuration = Date.now() - itemStartTime

      results.push({
        index: i + 1,
        url: imageUrl,
        success: result,
        duration: itemDuration,
      })

      console.log(`第 ${i + 1} 张图片结果: ${result ? "✅ 成功" : "❌ 失败"} (${itemDuration}ms)`)
    } catch (error) {
      const itemDuration = Date.now() - itemStartTime
      results.push({
        index: i + 1,
        url: imageUrl,
        success: false,
        duration: itemDuration,
        error,
      })
      console.error(`第 ${i + 1} 张图片出错 (${itemDuration}ms):`, error)
    }

    // 添加小延迟，避免过快的连续操作
    await new Promise((resolve) => setTimeout(resolve, 100))
  }

  const totalDuration = Date.now() - startTime
  const successCount = results.filter((r) => r.success).length
  const avgDuration = results.reduce((sum, r) => sum + r.duration, 0) / results.length

  console.log(`📊 批量测试完成:`)
  console.log(`- 总数: ${imageUrls.length}`)
  console.log(`- 成功: ${successCount}`)
  console.log(`- 失败: ${imageUrls.length - successCount}`)
  console.log(`- 总耗时: ${totalDuration}ms`)
  console.log(`- 平均耗时: ${Math.round(avgDuration)}ms`)
  console.log(`- 成功率: ${Math.round((successCount / imageUrls.length) * 100)}%`)
}
