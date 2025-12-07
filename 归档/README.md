# 烽火-桌面端

## 简介

烽火是一款即时通讯应用，旨在为用户提供快速、稳定、安全的实时通信体验。项目支持单聊、群聊、文件传输、语音/视频通话、红包等多种通信功能，并集成了消息通知、离线消息、消息加密及多终端同步等特性。

## 技术栈

- 框架: React 18 + TypeScript + Electron
- 状态管理: module(action+dispatch)
- UI 库: mui/base
- 构建工具: Vite + Electron-builder
- 数据库: sqlite3 + sequelize

## 本地启动

```bash
npm run dev
windows:  npm run electron:windows
mac:  npm run electron:mac
```

## 桌面端独立打包

打包前检查配置:

> 应用名称 版本 图标 证书

---

### 应用图标

`src-electron/icons` 检查打包后应用的图标 准备 1024X1024 分辨率为

> 导出 window 的图标,选择 256X256 工具: [ico](https://www.olakit.cn/box/image_to_icon)

MacOS 的,需要 icns, 生成方式,在 MacOS 系统上

```
需要1024x1024 png的文件，将名称改为 icon
新建文件夹 icons.iconset

运行
sips -z 16 16 icon.png -o icons.iconset/icon_16x16.png
sips -z 32 32 icon.png -o icons.iconset/icon_16x16@2x.png
sips -z 32 32 icon.png -o icons.iconset/icon_32x32.png
sips -z 64 64 icon.png -o icons.iconset/icon_32x32@2x.png
sips -z 128 128 icon.png -o icons.iconset/icon_128x128.png
sips -z 256 256 icon.png -o icons.iconset/icon_128x128@2x.png
sips -z 256 256 icon.png -o icons.iconset/icon_256x256.png
sips -z 512 512 icon.png -o icons.iconset/icon_256x256@2x.png
sips -z 512 512 icon.png -o icons.iconset/icon_512x512.png
sips -z 1024 1024 icon.png -o icons.iconset/icon_512x512@2x.png

运行
iconutil -c icns icons.iconset -o icon.icns
```

---

### 公证签名

> 注意事项, win 可以直接打包,MacOS,需要签名和公证,否则下载的包 Mac 无法打开,被标记为非法软件

> `src-electron/builder.config.json`
>
> > 此文件中 mac-> identity 配置为开发者证书的证书名  
> > appId 应用唯一标识

> `src-electron/src/notarize.cjs`
>
> > appBundleId 应用唯一标识  
> > appleId 证书账号  
> > appleIdPassword 证书密码(生成的唯一专属密码)
> > teamId 证书团队 ID

---

### 打包

可以使用两种方式进行打包:

- 使用 Jenkins

  > ..

- 本地打包

```
  打win包 npm run build:build_win
  打mac包 npm run build:build_mac
  全部 npm run build:build
```

## 项目目录

```
├── src                          # 项目源码
    ├── App                      # 项目入口文件
    ├── components               # 公共组件
    ├── constant                 # 公共常量
    ├── hooks                    # 公共hooks
    ├── i8n                      # 国际化
    ├── proto                    # protobuf
    ├── router                   # 路由
    ├── services                 # 请求封装
    ├── StateManager             # 状态管理
    ├── system                   # 系统相关
    ├── theme                    # 主题相关
    ├── utils                    # 工具类
    ├── websocket                # 长链接相关
    ├── index.css                # 最顶层css
    ├── index.tsx                # 项目顶层组件
    └── main.tsx                 # 项目入口文件
├── src-electron                 # electron相关代码
    ├── dist                     # 打包后的应用文件
    ├── icons                    # 打包时需要的应用图标
    ├── src                      # electron主进程代码
    └── builder.config.json      # electron打包配置文件
├── typings
    └── index.d.ts               # window 全局类型定义,electron,preload暴露的方法
├── .eslintrc                    # eslint配置文件
├── .prettierrc                  # prettier配置文件
├── imconfig.json                # IM配置文件
├── package.json                 # 项目依赖包
├── tsconfig.json                # ts配置文件
└── vite.config.ts               # vite配置文件
```
