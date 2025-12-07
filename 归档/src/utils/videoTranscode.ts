/**
 * 视频转码工具 - FFmpeg.wasm 0.12+
 * 用于修复浏览器无法播放的视频（音频解码问题）
 */

import { FFmpeg } from "@ffmpeg/ffmpeg"
import { fetchFile, toBlobURL } from "@ffmpeg/util"

// 全局 FFmpeg 实例（懒加载）
let ffmpegInstance: FFmpeg | null = null

// FFmpeg 加载 Promise 缓存（避免并发加载）
let ffmpegLoadingPromise: Promise<FFmpeg> | null = null

// 转码任务队列（确保串行执行）
let transcodeQueue: Promise<File> = Promise.resolve(null as any)

/**
 * 进度回调函数类型
 */
export type ProgressCallback = (message: string) => void

/**
 * 是否为开发环境
 */
const isDev = import.meta.env.DEV

/**
 * 是否在 Electron 环境中
 */
const isElectron = typeof window !== "undefined" && window.__ELECTRON_CONTEXT_BRIDGE__ !== undefined

/**
 * 检查文件是否存在
 */
async function checkFileExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: "HEAD" })

    return response.ok
  } catch (error) {
    if (isDev) console.warn(`[FFmpeg] 文件检查失败: ${url}`, error)

    return false
  }
}

/**
 * 获取正确的 FFmpeg 资源路径
 * 在 Electron 环境中使用相对路径，在浏览器中使用绝对路径
 */
function getFFmpegResourcePath(filename: string): string {
  if (isElectron && !isDev) {
    // Electron 打包后使用相对路径
    // 相对于 index.html 所在的目录（即 dist 目录）
    return `./ffmpeg-core/${filename}`
  } else {
    // 开发环境或浏览器环境使用绝对路径
    return `/ffmpeg-core/${filename}`
  }
}

/**
 * 加载 FFmpeg 实例（懒加载）
 * 优化版本: 优先使用本地文件,失败后降级到 CDN
 *
 * 方案 A+: 预加载 + 浏览器缓存
 * - 支持预加载: 导出此函数,允许在用户操作前预加载
 * - 并发保护: 使用 Promise 缓存避免重复加载
 * - 浏览器缓存: toBlobURL 内部的 fetch 会被浏览器自动缓存
 */
export async function loadFFmpeg(onProgress?: ProgressCallback): Promise<FFmpeg> {
  // 1. 如果已加载,直接返回
  if (ffmpegInstance && ffmpegInstance.loaded) {
    if (isDev) console.log("[FFmpeg] 使用已加载的实例")

    return ffmpegInstance
  }

  // 2. 如果正在加载中,返回正在进行的 Promise (并发保护)
  if (ffmpegLoadingPromise) {
    if (isDev) console.log("[FFmpeg] 正在加载中,等待完成...")

    return await ffmpegLoadingPromise
  }

  // 3. 创建加载任务
  if (isDev) console.log("[FFmpeg] 创建新的 FFmpeg 实例")

  // 4. 创建加载 Promise 并缓存
  ffmpegLoadingPromise = (async () => {
    const ffmpeg = new FFmpeg()

    // 监听日志（仅开发环境）
    if (isDev) {
      ffmpeg.on("log", ({ message }) => {
        console.log("[FFmpeg]", message)
      })
    }

    // 监听进度
    ffmpeg.on("progress", ({ progress }) => {
      const percent = Math.round(progress * 100)

      if (isDev) console.log("[FFmpeg Progress]", `${percent}%`)

      onProgress?.(`转码中: ${percent}%`)
    })

    try {
      onProgress?.("正在初始化...")

      // 方案 1: 尝试从本地加载 (优先)
      const localCoreURL = getFFmpegResourcePath("ffmpeg-core.js")
      const localWasmURL = getFFmpegResourcePath("ffmpeg-core.wasm")

      if (isDev || isElectron) {
        console.log("[FFmpeg] 尝试从本地加载...")
        console.log("[FFmpeg] 运行环境:", { isDev, isElectron })
        console.log("[FFmpeg] coreURL:", localCoreURL)
        console.log("[FFmpeg] wasmURL:", localWasmURL)
      }

      // 检查文件是否存在
      const coreExists = await checkFileExists(localCoreURL)
      const wasmExists = await checkFileExists(localWasmURL)

      if (isDev) {
        console.log("[FFmpeg] 文件存在性检查:")
        console.log("[FFmpeg]   ffmpeg-core.js:", coreExists ? "✅" : "❌")
        console.log("[FFmpeg]   ffmpeg-core.wasm:", wasmExists ? "✅" : "❌")
      }

      if (coreExists && wasmExists) {
        // 本地文件存在,使用 toBlobURL 转换
        if (isDev) console.log("[FFmpeg] 使用本地文件")

        // 使用 toBlobURL 将本地文件转换为 Blob URL
        // toBlobURL 内部使用 fetch,会被浏览器自动缓存 (方案 A+)
        const loadPromise = ffmpeg.load({
          coreURL: await toBlobURL(localCoreURL, "text/javascript"),
          wasmURL: await toBlobURL(localWasmURL, "application/wasm"),
        })

        // 添加超时检测（10秒,本地加载应该很快）
        const timeoutPromise = new Promise<void>((_, reject) => {
          setTimeout(() => {
            reject(new Error("本地加载超时"))
          }, 10000)
        })

        await Promise.race([loadPromise, timeoutPromise])

        if (isDev) console.log("[FFmpeg] 本地加载成功 ✅")
      } else {
        // 本地文件不存在,降级到 CDN
        if (isDev) console.log("[FFmpeg] 本地文件不存在,降级到 CDN")

        throw new Error("本地文件不存在")
      }

      ffmpegInstance = ffmpeg
      onProgress?.("初始化完成")

      return ffmpeg
    } catch (error) {
      // 本地加载失败,降级到 CDN
      console.warn("[FFmpeg] 本地加载失败,降级到 CDN:", error)

      try {
        onProgress?.("正在从网络加载...")

        const baseURL = "https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.10/dist/esm"

        if (isDev) {
          console.log("[FFmpeg] 使用 CDN 加载...")
          console.log("[FFmpeg] baseURL:", baseURL)
        }

        const loadPromise = ffmpeg.load({
          coreURL: await toBlobURL(`${baseURL}/ffmpeg-core.js`, "text/javascript"),
          wasmURL: await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, "application/wasm"),
        })

        // 添加超时检测（60秒）
        const timeoutPromise = new Promise<void>((_, reject) => {
          setTimeout(() => {
            reject(new Error("CDN 加载超时"))
          }, 60000)
        })

        await Promise.race([loadPromise, timeoutPromise])

        if (isDev) console.log("[FFmpeg] CDN 加载成功 ✅")

        ffmpegInstance = ffmpeg
        onProgress?.("初始化完成")

        return ffmpeg
      } catch (cdnError) {
        console.error("[FFmpeg] CDN 加载也失败:", cdnError)
        throw new Error(`转码工具加载失败: ${(cdnError as Error).message}`)
      }
    } finally {
      // 5. 清理加载 Promise 缓存
      ffmpegLoadingPromise = null
    }
  })()

  // 6. 返回加载 Promise
  try {
    return await ffmpegLoadingPromise
  } catch (error) {
    // 加载失败,清理缓存
    ffmpegLoadingPromise = null
    throw error
  }
}

