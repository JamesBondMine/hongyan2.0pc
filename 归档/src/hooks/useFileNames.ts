import React from "react"

const RE_PLAIN = /\.(apk|ipa)$/i
const RE_DIGITS = /\.(apk|ipa)\d+$/i
export function transformApkIpaName(name: string): string {
  if (!name) return name

  if (RE_DIGITS.test(name)) return name

  if (RE_PLAIN.test(name)) return name.replace(RE_PLAIN, (ext) => ext + "1")

  return name
}

export function useFileNames(file: File | undefined, fallbackName: string | undefined) {
  const originalRef = React.useRef<string>("") // 仅保存第一次拿到的名字

  React.useEffect(() => {
    if (!originalRef.current) {
      const base = file?.name ?? fallbackName ?? ""

      if (base) originalRef.current = base
    }
  }, [file?.name, fallbackName])

  const originalName = originalRef.current
  const newName = React.useMemo(() => transformApkIpaName(originalName), [originalName])

  return { originalName, newName }
}
