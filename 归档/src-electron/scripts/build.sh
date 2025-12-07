#!/usr/bin/env bash

export ELECTRON_MIRROR="https://npmmirror.com/mirrors/electron/"

if [ -d ./src-electron/dist ]; then
    echo "正在清除老数据"
    rm -rf ./src-electron/dist/*
    cp ./src-electron/scripts/building.html ./src-electron/dist/index.html
fi

echo "正在编译代码"
pnpm build

echo "正在生成软件信息"
node ./src-electron/scripts/build.cjs

echo "正在复制必要的文件"
cp ./src-electron/src/* ./dist/

echo "正在打包"

if [[ $OSTYPE == *darwin* ]]; then
    echo "当前操作系统是MacOS，正在打MacOS和Windows包"
    electron-builder --mac --win --x64 --arm64 --config=./src-electron/builder.config.json
else
    echo "当前操作系统不是MacOS，仅打Windows包"
    electron-builder --win --x64 --arm64 --config=./src-electron/builder.config.json
fi

echo "正在清除一些文件"

rm ./src-electron/dist/*.html
rm ./src-electron/dist/*.yml
rm ./src-electron/dist/*.yaml
rm ./src-electron/dist/*.blockmap

for file in ./src-electron/dist/*; do
    if [ -d $file ]; then
        rm -rf $file
    fi
done
