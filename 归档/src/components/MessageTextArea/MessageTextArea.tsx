import { useSize, useToggle } from "ahooks"
import { format } from "date-fns"
import { cloneDeep, isEmpty } from "lodash"
import React, {
  forwardRef,
  MutableRefObject,
  useCallback,
  useContext,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from "react"
import { useTranslation } from "react-i18next"
import Storage from "store"

import { EmojiPicker, IconButton, SimpleMenu } from "~/components"
import { AtMembersPicker } from "~/components/AtMembersPicker/AtMembersPicker"
import { TranslateIconButton } from "~/components/MessageTextArea/TranslateIconButton"
import { AT_MESSAGE_SYMBOL, CHAT_VIEW_TEXTAREA_DOM_ID } from "~/constant"
import { Conversation } from "~/entities"
import {
  useConversationQuotedId,
  useCurrentUser,
  useDetailedGroupMemberRecord,
  useFlashToast,
  useGeometry,
  useGetGroupById,
  useGetUserById,
  useGetUserDisplayName,
  useMessageSummary,
} from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { AtMemberContext } from "~/Provider/AtMemberProvider"
import { ConversationContext } from "~/Provider/ConversationProvider"
import {
  conversationModule,
  getConversationsById,
  popupModule,
  setNewSendFileConfirmationModal,
  setToggleTranslationConfigModal,
  updateConversation,
} from "~/StateManager"
import { Grid, PopupAnchor } from "~/system"
import { useTheme } from "~/theme"
import { EntityId, replaceEmojiMark } from "~/utils"
import { htmlEscape } from "~/utils/common"
import { generateDesensitizedContent } from "~/utils/generateDesensitizedContent"
import { normalize } from "~/utils/text"
import { useCurrentRoleConfigById, useTranslationSwitch } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as SendMessageEmojiIcon } from "../assets/icon-send-message-emoji.svg"
import { ReactComponent as SendMessageFileIcon } from "../assets/icon-send-message-file.svg"
import { ReactComponent as SendMessageRemoveReferenceIcon } from "../assets/icon-send-message-remove-reference.svg"
import { ReactComponent as SendMessageIcon } from "../assets/icon-send-message.svg"
import { SendFilePicker } from "../SendFilePicker/SendFilePicker"

import type { IMessageRichTextRef } from "./MessageRichText"
import { MemoMessageRichText } from "./MessageRichText"
import { ALL_MEMBERS_ID, AtGroupMemberContext, GroupMember, MessageRefType } from "./util"

// TODO: 文件超过 200 行，需要拆分

/**
 * 消息输入框属性
 */
export type MessageTextAreaProps = {
  // 会话
  currentConversation: Conversation
  // 移除引用回调
  onRemoveReference(): void
  // 变更回调
  onChange: (params: Partial<MessageRefType>) => void
  // 文件发送点击回调
  onFolderClick(): void
  // 发送回调
  onSend(): void
  autoScrollToBottom?(): void
} & Omit<React.ComponentProps<typeof Grid>, "onChange">

// 消息输入框 对外输出的ref
export interface IMessageTextAreaRef {
  selectATMember(id: EntityId, type?: boolean): void
}

/**
 * 消息输入框
 *
 * @param props 消息输入框属性
 * @returns 消息输入框节点
 */
