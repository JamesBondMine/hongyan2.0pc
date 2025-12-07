import { useEventListener, useMount } from "ahooks"
import { throttle } from "lodash"
import { useDispatch } from "react-redux"

import { PLATFORM_MOBILE_WIDTH } from "~/constant/common"
import { setPlatform } from "~/store/appSlice"

export const useResizeHandler = () => {
  const dispatch = useDispatch()

  const onResize = () => {
    const width = document.body.clientWidth
    dispatch(setPlatform(width < PLATFORM_MOBILE_WIDTH))
  }

  useMount(() => {
    onResize()
  })

  useEventListener("resize", throttle(onResize, 150), { target: window })
}
