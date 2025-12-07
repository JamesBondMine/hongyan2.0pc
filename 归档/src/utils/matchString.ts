/**
匹配给定的字符串是否包含指定的值。
@param {string|undefined} str - 要匹配的字符串。
@param {string} value - 要匹配的值。

@returns {boolean} 字符串是否包含该值。
*/
export const matchString = (str: string | undefined, value = ""): boolean => {
  if (str) {
    return str.toLowerCase().includes(value.toLowerCase())
  }

  return false
}
