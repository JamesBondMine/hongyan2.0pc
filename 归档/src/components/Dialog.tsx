import React from "react"

import { DraggableComponent } from "~/App/Popup/DraggableComponent"
import { DRAGGABLE_CLASSNAME } from "~/constant"
import { Popup } from "~/system"
import { useTheme } from "~/theme"

/**
 * 对话框属性，等同于 Popup 的属性
 */
export type DialogProps = {
  draggable?: boolean
} & React.ComponentProps<typeof Popup>

/**
 * 对话框
 *
 * @param props 对话框属性
 * @returns 对话框节点
 */
export const Dialog: React.FC<DialogProps> = ({
  draggable = false,
  children,
  stopPropagation = true,
  ...popupProps
}) => {
  const { theme } = useTheme()

  const className = `zero-dialog ${draggable ? DRAGGABLE_CLASSNAME : ""}`

  if (!draggable)
    return (
      <Popup
        className={className}
        display="block"
        bgcolor="common.background"
        color="text.foreground"
        border={0.5}
        borderColor="dialog.border"
        borderRadius={8}
        boxShadow={`dialog.${theme.palette.mode}`}
        stopPropagation={stopPropagation}
        {...popupProps}
      >
        {children}
      </Popup>
    )

  return (
    <DraggableComponent>
      <Popup
        className={className}
        display="block"
        bgcolor="common.background"
        color="text.foreground"
        border={0.5}
        borderColor="dialog.border"
        borderRadius={8}
        boxShadow={`dialog.${theme.palette.mode}`}
        {...popupProps}
      >
        {children}
      </Popup>
    </DraggableComponent>
  )
}
