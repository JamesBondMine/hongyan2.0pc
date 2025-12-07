import { format } from "date-fns"
import { uniqBy } from "lodash"
import React, { useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { Conversation, Message } from "~/entities"
import { useStateConversationMessages } from "~/hooks"
import { IMServerMessage_ServerMsgType, PaymentNoticeMessage, PaymentNoticeMessage_BizType } from "~/proto/im_message"
import { updateConversationMessage } from "~/StateManager"
import { loadMessage } from "~/StateManager/Init/loadMessage"
import { Grid } from "~/system"
import { useTheme } from "~/theme"
import { formatPaymentNoticeSummary, formatRedPacketRefundContent } from "~/utils"
import { jsonParse } from "~/utils/common"

// 默认分页大小
const defaultPageSize = 50

// 卡片节点信息
const CardItemNode: React.FC<{ title?: string; content?: string }> = ({ title, content }) => {
  const { theme } = useTheme()

  if (!content) return null

  return (
    <div style={{ display: "flex" }}>
      <span
        style={{
          display: "flex",
          flexShrink: 0,
          width: "70px",
          color: "#999",
          marginRight: "16px",
          textAlign: "right",
        }}
      >
        {title}：
      </span>
      <span
        style={{
          display: "flex",
          flexGrow: 1,
          wordBreak: "break-all",
          color: theme.palette.mode === "dark" ? "#fff" : "#333",
        }}
      >
        {content}
      </span>
    </div>
  )
}

// 支付通知卡片
const PaymentNoticeItem: React.FC<{ messageBody: PaymentNoticeMessage }> = ({ messageBody }) => {
  const { t } = useTranslation()
  const { theme } = useTheme()
  const [redPacketRefundContent, setRedPacketRefundContent] = useState("")

  // 显示标题
  const cardItemTitle = formatPaymentNoticeSummary(messageBody)
  // 显示内容
  const cardItemText = useMemo(() => {
    switch (messageBody.bizType) {
      case PaymentNoticeMessage_BizType.RED_PACKET_REFUND_IN: {
        return {
          content: t("退还金额"),
          timeTitle: t("退还时间"),
          statusTitle: t("退款方式"),
          statusContent: t("退回零钱"),
          remarkTitle: t("退款原因"),
          remarkContent: redPacketRefundContent,
        }
      }
      case PaymentNoticeMessage_BizType.SYS_RECHARGE: {
        return {
          content: t("充值金额"),
          timeTitle: t("操作时间"),
          statusTitle: t("状态"),
          statusContent: t("操作成功"),
        }
      }
      case PaymentNoticeMessage_BizType.SYS_DEDUCTION: {
        return {
          content: t("扣减金额"),
          timeTitle: t("操作时间"),
          statusTitle: t("状态"),
          statusContent: t("操作成功"),
        }
      }
      case PaymentNoticeMessage_BizType.POINT_EXCHANGE_IN: {
        return {
          content: t("兑换金额"),
          timeTitle: t("操作时间"),
          statusTitle: t("状态"),
          statusContent: t("操作成功"),
        }
      }
      default:
        return {}
    }
  }, [messageBody, redPacketRefundContent])

  // 获取信息
  const updateRedPacketRefundContent = async (redPacketInfo: any) => {
    const remarkContent = await formatRedPacketRefundContent(redPacketInfo)
    setRedPacketRefundContent(remarkContent)
  }

  // 初始化获取信息
  useEffect(() => {
    if (messageBody.bizType !== PaymentNoticeMessage_BizType.RED_PACKET_REFUND_IN || !messageBody.ext) return

    const redPacketInfo = jsonParse(messageBody.ext) || {}
    updateRedPacketRefundContent(redPacketInfo)
  }, [messageBody])

  return (
    <div style={{ paddingBlock: "8px", fontSize: "14px" }}>
      <div
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "12px",
          paddingInline: "16px",
          paddingBlockEnd: "16px",
          width: "426px",
          borderRadius: "12px",
          backgroundColor: theme.palette.mode === "dark" ? "#262626" : "#fff",
        }}
      >
        <div style={{ height: "34px", lineHeight: "34px" }}>{cardItemTitle}</div>
        <div style={{ display: "flex", flexDirection: "column", textAlign: "center" }}>
          <span style={{ color: "#999" }}>{cardItemText.content}</span>
          <span style={{ marginBlockStart: "12px", fontSize: "22px" }}>{messageBody.amount}</span>
        </div>
        <CardItemNode title={cardItemText.statusTitle} content={cardItemText.statusContent} />
        <CardItemNode title={cardItemText.remarkTitle} content={cardItemText.remarkContent} />
        <CardItemNode title={cardItemText.timeTitle} content={format(messageBody.tradeTime, "yyyy-MM-dd HH:mm:ss")} />
      </div>
    </div>
  )
}

