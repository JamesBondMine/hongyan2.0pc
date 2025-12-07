import React, { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { Modal } from "~/components"
import { GROUP_SWITCH_ENUM } from "~/constant"
import { buildConversationId } from "~/entities"
import { useGetAllGroupMembers } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { operateGroupActivityLevelModal } from "~/StateManager/Popup/processor"
import { Box, Grid } from "~/system"
import { useTheme } from "~/theme"
import { getGroupActivityLevelRules, getMemberLevelByScore } from "~/utils"

import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
import { ReactComponent as ReadMessageIcon } from "./assets/icon-read-message.svg"
import { ReactComponent as SendMessageIcon } from "./assets/icon-send-message.svg"

// 解析当前 ID
function parseModalId(modalId: string) {
  return String(modalId).split("-", 2) as string[]
}

// 我的群活跃等级
export const GroupActivityLevelModal: React.FC<{ modalId: string }> = ({ modalId }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const { levels, dailyLimit, sendMessageScore, firstReadMessageScore } = getGroupActivityLevelRules()
  const [groupId, userId] = parseModalId(modalId)
  const conversationId = buildConversationId(CONVERSATION_TYPE.GROUP, groupId)
  const groupMembers = useGetAllGroupMembers(conversationId)

  // 活跃积分数值
  const activityScore = useMemo(() => {
    if (!groupMembers) return 0

    const member = groupMembers.find((member) => member.userId === userId)

    return member?.activityScore || 0
  }, [groupMembers])

  // 活跃积分级别
  const levelName = useMemo(
    () => getMemberLevelByScore({ score: activityScore, isShowActivityLevel: GROUP_SWITCH_ENUM.OPEN }),
    [activityScore],
  )

  // 关闭弹框
  const handleCloseModal = (e: React.MouseEvent<HTMLDivElement>) => {
    e.stopPropagation()
    operateGroupActivityLevelModal()
  }

  return (
    <>
      <Modal
        placementX="CENTER"
        placementY="MIDDLE"
        stopPropagation={false}
        onClickAway={handleCloseModal}
        sx={{
          display: "flex",
          width: "480px",
          maxHeight: "90%",
          boxSizing: "border-box",
          flexDirection: "column",
          fontSize: "14px",
          color: theme.palette.mode === "dark" ? "#C2C5CC" : "#333333",
          background: theme.palette.mode === "dark" ? "#1F2123" : "#fff",
          transform: "translateX(-50%) translateY(-50%) translateY(-10vh)",
          zIndex: 300,
        }}
      >
        <Grid container sx={{ flexDirection: "column", flex: 1, flexWrap: "nowrap", minHeight: 0 }}>
          <Grid
            container
            sx={{
              padding: "20px",
              flexShrink: 0,
              justifyContent: "space-between",
              fontSize: "16px",
              fontWeight: "bold",
              borderBottom: "1px solid #F6F6F6",
            }}
          >
            <Box>{t("我的群活跃等级")}</Box>
            <Grid container sx={{ alignItems: "center", cursor: "pointer" }} onClick={handleCloseModal}>
              <CloseIcon />
            </Grid>
          </Grid>
          <Grid
            container
            sx={{
              flexDirection: "column",
              flexGrow: 1,
              flexWrap: "nowrap",
              gap: "20px",
              padding: "16px 20px",
              overflowY: "auto",
            }}
          >
            <Grid container sx={{ flexDirection: "column", gap: "8px" }}>
              <Box>{t("当前活跃等级")}</Box>
              <Grid container sx={{ alignItems: "flex-end", gap: "12px", lineHeight: 1 }}>
                <Box
                  sx={{
                    fontSize: "32px",
                    fontWeight: 700,
                    background: "linear-gradient(126.19deg, #A8CBFF 0.91%, #71AAFF 47.95%, #4791FF 83.41%)",
                    backgroundClip: "text",
                    color: "transparent",
                  }}
                >
                  {levelName}
                </Box>
                <Box sx={{ color: theme.palette.mode === "dark" ? "#4791FF" : "#0848A7" }}>
                  {t("X分", { score: Math.max(activityScore || 0, 0) })}
                </Box>
              </Grid>
            </Grid>
            <Grid container sx={{ flexDirection: "column" }}>
              <Box>{t("群活跃等级根据你在群内发消息情况变化，规则如下：")}</Box>
              <Grid container sx={{ flexDirection: "column" }}>
                <Grid
                  container
                  sx={{
                    gap: "12px",
                    paddingBlock: "12px",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #EEEEEE",
                  }}
                >
                  <Grid container sx={{ alignItems: "center" }}>
                    <ReadMessageIcon />
                  </Grid>
                  <Grid container sx={{ flexDirection: "column", flexGrow: 1, gap: "4px" }}>
                    <Box>{t("群内发言")}</Box>
                    <Box sx={{ fontSize: "12px", color: theme.palette.mode === "dark" ? "#999" : "#666" }}>
                      {t("在群内每发送一条消息得X分", { score: sendMessageScore })}
                    </Box>
                  </Grid>
                </Grid>
                <Grid container sx={{ justifyContent: "space-between", paddingBlock: "12px", gap: "12px" }}>
                  <Grid container sx={{ alignItems: "center" }}>
                    <SendMessageIcon />
                  </Grid>
                  <Grid container sx={{ flexDirection: "column", flexGrow: 1, gap: "4px" }}>
                    <Box>{t("群内在线")}</Box>
                    <Box sx={{ fontSize: "12px", color: theme.palette.mode === "dark" ? "#999" : "#666" }}>
                      {t("在群内首次已读消息得X分", { score: firstReadMessageScore })}
                    </Box>
                  </Grid>
                </Grid>
              </Grid>
            </Grid>
            <Grid container>
              <Box>{t("群活跃分值每日上限：X分", { score: dailyLimit })}</Box>
            </Grid>
            {levels.length > 0 && (
              <Grid container sx={{ flexDirection: "column", gap: "8px" }}>
                <Box>{t("群活跃等级体系")}</Box>
                <Grid
                  container
                  sx={{
                    paddingBlock: "6px",
                    flexDirection: "column",
                    flexGrow: 1,
                    border: "1px solid #EEEEEE",
                    fontSize: "12px",
                    borderRadius: "8px",
                  }}
                >
                  {levels.map((item, index) => {
                    return (
                      <Grid key={item.level} container sx={{ justifyContent: "space-between", padding: "6px 16px" }}>
                        <Box>{item.alias}</Box>
                        <Box>{item.minScore}</Box>
                      </Grid>
                    )
                  })}
                </Grid>
              </Grid>
            )}
          </Grid>
          <Grid
            container
            sx={{ margin: "10px 0 20px", flexGrow: 1, flexShrink: 0, justifyContent: "center", alignItems: "center" }}
          >
            <Box
              onClick={handleCloseModal}
              sx={{
                width: "72px",
                height: "28px",
                color: "#FFFFFF",
                background: "#4791FF",
                cursor: "pointer",
                borderRadius: "4px",
                textAlign: "center",
                lineHeight: "28px",
              }}
            >
              {t("关闭")}
            </Box>
          </Grid>
        </Grid>
      </Modal>
    </>
  )
}
