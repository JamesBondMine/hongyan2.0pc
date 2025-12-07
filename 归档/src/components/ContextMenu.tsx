import { useCallback } from "react"

import { Popup, PopupAnchor } from "~/system"
import { useTheme } from "~/theme"

/**
 * 右键菜单属性，可传入除 PopupAnchor 所包含的属性外的 Popup 的属性
 */
export type ContextMenuProps = {
  // 右键菜单内容节点
  children: React.ReactNode
  // 锚定点
  anchor?: PopupAnchor
  // 设置锚定点的函数（仅取消设置）
  setAnchor(value: undefined): void
} & Omit<React.ComponentProps<typeof Popup>, keyof PopupAnchor>

/**
 * 右键菜单
 *
 * @param props 右键菜单属性
 * @returns 右键菜单节点
 */
export const ContextMenu: React.FC<ContextMenuProps> = ({ children, anchor, setAnchor, onClick, ...popupProps }) => {
  const { theme } = useTheme()

  const onClickAway = useCallback(() => {
    setAnchor(undefined)
  }, [setAnchor])

  const onClickProxy = useCallback(
    (e: React.MouseEvent<HTMLDivElement>) => {
      onClick && onClick(e)
      onClickAway()
    },
    [onClick, onClickAway],
  )

  if (!anchor) {
    return null
  }

  return (
    <Popup
      className="zero-context-menu"
      display="block"
      typography="contextMenu"
      color="contextMenu.foreground"
      bgcolor="contextMenu.background"
      border={0.5}
      borderColor="contextMenu.border"
      borderRadius={8}
      boxShadow={`contextMenu.${theme.palette.mode}`}
      anchorX={anchor.anchorX}
      anchorY={anchor.anchorY}
      onClickAway={onClickAway}
      onClick={onClickProxy}
      {...popupProps}
    >
      {children}
    </Popup>
  )
}
