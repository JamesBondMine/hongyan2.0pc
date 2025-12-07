#!/bin/bash

# FFmpeg 本地加载设置脚本
# 用途: 安装 @ffmpeg/core 并复制核心文件到 public 目录

echo "========================================="
echo "FFmpeg 本地加载设置"
echo "========================================="
echo ""

# 1. 检查并安装 @ffmpeg/core
echo "步骤 1/5: 检查 @ffmpeg/core 包..."
if [ ! -d "node_modules/@ffmpeg/core" ]; then
    echo "⚠️  @ffmpeg/core 未安装,正在安装..."
    npm install @ffmpeg/core@0.12.10
    if [ $? -eq 0 ]; then
        echo "✅ @ffmpeg/core 安装成功"
    else
        echo "❌ @ffmpeg/core 安装失败"
        exit 1
    fi
else
    echo "✅ @ffmpeg/core 已安装"
fi
echo ""

# 2. 检查并安装 vite-plugin-static-copy (兼容 Vite 4)
echo "步骤 2/5: 检查 vite-plugin-static-copy 包..."
if [ ! -d "node_modules/vite-plugin-static-copy" ]; then
    echo "⚠️  vite-plugin-static-copy 未安装,正在安装兼容版本..."
    npm install -D vite-plugin-static-copy@1.0.6
    if [ $? -eq 0 ]; then
        echo "✅ vite-plugin-static-copy 安装成功"
    else
        echo "❌ vite-plugin-static-copy 安装失败"
        exit 1
    fi
else
    echo "✅ vite-plugin-static-copy 已安装"
fi
echo ""

# 3. 创建目录
echo "步骤 3/5: 创建 public/ffmpeg-core 目录..."
mkdir -p public/ffmpeg-core
if [ $? -eq 0 ]; then
    echo "✅ 目录创建成功"
else
    echo "❌ 目录创建失败"
    exit 1
fi
echo ""

# 4. 复制 ffmpeg-core.js
echo "步骤 4/5: 复制 ffmpeg-core.js..."
if [ -f "node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js" ]; then
    cp node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js public/ffmpeg-core/
    if [ $? -eq 0 ]; then
        echo "✅ ffmpeg-core.js 复制成功"
    else
        echo "❌ ffmpeg-core.js 复制失败"
        exit 1
    fi
else
    echo "❌ 源文件不存在: node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.js"
    exit 1
fi
echo ""

# 5. 复制 ffmpeg-core.wasm
echo "步骤 5/5: 复制 ffmpeg-core.wasm (31 MB, 可能需要几秒)..."
if [ -f "node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm" ]; then
    cp node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm public/ffmpeg-core/
    if [ $? -eq 0 ]; then
        echo "✅ ffmpeg-core.wasm 复制成功"
    else
        echo "❌ ffmpeg-core.wasm 复制失败"
        exit 1
    fi
else
    echo "❌ 源文件不存在: node_modules/@ffmpeg/core/dist/esm/ffmpeg-core.wasm"
    exit 1
fi
echo ""

# 4. 验证文件
echo "========================================="
echo "验证文件..."
echo "========================================="
ls -lh public/ffmpeg-core/
echo ""

# 5. 检查文件大小
WASM_SIZE=$(stat -f%z public/ffmpeg-core/ffmpeg-core.wasm 2>/dev/null || stat -c%s public/ffmpeg-core/ffmpeg-core.wasm 2>/dev/null)
if [ -n "$WASM_SIZE" ]; then
    WASM_SIZE_MB=$((WASM_SIZE / 1024 / 1024))
    if [ $WASM_SIZE_MB -gt 20 ]; then
        echo "✅ ffmpeg-core.wasm 大小正常: ${WASM_SIZE_MB} MB"
    else
        echo "⚠️  ffmpeg-core.wasm 大小异常: ${WASM_SIZE_MB} MB (预期 ~31 MB)"
    fi
fi
echo ""

echo "========================================="
echo "✅ 设置完成!"
echo "========================================="
echo ""
echo "下一步:"
echo "1. 重启开发服务器: npm run dev"
echo "2. 拖拽问题视频测试"
echo "3. 观察控制台日志,应该看到:"
echo "   [FFmpeg] 本地加载成功 ✅"
echo "   [Transcode] FFmpeg 加载耗时: ~1000-2000ms"
echo ""

