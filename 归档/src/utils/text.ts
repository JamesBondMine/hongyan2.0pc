/**
 *
 * @param s - 原始字符串，可能为 `string | null | undefined`
 * @returns 归一化后的字符串；永远返回 `string`（至少是空串）
 */
export const normalize = (s?: string | null): string => (s ?? "").trim()
