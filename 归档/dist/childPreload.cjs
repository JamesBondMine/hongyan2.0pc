const { contextBridge, ipcRenderer } = require("electron")

contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_BRIDGE_CHILD__", {
  createChildWindows: (params) => {
    ipcRenderer.send("createChildWindows", params)
  },
  minimize: ({ uniqueId, msgId, deepLength }) => {
    ipcRenderer.send("minimizeChild", { uniqueId, msgId, deepLength })
  },
  toggleMaximize: ({ uniqueId, msgId, deepLength }) => {
    ipcRenderer.send("toggleMaxmimizeChild", { uniqueId, msgId, deepLength })
  },
})

ipcRenderer.on("dataCode", (event, data) => {
  localStorage.setItem(`MESSAGE`, JSON.stringify(data))
})
// cache file 读写
contextBridge.exposeInMainWorld("__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE", {
  saveFile: ({ userId, url, groupId, cacheType, data }) => {
    return ipcRenderer.send("saveFile", { userId, url, groupId, cacheType, data })
  },
  readFile: ({ userId, url, groupId, cacheType }) => {
    // console.log("进入__ELECTRON_CONTEXT_SYSTEM_FILE_CACHE，读取本地数据", userId, url)
    return ipcRenderer.invoke("readFile", { userId, url, groupId, cacheType })
  },
  saveFileFromNetwork: ({ userId, url, groupId, cacheType, data }) => {
    return ipcRenderer.send("saveFileFromNetwork", { userId, url, groupId, cacheType })
  },
  cleanupAllCacheFile: () => {
    return ipcRenderer.send("cleanupAllCacheFile")
  },
})
