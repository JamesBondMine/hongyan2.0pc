/**
 * 根据时间和随机数生成 ID
 * 此数据会和会话拼成本地id，后端要求，长度不要超过50位，目前最长位单聊43位
 * @returns 根据时间和随机数生成的 20 位 ID
 */
export const generateId = () => `${new Date().getTime()}${Math.random().toString().substring(2)}`.substring(8, 18)