/**
 * 清理 FFmpeg 资源
 * 方案 A: 每次转码后完全清理 FFmpeg 实例,释放内存
 */
async function cleanupFFmpeg(ffmpeg: FFmpeg): Promise<void> {
  try {
    if (isDev) console.log("[FFmpeg] 开始清理资源...")

    // 1. 清理文件系统中的临时文件
    const files = ["input.mp4", "output.mp4"]
    for (const file of files) {
      try {
        await ffmpeg.deleteFile(file)

        if (isDev) console.log(`[FFmpeg] 已删除临时文件: ${file}`)
      } catch (e) {
        // 文件可能不存在，忽略错误
        if (isDev) console.log(`[FFmpeg] 临时文件不存在: ${file}`)
      }
    }

    // 2. 终止 FFmpeg 实例,释放内存
    if (ffmpeg.loaded) {
      ffmpeg.terminate()

      if (isDev) console.log("[FFmpeg] 已终止实例,释放内存")
    }

    // 3. 清空全局实例引用
    ffmpegInstance = null

    if (isDev) console.log("[FFmpeg] 已清空全局实例引用")

    if (isDev) console.log("[FFmpeg] 资源清理完成 ✅")
  } catch (error) {
    if (isDev) console.warn("[FFmpeg] 清理失败:", error)
  }
}

/**
 * 主转码函数
 */
export async function transcodeAudio(file: File, onProgress?: ProgressCallback): Promise<File> {
  // 使用队列确保串行执行
  const task = transcodeQueue.then(async () => {
    if (isDev) console.log("[Transcode] 开始新的转码任务")

    return await doTranscode(file, onProgress)
  })

  // 更新队列（无论成功还是失败，都要继续下一个任务）
  transcodeQueue = task.catch(() => null as any)

  return task
}

/**
 * 实际执行转码的函数
 * 方案 A: 添加详细的性能监控和内存管理
 */
