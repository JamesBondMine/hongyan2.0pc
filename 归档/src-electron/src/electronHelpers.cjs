const { contextBridge, ipcRenderer } = require("electron")

ipcRenderer.on("dataCode", (event, data) => {
  localStorage.setItem(`MESSAGE`, JSON.stringify(data))
})
