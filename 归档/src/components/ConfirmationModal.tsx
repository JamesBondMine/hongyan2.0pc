import { useKeyPress } from "ahooks"
import { useTranslation } from "react-i18next"

import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

import { Button, ButtonColor } from "./Button"
import { Modal } from "./Modal"

/**
 * 模态确认对话框属性，可传入 Modal 的属性
 */
export type ConfirmationModalProps = {
  // 对话框标题
  title?: string
  // 确定按钮标题
  confirmText?: string
  concelText?: string
  // 标题容器属性
  titleContainerProps?: React.ComponentProps<typeof Grid>
  // 按钮容器属性
  buttonsContainerProps?: React.ComponentProps<typeof Grid>
  // 按钮颜色
  confirmButtonColor?: ButtonColor
  // 左侧按钮颜色
  leftButtonProps?: React.ComponentProps<typeof Grid>
  // 右侧按钮颜色
  rightButtonProps?: React.ComponentProps<typeof Grid>
  // 点击确定回调
  onConfirm?(): void
  // 点击取消回调
  onCancel?(): void
  okBtnDisabled?: boolean
} & Optional<React.ComponentProps<typeof Modal>, "anchorX" | "anchorY">

/**
 * 模态确认对话框
 *
 * @param props 模态确认对话框属性
 * @returns 模态确认对话框节点
 */
export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  confirmButtonColor,
  title,
  confirmText,
  concelText,
  titleContainerProps,
  buttonsContainerProps,
  leftButtonProps,
  rightButtonProps,
  onConfirm,
  onCancel,
  okBtnDisabled = false,
  children,
  ...modalProps
}) => {
  const geometry = useGeometry(document.querySelector("body"))
  const { t } = useTranslation()

  useKeyPress("ESC", () => onCancel && onCancel())

  if (!geometry) {
    return null
  }

  return (
    <Modal
      className="zero-confirmation-modal"
      anchorX={geometry.center}
      anchorY={geometry.middle}
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={320}
      maxWidth={"90%"}
      p={30}
      pb={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)", zIndex: 300 }}
      {...modalProps}
    >
      <Grid container flexDirection="column" flexGrow={1}>
        {Boolean(title) && (
          <Grid
            mb={18}
            color="confirmationModal.foregroundTitle"
            typography="confirmationModalTitle"
            textAlign="center"
            fontWeight={600}
            {...titleContainerProps}
          >
            {title}
          </Grid>
        )}
        <Grid
          color="confirmationModal.foregroundContent"
          typography="confirmationModalContent"
          textAlign="center"
          flexGrow={1}
        >
          {children}
        </Grid>
        <Grid container justifyContent="center" mt={40} gap={20} {...buttonsContainerProps}>
          {onCancel && (
            <Button color="SECONDARY" buttonStyle={leftButtonProps} onClick={onCancel}>
              {concelText || t("取消")}
            </Button>
          )}
          {onConfirm && (
            <Button
              color={confirmButtonColor || "PRIMARY"}
              buttonStyle={rightButtonProps}
              onClick={onConfirm}
              disabled={okBtnDisabled}
            >
              {confirmText || t("确定")}
            </Button>
          )}
        </Grid>
      </Grid>
    </Modal>
  )
}
