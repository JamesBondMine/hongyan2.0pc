import { useKeyPress } from "ahooks"
import { useTranslation } from "react-i18next"

import { ReactComponent as CloseIcon } from "~/App/View/assets/icon-close.svg"
import { Button, ButtonColor, Modal } from "~/components"
import { useIsMobileSize } from "~/hooks"
import { Grid } from "~/system"

/**
 * 模态确认对话框属性，可传入 Modal 的属性
 */
export type ConfirmationModalProps = {
  width?: number
  // 对话框标题
  title?: string
  // 确定按钮标题
  confirmText?: string
  // 按钮颜色
  confirmButtonColor?: ButtonColor
  confirmDisabled?: boolean
  concelText?: string
  // 标题容器属性
  titleContainerProps?: React.ComponentProps<typeof Grid>
  // 按钮容器属性
  buttonsContainerProps?: React.ComponentProps<typeof Grid>
  // 内容容器样式
  containerProps?: React.ComponentProps<typeof Grid>
  // 左侧按钮样式
  leftButtonProps?: React.ComponentProps<typeof Grid>
  // 右侧按钮样式
  rightButtonProps?: React.ComponentProps<typeof Grid>

  // 点击确定回调
  onConfirm?(): void
  // 点击取消回调
  onCancel?(): void
  onClose?(): void
} & Optional<React.ComponentProps<typeof Modal>, "anchorX" | "anchorY">

/**
 * 模态确认对话框
 *
 * @param props 模态确认对话框属性
 * @returns 模态确认对话框节点
 */
export const ConfirmationModal: React.FC<ConfirmationModalProps> = ({
  width,
  title,
  confirmText,
  confirmButtonColor,
  confirmDisabled = false,
  concelText,
  buttonsContainerProps,
  leftButtonProps,
  rightButtonProps,
  containerProps,
  onConfirm,
  onCancel,
  children,
  onClose,
}) => {
  const { t } = useTranslation()
  const isMobile = useIsMobileSize()

  useKeyPress("ESC", () => onCancel && onCancel())

  return (
    <Modal
      className="zero-confirmation-modal"
      placementX="CENTER"
      placementY="MIDDLE"
      zIndex={300}
      width={width || 524}
      boxSizing="border-box"
    >
      <Grid container flexDirection={"column"}>
        <Grid
          sx={{
            width: "100%",
            borderBottom: "1px solid ",
            borderColor: "tips.borderColor",
            position: "relative",
          }}
          p={20}
          container
          justifyContent={"flex-start"}
        >
          <Grid
            sx={{
              fontSize: "confirmationModalTitle.fontSize",

              color: "common.foreground",
            }}
          >
            {title}
          </Grid>
          {Boolean(onClose) && (
            <Grid
              sx={{
                cursor: "pointer",
                position: "absolute",
                right: 20,
              }}
              onClick={onClose}
            >
              <CloseIcon width={12} height={12} />
            </Grid>
          )}
        </Grid>
        <Grid
          color="confirmationModal.foregroundContent"
          typography="confirmationModalContent"
          flexGrow={1}
          py={20}
          px={isMobile ? 12 : 20}
          {...containerProps}
        >
          {children}
        </Grid>
        <Grid container justifyContent="center" gap={20} {...buttonsContainerProps} pb={20}>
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
              disabled={confirmDisabled}
            >
              {confirmText || t("确定")}
            </Button>
          )}
        </Grid>
      </Grid>
    </Modal>
  )
}
