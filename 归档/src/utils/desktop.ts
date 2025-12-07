/**
 * 用于判断是 Web 端还是桌面端的常量
 */
export const inElectron = window.__ELECTRON_CONTEXT_BRIDGE__ !== undefined
