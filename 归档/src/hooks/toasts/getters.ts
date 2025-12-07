import { useAppSelector } from "~/store"

/**
 * 返回所有 Toast entities
 *
 * @returns Toast 记录
 */
export const useAllToasts = () => useAppSelector((state) => state.toasts.entities)
