import { useToggle } from "ahooks"
import React, { useCallback, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Dialog, IconButton } from "~/components"
import { Conversation, IGroup } from "~/entities"
import { useGeometry } from "~/hooks"
import { TranslationKey } from "~/i18n"
import { CONVERSATION_TYPE } from "~/proto"
import { bizClient } from "~/services/java/clients"
import { Grid } from "~/system"
import { useCurrentRoleConfigById } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as TimeIcon } from "./assets/icon-time.svg"

/**
 * 成员网格属性，可传入除 children 外的 Grid 的属性
 */
export type Props = {
  currentConversation: Conversation
  group?: IGroup
} & Omit<React.ComponentProps<typeof Grid>, "children">

type ClearItem = {
  freq: number
  key: string
  label: TranslationKey
}

const clearSelect: ClearItem[] = [
  {
    freq: 1,
    key: "1",
    label: "天",
  },
  {
    freq: 7,
    key: "7",
    label: "天",
  },
  {
    freq: 30,
    key: "30",
    label: "天",
  },
  {
    freq: 0,
    key: "",
    label: "关闭自动删除",
  },
]
/**
 * 成员网格
 *
 * @param props 成员网格属性
 * @returns 成员网格节点
 */
export const ClearTimeButton: React.FC<Props> = ({ currentConversation, group }) => {
  const { t } = useTranslation()
  const clearTimeRef = useRef<HTMLDivElement>(null)
  const [showDialog, { setLeft: closeDialog, setRight: openDialog }] = useToggle(false)
  const [freq, setFreq] = useState<number>(0)
  const clearTimeRefGeometry = useGeometry(clearTimeRef)
  // const conversationMessages = useGetConversationMessages()
  const { roleConfig } = useCurrentRoleConfigById()
  const { remoteDeleteMessage } = roleConfig || ({} as unknown)
  const currentDate = new Date()

  function saveMessages(freq: number) {
    // if (conversationMessages.length === 0) return
    //
    // // 计算时间差
    // function dateDiffInDays(a: Date, b: Date) {
    //   const MS_PER_DAY = 1000 * 60 * 60 * 24
    //   const utc1 = Date.UTC(a.getFullYear(), a.getMonth(), a.getDate())
    //   const utc2 = Date.UTC(b.getFullYear(), b.getMonth(), b.getDate())
    //
    //   return Math.floor((utc2 - utc1) / MS_PER_DAY)
    // }
    //
    // const removeId = conversationMessages
    //   .filter((item: Message) => {
    //     return dateDiffInDays(new Date(item.timestamp), currentDate) >= freq
    //   })
    //   .map((o) => o.id)
    //
    // const messages = conversationMessages.filter((item: Message) => {
    //   return dateDiffInDays(new Date(item.timestamp), currentDate) < freq
    // })
    //
    // return {
    //   removeId,
    //   messages,
    // }
  }

  const onSelectTime = async (item: { freq: number; key: string; label: string }) => {
    // 请求接口
    const currentConversationType = currentConversation?.type === CONVERSATION_TYPE.FRIEND ? 0 : 1
    try {
      await bizClient.dialog.setScheduleDialog(currentConversationType, item.freq, currentConversation?.targetId)

      // 这里写的有问题，后端为逻辑删除，数据还会在，所以在获取是会覆盖，所以不需要运行此逻辑
      // if (freq > 0) {
      //   const newMessage = saveMessages(freq)
      //
      //   if (newMessage && newMessage.messages?.length > 0) {
      //     const resultMap: Record<string, Message> = {}
      //
      //     newMessage.messages.forEach((item) => {
      //       resultMap[item.id] = item
      //     })
      //
      //     messagesModule.dispatch(
      //       clearSpecificPeopleConversation({
      //         conversationId: conversationId,
      //         selectId: newMessage.removeId,
      //         filteredData: resultMap,
      //       }),
      //     )
      //   }
      // }

      closeDialog()
    } catch (error) {
      console.log(error)
    }
  }
  const onClearTime = useCallback(
    async (e: { stopPropagation: () => void }) => {
      e.stopPropagation()

      // 获取选择信息
      if (!currentConversation) return

      const currentConversationType = currentConversation?.type === CONVERSATION_TYPE.FRIEND ? 0 : 1
      try {
        const res = await bizClient.dialog.queryScheduleDialog(currentConversationType, currentConversation?.targetId)
        setFreq(res.freq)
      } catch (error) {
        console.log(error, "error")
      }
      openDialog()
    },
    [currentConversation, openDialog],
  )

  const isGroupMenger = useMemo(() => {
    return (
      currentConversation.type === CONVERSATION_TYPE.GROUP &&
      group?.id === currentConversation.targetId &&
      (group.currentUserRole === "OWNER" || group.currentUserRole === "ADMIN")
    )
  }, [currentConversation.type, group?.id])

  // 判断单聊，是否开启远程销毁
  const isFriend = useMemo(() => {
    return currentConversation.type === CONVERSATION_TYPE.FRIEND && Boolean(remoteDeleteMessage?.configValue)
  }, [currentConversation.type, remoteDeleteMessage?.configValue])

  if (!isGroupMenger && !isFriend) return null

  return (
    <Grid
      ref={clearTimeRef}
      sx={{
        position: "relative",
      }}
    >
      <Grid>
        {/* 判断*/}
        {<IconButton iconNode={<TimeIcon />} onClick={onClearTime} />}
      </Grid>
      {showDialog && clearTimeRefGeometry && (
        <Dialog
          width={116}
          anchorX={-90}
          anchorY={20}
          offsetY={8}
          sx={{
            position: "absolute",
          }}
          onClickAway={closeDialog}
        >
          <Grid display="flex" flexDirection="column" alignItems="stretch" p={5}>
            {clearSelect.map((item, index) => (
              <Grid
                p={5}
                sx={{
                  borderRadius: "2px",
                  color: "#666",
                  textAlign: "center",
                  fontWeight: "400",
                  cursor: "pointer",
                  background: item.freq === freq ? "#ddd" : "#fff",
                  display: freq === 0 && item.freq === 0 ? "none" : "unset",
                }}
                key={index}
                onClick={() => onSelectTime(item)}
              >
                {item.key} {t(item.label)}
              </Grid>
            ))}
          </Grid>
        </Dialog>
      )}
    </Grid>
  )
}
