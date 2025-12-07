import { dirname, resolve } from "path"

import react from "@vitejs/plugin-react"
import typescript from "typescript"
import { AliasOptions, defineConfig } from "vite"
import commonjs from "vite-plugin-commonjs"
import { createSvgIconsPlugin } from "vite-plugin-svg-icons"
import svgr from "vite-plugin-svgr"

const BASE_URL = {
  PRESSURE_MEASURING_ENV1: "http://10.226.1.29:11111",
  PRESSURE_MEASURING_ENV3: "http://10.226.1.28:9451",
  PRESSURE_MEASURING_ENV2: "http://120.46.129.18",
  PROD: "https://w3a.aleim.cc:443",
}
const { findConfigFile, parseJsonConfigFileContent, readConfigFile, sys } = typescript

const getAliases: () => AliasOptions = () => {
  const configFilePath = findConfigFile(__dirname, sys.fileExists, "tsconfig.json")

  if (!configFilePath) {
    throw new Error("tsconfig.json not found")
  }

  const configFile = readConfigFile(configFilePath, sys.readFile)
  const tsConfigJson = parseJsonConfigFileContent(configFile.config, sys, dirname(configFilePath))

  const { baseUrl, paths } = tsConfigJson.options

  if (!baseUrl || !paths) {
    return {}
  }

  const baseUrlResolved = resolve(__dirname, baseUrl)

  return Object.entries(paths)
    .filter(([src, targets]) => src.endsWith("/*") && targets.length === 1 && targets[0].endsWith("/*"))
    .reduce(
      (result, [src, targets]) => ({
        ...result,
        [src.replace(/\/\*$/, "")]: resolve(baseUrlResolved, targets[0].replace(/\/\*$/, "")),
      }),
      {},
    )
}

// TODO 仅为测试性能使用， 正式上线需要替换回 https://im.com
const BaseUrl = BASE_URL.PRESSURE_MEASURING_ENV2
const proxy = {
  "/auth": BaseUrl,
  "/biz/user/getUserList": {
    target: BaseUrl,
    rewrite(path) {
      return path.replace("/biz", "")
    },
  },
  "/biz": BaseUrl,
  "/phone": BaseUrl,
  "/zim": BaseUrl,
  "/ws": {
    target: BaseUrl,
    ws: true,
    changeOrigin: true,
  },
  "/oss": BaseUrl,
  "/zim-user": BaseUrl,
}
export default defineConfig({
  base: "./",
  plugins: [
    react(),
    svgr(),
    createSvgIconsPlugin({
      iconDirs: [resolve(__dirname, "./src/icons/svg")],
      symbolId: "icon-[name]",
    }),
    commonjs({
      filter(id) {
        // `node_modules` is exclude by default, so we need to include it explicitly
        // https://github.com/vite-plugin/vite-plugin-commonjs/blob/v0.7.0/src/index.ts#L125-L127
        if (id.includes("node_modules/logan-web-vite")) {
          return true
        }
      },
    }),
    // 注意: FFmpeg 核心文件已手动复制到 public/ffmpeg-core/ 目录
    // Vite 会自动处理 public 目录下的文件,不需要额外的插件
  ],
  resolve: {
    alias: getAliases(),
  },
  clearScreen: false,
  server: {
    port: 1420,
    host: true,
    strictPort: true,
    proxy: proxy,
    // 注意：SharedArrayBuffer 头会阻止外部资源加载（如腾讯验证码）
    // 暂时注释掉，使用单线程版本
    // headers: {
    //   "Cross-Origin-Opener-Policy": "same-origin",
    //   "Cross-Origin-Embedder-Policy": "require-corp",
    // },
  },
  // 确保 WASM 文件被正确处理
  assetsInclude: ["**/*.wasm"],
  optimizeDeps: {
    // 排除 FFmpeg.wasm，避免预构建问题
    exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util"],
  },
})
