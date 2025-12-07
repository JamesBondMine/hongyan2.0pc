import { useTranslation } from "react-i18next"

import type { Toast as ToastEntity } from "~/entities"
import { Popup } from "~/system"

/**
 * Toast 属性，可传入除 children 外的 Popup 的属性
 */
export type ToastProps = {
  // Toast entity
  toast: ToastEntity
} & Omit<React.ComponentProps<typeof Popup>, "children">

/**
 * Toast
 *
 * @param props Toast 属性
 * @returns Toast 节点
 */
export const Toast: React.FC<ToastProps> = ({ toast: { message }, ...popupProps }) => {
  const { t } = useTranslation()

  return (
    <Popup
      display="flex"
      alignItems="center"
      justifyContent="center"
      px={20}
      py={8}
      bgcolor="toast.background"
      color="toast.foreground"
      typography="toast"
      borderRadius={4}
      zIndex={500}
      style={{
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
        maxWidth: "80%",
        width: "max-content",
        textAlign: "center",
      }}
      {...popupProps}
    >
      {message === "UNKNOWN" ? t("当前网络不可用") : message}
    </Popup>
  )
}
