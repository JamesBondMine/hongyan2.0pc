import Storage from "store"

import { OssStorage } from "~/constant"
/**
 * 获取初始化数据
 * @returns {object|null} 初始化数据对象或 null
 */
export const getInitData = () => {
  const storedData = Storage.get(OssStorage.HTTP_NETWORK)

  return storedData ? storedData.data : null
}
