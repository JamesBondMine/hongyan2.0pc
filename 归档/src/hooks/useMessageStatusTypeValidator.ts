import { useCallback } from "react"

import { MessageStatus } from "~/entities"

export const useMessageStatusTypeValidator = () => {
  return useCallback((status?: MessageStatus) => {
    const isNumberType = typeof status === "number"

    const isLessZero = isNumberType && status < 0

    return {
      isNumberType,
      isLessZero,
    }
  }, [])
}
