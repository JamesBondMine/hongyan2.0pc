import { useState } from "react"

export function usePopup() {
  const [isDisplayed, setIsDisplayed] = useState(false)

  const execute = () => {
    setIsDisplayed(true)
  }

  const undo = () => {
    setIsDisplayed(false)
  }

  return {
    execute,
    undo,
    isDisplayed,
  }
}
