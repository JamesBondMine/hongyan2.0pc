// 将 16 进制字符串转换为 ASCII 字符串，遇到 ASCII 为 0 则终止
function hexToAscii(hexStr: string) {
  let asciiStr = ""
  for (let i = 0; i < hexStr.length; i += 2) {
    const hex = hexStr.substring(i, i + 2)
    const decimal = parseInt(hex, 16)

    // 如果遇到 ASCII 为 0，停止编码
    if (decimal === 0) {
      break
    }

    asciiStr += String.fromCharCode(decimal)
  }

  return asciiStr
}

// 编码：将 IPv6 地址排序并转换为 ASCII 字符串
export function ipv6ToString(ipv6List: string[]) {
  // 存储去除序号的 IPv6 地址片段，并按序号排序
  const ipv6WithSequences = []

  for (const ipv6 of ipv6List) {
    // 提取序号，序号是 ASCII 编码表示的
    const sequence = parseInt(ipv6.substring(0, 2), 10) // ASCII 序号
    // 去掉序号部分，去掉 ":"
    const ipv6WithoutSeq = ipv6.substring(2).replace(/:/g, "")
    ipv6WithSequences.push({ sequence, ipv6WithoutSeq })
  }

  // 按序号排序
  ipv6WithSequences.sort((a, b) => a.sequence - b.sequence)

  // 拼接排序后的 IPv6 片段，去掉序号部分
  let hexString = ""
  for (const sortedIpv6 of ipv6WithSequences) {
    hexString += sortedIpv6.ipv6WithoutSeq
  }

  // 将拼接好的 16 进制字符串转换为 ASCII 字符串
  return hexToAscii(hexString)
}
