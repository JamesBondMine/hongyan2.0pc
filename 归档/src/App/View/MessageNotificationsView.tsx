import { useTranslation } from "react-i18next"

import { Grid } from "~/system"

/**
 * 新消息通知
 *
 * @returns 新消息通知节点
 */
export const MessageNotificationsView: React.FC = () => {
  const { t } = useTranslation()

  // TODO: 未添加内容
  return (
    <Grid container flexDirection="column" color="white" px={20} py={20}>
      {t("新消息通知")}
    </Grid>
  )
}