async function doTranscode(file: File, onProgress?: ProgressCallback): Promise<File> {
  let ffmpeg: FFmpeg | null = null
  const startTime = Date.now()

  try {
    if (isDev) {
      console.log("[Transcode] ========== 开始新的转码任务 ==========")
      console.log("[Transcode] 文件名:", file.name)
      console.log("[Transcode] 文件大小:", (file.size / 1024 / 1024).toFixed(2), "MB")
    }

    // 加载 FFmpeg
    const loadStartTime = Date.now()
    ffmpeg = await loadFFmpeg(onProgress)
    const loadDuration = Date.now() - loadStartTime

    if (isDev) console.log(`[Transcode] FFmpeg 加载耗时: ${loadDuration}ms`)

    // 写入原始文件
    onProgress?.("正在读取视频...")
    const writeStartTime = Date.now()
    await ffmpeg.writeFile("input.mp4", await fetchFile(file))
    const writeDuration = Date.now() - writeStartTime

    if (isDev) console.log(`[Transcode] 文件写入耗时: ${writeDuration}ms`)

    // 执行转码（移除音频，只保留视频）
    onProgress?.("正在修复...")
    const transcodeStartTime = Date.now()

    // 添加转码超时检测（5 分钟）
    const transcodePromise = ffmpeg.exec(["-i", "input.mp4", "-c:v", "copy", "-an", "output.mp4"])

    const timeoutPromise = new Promise<void>((_, reject) => {
      setTimeout(() => {
        reject(new Error("转码超时（5 分钟）"))
      }, 300000)
    })

    await Promise.race([transcodePromise, timeoutPromise])
    const transcodeDuration = Date.now() - transcodeStartTime

    if (isDev) console.log(`[Transcode] 转码耗时: ${transcodeDuration}ms`)

    // 读取修复后的文件
    onProgress?.("正在生成新文件...")
    const readStartTime = Date.now()
    const data = await ffmpeg.readFile("output.mp4")
    const readDuration = Date.now() - readStartTime

    // 确保 data 是 Uint8Array
    let uint8Data: Uint8Array

    if (data instanceof Uint8Array) {
      uint8Data = data
    } else if (typeof data === "string") {
      // 如果是字符串，转换为 Uint8Array
      const encoder = new TextEncoder()
      uint8Data = encoder.encode(data)
    } else {
      // 如果是 ArrayBuffer 或其他类型，尝试转换
      uint8Data = new Uint8Array(data as ArrayBuffer)
    }

    if (isDev) {
      console.log(`[Transcode] 文件读取耗时: ${readDuration}ms`)
      console.log("[Transcode] 输出文件大小:", (uint8Data.byteLength / 1024 / 1024).toFixed(2), "MB")
    }

    // 创建新的 File 对象
    // 使用 slice 创建新的 ArrayBuffer 来确保类型兼容性
    const arrayBuffer = uint8Data.buffer.slice(
      uint8Data.byteOffset,
      uint8Data.byteOffset + uint8Data.byteLength,
    ) as ArrayBuffer
    const transcodedFile = new File([arrayBuffer], file.name, { type: "video/mp4" })

    // 清理临时文件和 FFmpeg 实例
    const cleanupStartTime = Date.now()
    await cleanupFFmpeg(ffmpeg)
    const cleanupDuration = Date.now() - cleanupStartTime

    if (isDev) console.log(`[Transcode] 清理耗时: ${cleanupDuration}ms`)

    const totalDuration = Date.now() - startTime

    if (isDev) {
      console.log(`[Transcode] 总耗时: ${totalDuration}ms (${(totalDuration / 1000).toFixed(2)}s)`)
      console.log("[Transcode] ========== 转码任务完成 ✅ ==========")
    }

    onProgress?.("修复完成！")

    return transcodedFile
  } catch (error) {
    console.error("[Transcode] 转码失败:", error)

    // 清理资源
    if (ffmpeg) {
      await cleanupFFmpeg(ffmpeg)
    }

    const totalDuration = Date.now() - startTime

    if (isDev) {
      console.log(`[Transcode] 失败前耗时: ${totalDuration}ms`)
      console.log("[Transcode] ========== 转码任务失败 ❌ ==========")
    }

    // 根据错误类型提供更详细的错误信息
    const errorMessage = (error as Error).message

    if (errorMessage.includes("超时")) {
      throw new Error("视频修复超时，请尝试较小的视频文件")
    } else if (errorMessage.includes("加载失败")) {
      throw new Error("转码工具加载失败，请检查网络连接")
    } else {
      throw new Error("视频修复失败，请重试")
    }
  }
}

/**
 * 检测视频是否有音频解码问题
 */
export async function hasAudioDecodeError(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const video = document.createElement("video")
    video.muted = true
    video.playsInline = true

    let hasError = false
    let blobUrl: string | null = null

    const cleanup = () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl)
        blobUrl = null
      }

      video.remove()
    }

    video.onerror = (e) => {
      const error = (e as any).target?.error

      if (isDev) {
        console.log("[视频检测] 视频加载失败:", {
          code: error?.code,
          message: error?.message,
        })
      }

      if (error?.code === 3 || error?.code === 4) {
        // MEDIA_ERR_DECODE (3) 或 MEDIA_ERR_SRC_NOT_SUPPORTED (4)
        hasError = true
      }

      cleanup()
      resolve(hasError)
    }

    video.onloadedmetadata = () => {
      if (isDev) console.log("[视频检测] 视频元数据加载成功")

      // 尝试播放
      video
        .play()
        .then(() => {
          if (isDev) console.log("[视频检测] 视频播放成功")

          setTimeout(() => {
            video.pause()
            cleanup()
            resolve(hasError)
          }, 100)
        })
        .catch((playError) => {
          if (isDev) console.log("[视频检测] 视频播放失败:", playError)

          cleanup()
          resolve(true)
        })
    }

    blobUrl = URL.createObjectURL(file)
    video.src = blobUrl
  })
}
