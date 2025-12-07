import { FC, ReactNode } from "react"
import { useLocation, useParams } from "react-router"

import { useIsMobile } from "~/hooks"

/**
 * 如果path不匹配并在还在移动模式下，则隐藏组件
 * @param props.path 判断路由的最后字符标识是否不同，如果不同并在mobile模式下，则隐藏此组件
 * @returns
 */
export const ComHideMobileRouter: FC<{ path: string; children?: ReactNode }> = (props) => {
  const isMobile = useIsMobile()
  // const params = useParams()
  const location = useLocation()

  // TODO 判断路径有可能需要判断最后一级
  const isCurPath = props.path && location.pathname.endsWith(props.path)

  if (isMobile && !isCurPath) {
    return null
  }

  return <>{props.children}</>
}
