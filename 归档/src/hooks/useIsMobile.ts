import { throttle } from "lodash"
import { useState, useEffect } from "react"

import { useAppSelector } from "~/store"
// 小于或等于 620px 视为移动端
export const useIsMobile = () => {
  const { isPlatformMobile } = useAppSelector((state) => state.app)

  return isPlatformMobile
}
