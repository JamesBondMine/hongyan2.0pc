import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { THelpTextData, helpTextData } from "~/constant"
import { Grid } from "~/system"

import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"

/**
 * 帮助模态框组件的属性
 * @typedef {object} THelpModalProps
 * @property {function} onClose - 关闭模态框的回调函数
 */
export type THelpModalProps = {
  onClose(): void
}

/**
 * 帮助模态框组件
 * @param {THelpModalProps} props - 组件属性
 * @returns {JSX.Element} 帮助模态框组件
 */
export const HelpModal: React.FC<THelpModalProps> = ({ onClose }) => {
  const { t } = useTranslation()

  return (
    <Modal
      placementX="CENTER"
      placementY="MIDDLE"
      style={{ left: "50%", top: "50%", width: 320, maxWidth: "80%", maxHeight: "90%", overflowY: "auto" }}
      stopPropagation={false}
      p={20}
      onClickAway={onClose}
    >
      <Grid container justifyContent="flex-end" sx={{ cursor: "pointer" }} onClick={onClose}>
        <CloseIcon />
      </Grid>

      <Grid typography="helpModal.title" color="helpModal.titleColor" textAlign="center">
        {t("网络设置说明")}
      </Grid>

      <Grid container flexDirection="column" gap={20} whiteSpace="pre-line">
        {helpTextData.map(({ text, descriptions }: THelpTextData, index: number) => {
          return (
            <Grid key={index} container flexDirection="column" gap={10}>
              <Grid typography="helpModal.text" color="helpModal.textColor">
                {t(text)}
              </Grid>
              <Grid typography="helpModal.descriptions" color="helpModal.descriptionsColor">
                {t(descriptions)}
              </Grid>
            </Grid>
          )
        })}
      </Grid>
    </Modal>
  )
}
