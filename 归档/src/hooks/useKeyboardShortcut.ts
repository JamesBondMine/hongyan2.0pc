import { useState } from "react"

import { shortcutKey } from "~/constant"

const isMacOS = /Mac|iPhone|iPad|iPod/.test(navigator.userAgent)

export const useKeyboardShortcut = (initialShortcut = "") => {
  const [shortcut, setShortcut] = useState<string>(initialShortcut)

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    let newValue = ""

    if (event.ctrlKey) {
      newValue = "Ctrl"
    }

    if (event.shiftKey) {
      newValue = `${newValue}${newValue.length > 0 ? "+" : ""}Shift`
    }

    if (event.metaKey) {
      newValue = `${newValue}${newValue.length > 0 ? "+" : ""}${isMacOS ? "Command" : "Super"}`
    }

    if (event.altKey) {
      newValue = `${newValue}${newValue.length > 0 ? "+" : ""}${isMacOS ? "Option" : "Alt"}`
    }

    let code = event.code

    if (code.startsWith("Key")) {
      code = code.substring(3)
    } else if (code.startsWith("Digit")) {
      code = code.substring(5)
    } else if (code.startsWith("Numpad")) {
      code = "Num" + code.substring(6)
    } else if (code.startsWith("Arrow")) {
      code = code.substring(5)
    } else if (code.startsWith("Intl")) {
      code = code.substring(4)
    } else if (/F\d+/.test(code)) {
      // F1-F12 不处理
    } else if (shortcutKey[code] !== undefined) {
      code = shortcutKey[code]
    } else {
      code = ""
    }

    setShortcut(`${newValue}${newValue.length > 0 && code.length > 0 ? "+" : ""}${code}`)
  }

  return { shortcut, handleKeyDown }
}