// 支付通知
export const PaymentNotice: React.FC<{ currentConversation: Conversation }> = ({ currentConversation }) => {
  const noticeListRef = useRef<VirtuosoHandle>(null)
  // 支付通知列表数据
  const [paymentNoticeList, setPaymentNoticeList] = useState<Message[]>([])
  // 是否去过底部
  const [isBeenToBottom, setIsBeenToBottom] = useState(false)
  // 是否加载完成
  const [isFinished, setIsFinished] = useState(false)
  // 当前页码
  const [pageNumber, setPageNumber] = useState(1)
  // 会话ID
  const conversationId = String(currentConversation.id)
  // 查询默认参数
  const defaultParams = {
    conversationId,
    sMsgType: IMServerMessage_ServerMsgType.PaymentNoticeMessage,
  }
  // 状态数消息列表
  const statePaymentNoticeList = useStateConversationMessages(conversationId)

  // 最终显示列表数据
  const formatPaymentNoticeList = useMemo(() => {
    const allList = paymentNoticeList.concat(Object.values(statePaymentNoticeList))

    return uniqBy(allList, "id").sort((a, b) => a.timestamp - b.timestamp)
  }, [paymentNoticeList, statePaymentNoticeList])

  // 加载历史记录数据
  const loadMorePaymentNotice = async (params: {
    conversationId: string
    sMsgType: IMServerMessage_ServerMsgType
    pageNumber: number
  }) => {
    try {
      const resList = await loadMessage({ ...params, pageSize: defaultPageSize })

      if (!resList || resList.length < defaultPageSize) {
        setIsFinished(true)
      }

      if (!resList) return []

      return resList
    } catch (e) {
      return []
    }
  }

  // 滚动到某个位置
  const scrollToIndex = ({
    index,
    align = "center",
    behavior,
  }: {
    index: number
    align?: "start" | "center" | "end"
    behavior?: "smooth" | "auto"
  }) => {
    // console.log("滚动到位置：", index)
    if (!noticeListRef.current) return

    noticeListRef.current.scrollToIndex({ index, align, behavior })
  }

  // 滚动到顶部时加载
  const handleAtTop = async (atTop: boolean) => {
    if (!isBeenToBottom || !atTop || isFinished) return

    try {
      const nextPageNumber = pageNumber + 1
      const resList = await loadMorePaymentNotice({ ...defaultParams, pageNumber: nextPageNumber })

      if (!resList.length) return

      setPageNumber(nextPageNumber)
      // 更新列表数据
      setPaymentNoticeList((prevList) => [...resList, ...prevList])
      // 保持当前视图位置不跳动
      setTimeout(() => scrollToIndex({ index: resList.length, align: "start" }), 0)
    } catch (e) {
      console.log(e)
    }
  }

  // 滚动到底部
  const handleAtBottom = (atBottom: boolean) => {
    if (!atBottom || isBeenToBottom) return

    setIsBeenToBottom(true)
  }

  // 初始化获取数据
  useEffect(() => {
    if (!currentConversation) return

    // 更新会话消息
    updateConversationMessage(conversationId, {})
    // 加载消息
    loadMorePaymentNotice({ ...defaultParams, pageNumber }).then((list) => {
      setPaymentNoticeList(list)
    })
  }, [currentConversation])

  return (
    <Grid pl={20} height={"100%"} bgcolor={"common.backgroundSelected"}>
      {formatPaymentNoticeList.length > 0 && (
        <Virtuoso
          ref={noticeListRef}
          data={formatPaymentNoticeList}
          atTopStateChange={handleAtTop}
          atBottomStateChange={handleAtBottom}
          itemContent={(index, noticeItem) => (
            <PaymentNoticeItem messageBody={noticeItem.body as PaymentNoticeMessage} />
          )}
          initialTopMostItemIndex={formatPaymentNoticeList.length - 1}
          followOutput={(isAtBottom) => (isAtBottom ? "smooth" : isBeenToBottom ? false : "auto")}
        />
      )}
    </Grid>
  )
}
