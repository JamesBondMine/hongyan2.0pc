// 临时允许引用 ahooks 提供的私有实用方法
/* eslint-disable import/no-internal-modules */

import { ResizeObserver } from "@juggle/resize-observer"
import { useRafState } from "ahooks"
import { BasicTarget, getTargetElement } from "ahooks/lib/utils/domTarget"
import useIsomorphicLayoutEffect from "ahooks/lib/utils/useIsomorphicLayoutEffectWithTarget"

/**
 * 节点的几何属性
 */
export type Geometry = {
  width: number
  left: number
  center: number
  right: number
  height: number
  top: number
  middle: number
  bottom: number
}

/**
 * 获取 DOM 节点的几何属性
 *
 * @param target 目标 DOM 节点
 * @param selector 子节点的选择器
 * @returns DOM 节点的几何属性，可能为 undefined
 */
export const useGeometry = (target: BasicTarget, selector?: string) => {
  const [state, setState] = useRafState<Geometry>()

  useIsomorphicLayoutEffect(
    () => {
      const rawEl = getTargetElement(target)
      const el = selector ? rawEl?.querySelector(selector) : rawEl

      if (!el) {
        return
      }

      const resizeObserver = new ResizeObserver((entries) => {
        entries.forEach((entry) => {
          const { clientWidth: width, clientHeight: height } = entry.target
          const { left, right, top, bottom } = entry.target.getBoundingClientRect()
          const center = (left + right) / 2
          const middle = (top + bottom) / 2
          setState({
            width,
            left,
            center,
            right,
            height,
            top,
            middle,
            bottom,
          })
        })
      })

      resizeObserver.observe(el)

      return () => {
        resizeObserver.disconnect()
      }
    },
    [],
    target,
  )

  return state
}