export const MessageTextArea = forwardRef((props: MessageTextAreaProps, ref) => {
  const {
    currentConversation,
    onRemoveReference,
    onChange,
    onFolderClick: onMediaClick,
    onSend,
    autoScrollToBottom,
    ...gridProps
  } = props

  const { dispatchGroupConversationsLastTime, groupConversationsLastTimes } = useContext(ConversationContext)
  const conversationId = currentConversation.id
  // 当前用户权限
  const targetId = currentConversation.targetId
  const user = useGetUserById(targetId)
  const groupInfo = useGetGroupById(targetId)
  const currentRole = groupInfo?.currentUserRole

  const { roleConfig: upFile } = useCurrentRoleConfigById("upFile")
  const { roleConfig: upImageVideoFile } = useCurrentRoleConfigById("upImageVideoFile")
  const isShowTranslation = useTranslationSwitch()

  const { t } = useTranslation()
  const currentUser = useCurrentUser()
  const { activeId, setActiveId } = useContext(AtMemberContext)

  // 计算容器内部宽度
  const containerRef = useRef<HTMLDivElement>(null)
  const containerSize = useSize(containerRef)
  const [containerInnerWidth, setContainerInnerWidth] = useState<number>(0)
  const groupMembers = useDetailedGroupMemberRecord(conversationId)
  const getUserDisplayName = useGetUserDisplayName()
  const [manualClose, { set: setManualClose }] = useToggle()

  const isGroup = useMemo(() => {
    return currentConversation?.type === CONVERSATION_TYPE.GROUP
  }, [currentConversation])

  const groupMemberPickerWidth = useMemo(() => {
    return containerInnerWidth + 20 + 16 + 4 // containerInnerWidth  + px + gap + 4
  }, [containerInnerWidth])

  const atMemberRecord = useRef<Record<string, string>>({})

  useEffect(() => {
    if (!containerRef.current) {
      return
    }

    const computedStyle = getComputedStyle(containerRef.current)
    const paddingLeft = parseInt(computedStyle.paddingLeft, 10)
    const paddingRight = parseInt(computedStyle.paddingRight, 10)
    const gap = parseInt(computedStyle.gap, 10)
    setContainerInnerWidth(containerRef.current.clientWidth - paddingLeft - paddingRight - gap)
  }, [containerSize])

  // 根据新的值更新布局
  const [value, setValue] = useState<string>("")

  // 处理值变更
  const handleChange = useCallback(
    (newValue: string) => {
      setValue(newValue)
      onChange({ content: newValue, atRecord: atMemberRecord.current, isAt: !isEmpty(atMemberRecord.current) })
    },
    [onChange],
  )

  // 在输入的值、容器大小或按钮大小发生改变时延迟更新布局，防止因为计算的 CSS 未更新导致的行高计算错误
  // 数据变化更新界面
  useEffect(() => void requestAnimationFrame(() => true), [value, containerSize])

  const quotedId = useConversationQuotedId(currentConversation.id)
  // 初始化 TextArea 的布局
  const textareaRef = useRef<IMessageRichTextRef>()
  const quotedContent = useMessageSummary(quotedId, false, currentConversation?.id)

  // 引用时获取输入框焦点
  useEffect(() => {
    const textarea = textareaRef.current

    if (quotedContent && textarea) {
      textarea.focus()
    }
  })

  // 编辑后的发送内容可能会不存在 @ 的成员，需要在发送前检查一次
  const checkAtRecord = () => {
    const content = textareaRef.current?.getRichTextValue() || ""
    const tempObj = cloneDeep(atMemberRecord.current)
    for (const uid in tempObj) {
      const nickname = tempObj[uid]

      if (!content.includes(`@${nickname}` && nickname)) {
        delete tempObj[uid]
      }
    }
    atMemberRecord.current = tempObj
  }

  // 清空输入框
  useEffect(() => {
    const textarea = textareaRef.current

    if (!conversationId || !textarea) return

    const conv = getConversationsById(conversationId)
    const draftFromStore = normalize(conv?.drafts ?? "")
    const currentInDom = normalize(textarea.getRichTextValue())

    if (currentInDom !== draftFromStore) {
      // 里面含带标签的内容,不能直接将, draftFromStore 写入上层存储内容的逻辑,
      textarea.setInnerHTML(draftFromStore)
      textarea.focus()
      // 重新获取 输入框内容再次保存
      const currentInDom = normalize(textarea.getRichTextValue())
      handleChange(generateDesensitizedContent(currentInDom))
    } else {
      textarea.focus()
    }

    return () => {
      // 组件卸载时, 会自动获取焦点,那里保存草稿逻辑
    }
  }, [conversationId, handleChange])

  // 打开 emoji 选择器
  const containerGeometry = useGeometry(containerRef)
  const [emojiPickerAnchor, setEmojiPickerAnchor] = useState<PopupAnchor>()
  // 打开发送文件选择器
  const [filePickerAnchor, setFilePickerAnchor] = useState<PopupAnchor>()
  // 群成员选择器
  const [groupMemberAnchor, setGroupMemberAnchor] = useState<PopupAnchor>()

  const openAtMemberList = useCallback(() => {
    if (groupMemberAnchor) {
      setGroupMemberAnchor(undefined)

      return
    }

    if (!containerGeometry) {
      return
    }

    const { right: anchorX, top: anchorY } = containerGeometry
    requestAnimationFrame(() => setGroupMemberAnchor({ anchorX, anchorY }))
  }, [containerGeometry, groupMemberAnchor])

  const originFormatGroupMembers = useMemo<GroupMember[] | { id: string; nickname: string; username: string }[]>(() => {
    // const targetUser = !isGroup ? getUserById(currentConversation?.targetId as EntityId) : null
    const targetUser = !isGroup ? user : null
    const isTargetUserValid = targetUser && currentUser

    if (isGroup) {
      if (currentRole === "MEMBER" && !!groupInfo?.isPrivateChat) {
        return []
      } else {
        return [
          {
            id: ALL_MEMBERS_ID,
            nickname: t("所有人"),
            username: t("所有人"),
          },
          ...Object.values(groupMembers),
        ]
      }
    }

    if (isTargetUserValid) return [{ ...currentUser }, { ...targetUser }]

    return []
  }, [user, currentUser, groupMembers, isGroup, t, currentRole])

  // 匹配包含群成员
  const matchingGroupMembers = (value: string, members: GroupMember[]) => {
    const targetStr = value.split(AT_MESSAGE_SYMBOL).pop()?.toLowerCase() || ""

    return members.filter(({ nickname = "", userNickname = "" }: GroupMember) => {
      const nickNameStr = nickname?.toLowerCase() || ""
      const userNicknameStr = userNickname?.toLowerCase() || ""

      return nickNameStr.includes(targetStr) || userNicknameStr.includes(targetStr)
    })
  }

  const formatGroupMembers = useMemo(() => {
    if (!textareaRef.current) return []

    return matchingGroupMembers(textareaRef.current.getRichTextValue(), originFormatGroupMembers)
  }, [originFormatGroupMembers, getUserDisplayName])

  // 选中某个 @ 成员
  const selectATMember = useCallback(
    (id: EntityId, type?: boolean) => {
      const member = type ? Object.values(groupMembers) : originFormatGroupMembers
      const selectedMember = (member as GroupMember[]).find((item: GroupMember) => item.id === id)

      if (!selectedMember) return

      handleConfirmMember(selectedMember, type)
    },
    [originFormatGroupMembers],
  )

  useEffect(() => {
    if (manualClose) return

    if (textareaRef.current?.getRichTextValue().indexOf(AT_MESSAGE_SYMBOL) !== -1 && formatGroupMembers.length) {
      // 显示群成员名称
      openAtMemberList()
      setActiveId?.(formatGroupMembers[0].id)
    } else {
      setGroupMemberAnchor(undefined)
    }
  }, [formatGroupMembers.length, manualClose])

  const sendMessageOperation = useCallback(() => {
    const textarea = textareaRef.current

    if (!textarea || textarea.getRichTextValue().trim().length <= 0) return

    // 群会话 发送消息间隔设置
    if (currentConversation && isGroup) {
      let preTime = groupConversationsLastTimes[currentConversation.id]

      const previewTime = Number(preTime || 0) + Number(Storage.get("groupMessageInterval") || "0")
      const currentTime = new Date().getTime() + Number(localStorage.getItem("DifferenceTime") || "0")
      // 当前群组id
      // const currentGroupId = currentConversation.targetId
      // const currentRole = getGroupByIdCurrentUserMemberRole(currentGroupId)

      if (currentRole === "OWNER" || currentRole === "ADMIN") {
        preTime = 0
      }

      if (preTime) {
        console.log("时间", {
          result: previewTime > currentTime ? "禁止发送" : "允许发送",
          interval: `发送间隔:${Storage.get("groupMessageInterval")}`,
          differenceTime: `与服务器时间差值:${Storage.get("DifferenceTime")}`,
          previewTimeText: `下次允许发送时间:${format(previewTime, "HH:mm:ss:ssss")}`,
          newTimeText: `当前发送时间:${format(currentTime, "HH:mm:ss:ssss")}`,
        })
      }

      if (preTime && previewTime > currentTime) {
        flashToast(t("发送间隔提示"))

        return
      } else {
        dispatchGroupConversationsLastTime({
          id: currentConversation.id,
          time: currentTime,
        })
      }
    }

    checkAtRecord()
    onSend()
    autoScrollToBottom?.()
    // 重置输入框
    textareaRef.current?.setInnerHTML("")
    setValue("")
    onChange({ content: "" })
  }, [groupConversationsLastTimes, currentConversation, Storage.get("groupMessageInterval"), currentRole])

  // 处理回车发送或换行
  const onKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLElement>) => {
      if (e.key.startsWith("Arrow")) {
        if (!formatGroupMembers.length) return

        // e.preventDefault()
        /* 方向键不触发回车事件，有@成员选择时，触发@成员选中状态 */
        switch (e.key) {
          case "ArrowDown":
            {
              // @ts-ignore
              const next = formatGroupMembers.findIndex((item) => item.id == activeId) + 1

              if (next < formatGroupMembers.length) {
                setActiveId?.(formatGroupMembers[next].id)
              } else {
                setActiveId?.(formatGroupMembers[0].id)
              }
            }

            break
          case "ArrowUp":
            {
              // @ts-ignore
              const prev = formatGroupMembers.findIndex((item) => item.id == activeId) - 1

              if (prev >= 0) {
                setActiveId?.(formatGroupMembers[prev].id)
              } else {
                setActiveId?.(formatGroupMembers[formatGroupMembers.length - 1].id)
              }
            }
            break
        }

        return
      }

      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        setManualClose(true)

        // 选中某个@成员
        if (groupMemberAnchor) {
          selectATMember(activeId)

          return
        }

        sendMessageOperation()
      } else {
        setManualClose(false)
      }

      if (
        // (
        e.key == AT_MESSAGE_SYMBOL
        // ||
        //   e.key !== "Escape" ||
        //   textareaRef?.current?.value?.indexOf(AT_MESSAGE_SYMBOL) !== -1) &&
        // textareaRef?.current?.value?.trim() &&
        // formatGroupMembers.length
      ) {
        // 显示群成员名称
        formatGroupMembers.length && setActiveId?.(formatGroupMembers[0]?.id)
        openAtMemberList()
      } else {
        setGroupMemberAnchor(undefined)
      }
    },
    [
      formatGroupMembers,
      activeId,
      setActiveId,
      groupMemberAnchor,
      onSend,
      autoScrollToBottom,
      onChange,
      sendMessageOperation,
    ],
  )

  const onSendMessageClick = useCallback(() => {
    setManualClose(true)
    sendMessageOperation()
    textareaRef.current?.focus()
  }, [sendMessageOperation])

  // 在输入发生变化时设置组件内状态并触发回调
  const onChangeProxy = useCallback(
    (event: React.RefObject<HTMLElement>) => {
      if (!textareaRef.current) return

      const value = textareaRef.current.getRichTextValue()

      // 匹配最后一个 @ 后的字符串
      if (value.lastIndexOf(AT_MESSAGE_SYMBOL) !== -1) {
        const matchingMembers = matchingGroupMembers(value, originFormatGroupMembers)

        if (matchingMembers.length > 0) {
          // 显示群成员名称
          openAtMemberList()
        } else {
          setGroupMemberAnchor(undefined)
        }
      } else {
        setGroupMemberAnchor(undefined)
      }

      checkAtRecord()
      handleChange(generateDesensitizedContent(value))
    },
    [handleChange, openAtMemberList, originFormatGroupMembers],
  )

  const onEmojiClick = useCallback(() => {
    if (emojiPickerAnchor) {
      setEmojiPickerAnchor(undefined)

      return
    }

    if (!containerGeometry) {
      return
    }

    const { right: anchorX, top: anchorY } = containerGeometry
    requestAnimationFrame(() => setEmojiPickerAnchor({ anchorX, anchorY }))
  }, [emojiPickerAnchor, containerGeometry])

  const onFolderClick = useCallback(() => {
    if (filePickerAnchor) {
      setFilePickerAnchor(undefined)

      return
    }

    if (!containerGeometry) {
      return
    }

    // 点击后更新 STSToken
    // 打开窗口不需要更新 STSToken
    // getSTSToken()
    const { right: anchorX, top: anchorY } = containerGeometry
    requestAnimationFrame(() => setFilePickerAnchor({ anchorX, anchorY }))
  }, [filePickerAnchor, containerGeometry])

  // 点击 @ 列表人员
  const handleConfirmMember = useCallback((member: GroupMember, type?: boolean) => {
    let name = member.nickname || member.userNickname || t("未知用户")
    atMemberRecord.current[member?.id] = name

    const textarea = textareaRef.current

    if (textarea) {
      // type 为 true 针对于 用户头像右键 点击@好友昵称 特殊处理
      if (type) {
        textareaRef.current?.focus()
        name = AT_MESSAGE_SYMBOL + name
      } else {
        const richTextVal = textarea.getRichTextValue()

        if (richTextVal.substring(richTextVal.length - 1) !== AT_MESSAGE_SYMBOL && richTextVal !== AT_MESSAGE_SYMBOL) {
          const currIndex = richTextVal.lastIndexOf(AT_MESSAGE_SYMBOL)
          textarea.setInnerHTML(richTextVal.slice(0, currIndex + 1))
        }
      }

      name = htmlEscape(name)
      textarea.insertMember(name)
      handleChange(textarea.getRichTextValue())
    }

    setGroupMemberAnchor(undefined)
  }, [])

  // 剪切板是否可读
  const clipboardReadable = useRef<boolean>(false)
  useEffect(() => {
    const cleanupRef: MutableRefObject<(() => void) | null> = { current: null }

    void (async () => {
      try {
        const status = await navigator.permissions.query({ name: "clipboard-read" as PermissionName })
        const updateClipboardReadable = () => void (clipboardReadable.current = status.state === "granted")
        status.onchange = updateClipboardReadable
        cleanupRef.current = () => void (status.onchange = null)
        updateClipboardReadable()
      } catch {
        // 忽略错误
      }
    })()

    return () => void (cleanupRef.current && cleanupRef.current())
  }, [])

  // 输入菜单
  const [inputMenuAnchor, setInputMenuAnchor] = useState<PopupAnchor>()
  const onContextMenu = useCallback((e: React.MouseEvent<HTMLElement>) => {
    e.stopPropagation()
    e.preventDefault()
    const { pageX: anchorX, pageY: anchorY } = e
    setInputMenuAnchor({ anchorX, anchorY })
  }, [])

  const flashToast = useFlashToast()

  // 点击粘贴
  const onPasteClick = useCallback(
    async (str?: any) => {
      if (typeof str === "string") {
        const textarea = textareaRef.current

        if (!textarea) return

        const insertText = replaceEmojiMark(htmlEscape(str))
        textarea.insertContent({ content: insertText, isFocus: false })

        return
      }

      if (!window.navigator || !navigator.clipboard.read) {
        flashToast(t("暂无剪切板权限提示"))

        return
      }

      try {
        const clipboardItems = await navigator.clipboard.read()
        const cliboardContent = await navigator.clipboard.readText()
        for (const clipboardItem of clipboardItems) {
          for (const format of clipboardItem.types) {
            if (format.match("image")) {
              const blob = await clipboardItem.getType(format)
              const file = new File([blob], `filename-${new Date().getTime()}.png`, {
                type: blob.type,
                lastModified: new Date().getTime(),
              })
              file && popupModule.dispatch(setNewSendFileConfirmationModal(file))

              return
            }

            if (format.match("text")) {
              const textarea = textareaRef.current

              if (!textarea) return

              const insertText = replaceEmojiMark(htmlEscape(cliboardContent))
              textarea.insertContent({ content: insertText, isFocus: false })

              return
            }
          }
        }
      } catch (err) {
        console.log("err", { err })
        flashToast(t("暂无剪切板权限提示"))
      }
    },
    [flashToast, t],
  )

  // SVG 颜色
  const { theme } = useTheme()
  const iconForegroundActivated = useMemo(() => theme.palette.sendMessageTextArea.iconForegroundActivated, [theme])
  const iconBackgroundActivated = useMemo(() => theme.palette.sendMessageTextArea.iconBackgroundActivated, [theme])

  useImperativeHandle<any, IMessageTextAreaRef>(
    ref,
    () => {
      return {
        selectATMember,
      }
    },
    [selectATMember],
  )

  function translateIconButtonCallback() {
    popupModule.dispatch(setToggleTranslationConfigModal())
    filePickerAnchor && setFilePickerAnchor(undefined)
    emojiPickerAnchor && setEmojiPickerAnchor(undefined)
  }

  return (
    <>
      <Grid
        ref={containerRef}
        container
        alignItems="center"
        justifyContent="flex-end"
        color="common.foreground"
        bgcolor="common.background"
        px={16}
        py={12}
        pt={quotedContent === undefined ? undefined : 0}
        gap={8}
        border={1}
        borderColor="sendMessageTextArea.border"
        borderRadius={10}
        position="relative"
        sx={{
          "& textarea": {
            color: "common.foreground",
            "&::placeholder": {
              color: "text.foreground",
            },
          },
        }}
        {...gridProps}
      >
        {quotedContent && (
          <Grid
            container
            flexWrap="nowrap"
            alignItems="center"
            justifyContent="space-between"
            gap={20}
            py={6}
            px={8}
            mt={8}
            mb={6}
            width="100%"
            color="sendMessageTextArea.referenceForeground"
            bgcolor="sendMessageTextArea.referenceBackground"
            typography="sendMessageTextAreaReference"
            borderRadius={4}
            sx={{
              "&": {
                position: "relative",
              },
            }}
          >
            <Grid container alignItems="center" flexWrap="nowrap" flexGrow={1}>
              <Grid
                ml={4}
                mr={6}
                flexShrink={0}
                width={2}
                height={12}
                borderRadius={5}
                bgcolor="sendMessageTextArea.referenceIndicatorForeground"
              />
              {/* emoji 表情图片需要以html渲染 */}
              <Grid
                overflow="hidden"
                textOverflow="ellipsis"
                whiteSpace="nowrap"
                dangerouslySetInnerHTML={{ __html: quotedContent }}
              />
            </Grid>
            <IconButton
              iconNode={<SendMessageRemoveReferenceIcon />}
              sx={{ p: 3, flexShrink: 0 }}
              onClick={onRemoveReference}
            />
          </Grid>
        )}
        {/* 使用富文本框替换默认组件 */}
        <MemoMessageRichText
          ref={textareaRef}
          id={CHAT_VIEW_TEXTAREA_DOM_ID}
          placeholder={t("消息输入占位符")}
          onKeyDown={onKeyDown}
          onChange={onChangeProxy}
          onContextMenu={onContextMenu}
          onPaste={onPasteClick}
          onBlur={() => {
            const text = normalize(textareaRef.current?.getInnerHTML())
            conversationModule.dispatch(updateConversation(conversationId, { drafts: text }))
          }}
          maxLength={2000}
        />
        <SimpleMenu
          translationKey="粘贴"
          anchor={inputMenuAnchor}
          setAnchor={setInputMenuAnchor}
          onClick={() => {
            document.execCommand("paste")
          }}
        />
        <Grid
          // ref={buttonsContainerRef}
          container
          gap={8}
          pl={8}
          sx={{
            position: "relative",
          }}
        >
          {/* 翻译功能组件 */}
          {isShowTranslation && (
            <TranslateIconButton
              conversationId={conversationId}
              translateIconButtonCallback={translateIconButtonCallback}
            />
          )}

          {((upFile && upFile.configValue) || (upImageVideoFile && upImageVideoFile.configValue)) && (
            <IconButton iconNode={<SendMessageFileIcon />} sx={{ p: 2 }} onClick={onFolderClick} />
          )}
          <SendFilePicker anchor={filePickerAnchor} setAnchor={setFilePickerAnchor} onMediaClick={onMediaClick} />

          <IconButton
            iconNode={<SendMessageEmojiIcon />}
            sx={{
              p: 2,
              bgcolor: emojiPickerAnchor ? iconBackgroundActivated : undefined,
              "& svg path": { stroke: emojiPickerAnchor ? iconForegroundActivated : undefined },
              borderRadius: 6,
            }}
            onClick={onEmojiClick}
          />
          {textareaRef.current && (
            <EmojiPicker
              anchor={emojiPickerAnchor}
              setAnchor={setEmojiPickerAnchor}
              onPickEmoji={textareaRef.current.insertEmoji}
            />
          )}
          {/* 发送消息 */}
          <IconButton iconNode={<SendMessageIcon />} sx={{ p: 2 }} onClick={onSendMessageClick} />
        </Grid>
        {/**
         * TODO
         * 这里添加定位图标，点击弹框展示高德地图，支持选择POI,发送定位信息到消息中
         */}
        <AtGroupMemberContext.Provider
          value={{
            formatGroupMembers,
            isGroup,
            pickerWidth: groupMemberPickerWidth,
            onConfirmMember: handleConfirmMember,
            groupId: currentConversation?.targetId,
          }}
        >
          <AtMembersPicker anchor={groupMemberAnchor} setAnchor={setGroupMemberAnchor} />
        </AtGroupMemberContext.Provider>
      </Grid>
    </>
  )
})
