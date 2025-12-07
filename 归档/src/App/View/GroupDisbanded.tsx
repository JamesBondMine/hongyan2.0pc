import { useTranslation } from "react-i18next"

import { Button, Modal } from "~/components"
import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

/**
 * 群组已解散提示弹窗属性
 */
export type GroupDisbandedProps = {
  // 点击确定回调
  onConfirm?(): void
}

/**
 * 群组已解散提示弹窗
 *
 * @returns 群组已解散提示弹窗节点
 */
export const GroupDisbanded: React.FC<GroupDisbandedProps> = ({ onConfirm }) => {
  const geometry = useGeometry(document.querySelector("body"))
  const { t } = useTranslation()

  if (!geometry) {
    return null
  }

  return (
    <Modal
      anchorX={geometry.center}
      anchorY={geometry.middle}
      width={320}
      p={30}
      pb={20}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)" }}
    >
      <Grid container flexDirection="column">
        <Grid mb={18} color="groupDisbanded.foregroundTitle">
          {t("群聊解散")}
        </Grid>
        <Grid color="groupDisbanded.foregroundContent" fontSize={14}>
          {t("当前群聊已解散")}
        </Grid>
        <Grid fontSize={14} container mt={44} justifyContent="center">
          <Button color="PRIMARY" onClick={onConfirm} sx={{ px: 22, py: 4 }}>
            {t("我知道了")}
          </Button>
        </Grid>
      </Grid>
    </Modal>
  )
}
