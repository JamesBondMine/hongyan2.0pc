// 复制文本/图片，自动降级（dataURL）
export async function copyText(text: string, label?: string) {
  await navigator.clipboard.writeText(text)

  return `Copied${label ? ` (${label})` : ""}`
}

export async function copyImageFromObjectUrl(url: string) {
  const res = await fetch(url)
  const blob = await res.blob()

  const ClipboardItemCtor = (window as any).ClipboardItem

  if (navigator.clipboard?.write && ClipboardItemCtor) {
    const item = new ClipboardItemCtor({ [blob.type || "image/png"]: blob })
    await navigator.clipboard.write([item])

    return "Image copied to clipboard"
  }

  const dataUrl = await new Promise<string>((resolve, reject) => {
    const fr = new FileReader()
    fr.onload = () => resolve(String(fr.result))
    fr.onerror = reject
    fr.readAsDataURL(blob)
  })
  await navigator.clipboard.writeText(dataUrl)

  return "Clipboard does not support image; copied data URL instead"
}
