/**
 * 判断当前是否在 Electron 环境下
 * @returns {boolean} - 返回布尔值，表示是否在 Electron 环境下
 */
export const isElectronEnvironment = navigator.userAgent.toLowerCase().includes("electron")
