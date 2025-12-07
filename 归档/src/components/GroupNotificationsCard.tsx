import { fontSize } from "@mui/system"
import { overflow } from "html2canvas/dist/types/css/property-descriptors/overflow"
import { forwardRef } from "react"
import { useTranslation } from "react-i18next"

import { Grid, styled } from "~/system"

import { NumericBadge } from "./NumericBadge"

/**
 * 卡片属性，可传入 Grid 的属性
 */
export type GroupNotificationsCardProps = {
  // 头像节点
  avatarNode?: React.ReactNode
  toAvatarNode?: React.ReactNode
  GroupavatarNode?: React.ReactNode
  GroupUserNameTitleNode?: React.ReactNode
  // 气泡数字
  badgeNumber?: number
  // 标题节点
  titleNode: React.ReactNode
  toTitleNode: React.ReactNode
  // 标题附加节点
  titleAddonNode?: React.ReactNode
  // 内容节点
  contentNode?: React.ReactNode
  // 内容附加节点
  contentAddonNode?: React.ReactNode
  // 卡片附加节点
  cardAddonNode?: React.ReactNode
  // 左侧 Grid 属性
  leftGridProps?: React.ComponentProps<typeof Grid>
  // 中间 Grid 属性
  centerGridProps?: React.ComponentProps<typeof Grid>
  // 右侧 Grid 属性
  rightGridProps?: React.ComponentProps<typeof Grid>
  doNotDisturbed?: boolean
  // 附言内容
  beDesc?: React.ReactNode
} & React.ComponentProps<typeof Grid>

/**
 * 卡片
 *
 * @param props 卡片属性
 * @returns 卡片节点
 */
export const GroupNotificationsCard = forwardRef<HTMLDivElement, GroupNotificationsCardProps>((props, forwardedRef) => {
  const {
    avatarNode,
    toAvatarNode,
    GroupUserNameTitleNode,
    badgeNumber,
    titleNode,
    GroupavatarNode,
    toTitleNode,
    titleAddonNode,
    contentNode,
    contentAddonNode,
    cardAddonNode,
    leftGridProps,
    centerGridProps,
    rightGridProps,
    doNotDisturbed,
    beDesc,
    ...gridProps
  } = props
  const { t } = useTranslation()

  return (
    <Grid
      ref={forwardedRef}
      className="zero-card"
      container
      flexWrap="wrap"
      gap={12}
      padding={10}
      {...gridProps}
      sx={{
        "--Grid-borderWidth": "1px",
        border: "var(--Grid-borderWidth) solid",
        borderColor: "#EEEEEE",
        borderRadius: "8px",
        flexDirection: "column",
      }}
    >
      <Grid container flexWrap="nowrap" flexDirection="row" alignItems="center" gap={10} mb={10} xs={12}>
        {avatarNode ? (
          <Grid
            className="zero-card-avatar"
            container
            flexShrink={0}
            {...leftGridProps}
            sx={{
              width: 39,
              height: 39,
            }}
          >
            <NumericBadge number={badgeNumber ?? 0} doNotDisturbed={doNotDisturbed}>
              {avatarNode}
            </NumericBadge>
          </Grid>
        ) : (
          <Grid />
        )}

        <Grid>
          <TextOverflowContainer>
            <Grid className="zero-card-title" container flexWrap="nowrap">
              {titleNode}
            </Grid>
            <TextContainer className="zero-card-content" container flexWrap="nowrap" ml={5}>
              {t("邀请")}
            </TextContainer>
            <Grid className="zero-card-title" container flexWrap="nowrap">
              {toTitleNode}
            </Grid>
            <TextContainer className="zero-card-content" container flexWrap="nowrap">
              {t("进群")}
            </TextContainer>
          </TextOverflowContainer>
          <TextOverflowContainer mt={3}>
            <TextContainer className="zero-card-content" container flexWrap="nowrap" flexShrink={0}>
              {t("申请加入")}
            </TextContainer>

            <Grid className="zero-card-title" container flexWrap="nowrap">
              {GroupUserNameTitleNode}
            </Grid>
          </TextOverflowContainer>
        </Grid>
      </Grid>
      {beDesc && (
        <Grid
          container
          flexWrap="wrap"
          sx={{
            "--Grid-borderWidth": "0.5px",
            border: "var(--Grid-borderWidth) solid",
            borderColor: "#EEEEEE",
            borderRadius: "8px",
            mb: 10,
            fontSize: 12,
            // margin: 10,
            padding: 10,
            wordBreak: "break-all",
            color: "text.foreground",
          }}
        >
          {t("附言")}: {beDesc}
        </Grid>
      )}
      {cardAddonNode && <Grid container>{cardAddonNode}</Grid>}
    </Grid>
  )
})

const TextContainer = styled(Grid)(() => ({
  // typography: "verificationInput",
  color: "text.foreground",
  fontSize: 14,
  fontWeight: 300,
  flexShrink: 0,
}))

const TextOverflowContainer = styled(Grid)(() => ({
  typography: "verificationInput",
  color: "text.foreground",
  display: "flex",
  flexDirection: "row",
  flexWrap: "nowrap",
  justifyContent: "flex-start",
  alignItems: "center",
  whiteSpace: "nowrap",
  overflow: "hidden",
  textOverflow: "ellipsis",
  paddingRight: 10,
  flexShrink: 0,
  // flex: 1,
  // flex: "1 0 auto",
  // width: "100%",
}))
