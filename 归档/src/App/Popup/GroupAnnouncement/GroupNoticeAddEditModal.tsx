import type { EntityId } from "@reduxjs/toolkit"
import { useRequest } from "ahooks"
import { isEmpty } from "lodash"
import type { ChangeEvent, Dispatch, SetStateAction } from "react"
import React, { useCallback, useDeferredValue, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, Checkbox, Divider, Modal } from "~/components"
import { IGroupChat } from "~/entities"
import { useConversationByRouteParams, useFlashToast, useGetGroupMemberRole, useGropAnnouncementContent } from "~/hooks"
import { groups } from "~/services"
import { GroupNoticeListResponseItem } from "~/services/java/biz-sdk/GroupService"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { Grid, styled, TextArea } from "~/system"
import { isShowErrorMessage } from "~/utils/service"
import { useTranslationSwitch } from "~/websocket/hooks/useCurrentUserRoleConfig"

import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"
import { ReactComponent as EditIcon } from "../assets/icon-edit.svg"
import { ReactComponent as RefreshIcon } from "../assets/icon-refresh.svg"

import type { IOptionItemType } from "./AutocompleteMultiple"
import ChannelAndLanguage, { IChannelAndLanguageRef } from "./ChannelAndLanguage"

// 翻译信息列表
type TranslationListType = {
  [key: string]: {
    loading: boolean
    content: string
  }
}

// 编辑翻译信息
type EditTranslationType = {
  language: string
  translationContent: string
  setTranslationContent: Dispatch<SetStateAction<string>>
  setIsEditTranslation: Dispatch<SetStateAction<boolean>>
}

//  群公告可输入最大长度
const MAX_LENGTH = 1000

/**
 * 输入框带字符限制
 */
const TextAreaLimitLength: React.FC<{
  onChange?: (event: ChangeEvent<HTMLTextAreaElement>) => void
  defaultValue?: string
  deferredTextAreaValue: string
  setTextAreaValue: Dispatch<SetStateAction<string>>
}> = ({ onChange, defaultValue = "", deferredTextAreaValue, setTextAreaValue }) => {
  const { t } = useTranslation()

  // 输入框字符限制
  const limitLength = Math.max(defaultValue.length, MAX_LENGTH)

  // 输入框变化
  const handleChange = useCallback((event: ChangeEvent<HTMLTextAreaElement>) => {
    setTextAreaValue(event.target.value)
    onChange?.(event)
  }, [])

  return (
    <>
      <Grid
        container
        px={20}
        pt={20}
        pb={10}
        typography="groupAnnouncementDetailsModalContent"
        color="groupAnnouncementDetailsModal.foregroundContent"
        sx={{
          "& textarea": {
            color: "common.foreground",
            width: "100%",
            height: "140px",
            wordBreak: "break-all",
            fontSize: "14px",
            fontFamily: "PingFang SC, Noto Sans CJK SC, Noto Sans CJK TC, Noto Sans CJK HK, sans-serif",
          },
        }}
      >
        <TextArea
          color="common.foreground"
          placeholder={t("群公告输入占位符")}
          maxLength={limitLength}
          defaultValue={defaultValue}
          onChange={handleChange}
        />
      </Grid>
      <Grid textAlign="right" px={20}>
        {deferredTextAreaValue.length}/{limitLength}
      </Grid>
    </>
  )
}

/**
 * 翻译内容编辑模态框
 */
const TranslationEditModal: React.FC<{
  editTranslationInfo?: EditTranslationType
  setEditModalVisible: Dispatch<SetStateAction<boolean>>
}> = ({ editTranslationInfo, setEditModalVisible }) => {
  const { t } = useTranslation()
  const [textAreaValue, setTextAreaValue] = useState(editTranslationInfo?.translationContent || "")
  const deferredTextAreaValue = useDeferredValue(textAreaValue)

  // 提交保存
  const handleSaveEdit = useCallback(() => {
    editTranslationInfo?.setTranslationContent(deferredTextAreaValue)
    editTranslationInfo?.setIsEditTranslation(Boolean(deferredTextAreaValue.length))
    setEditModalVisible(false)
  }, [deferredTextAreaValue])

  return (
    <Modal
      placementX="CENTER"
      placementY="MIDDLE"
      width={420}
      height={330}
      boxSizing="border-box"
      style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)" }}
    >
      <Grid container flexDirection="column" flexWrap="nowrap" position="relative">
        {/* 关闭按钮 */}
        <Grid
          container
          position="absolute"
          top={25}
          right={20}
          sx={{ cursor: "pointer" }}
          onClick={() => setEditModalVisible(false)}
        >
          <CloseIcon />
        </Grid>
        {/* 标题 */}
        <Grid container justifyContent="center" py={20}>
          <Grid color="groupAnnouncementDetailsModal.foregroundTitle">{editTranslationInfo?.language}</Grid>
        </Grid>
        <Divider m={0} />
        {/* 输入框 */}
        <TextAreaLimitLength
          defaultValue={editTranslationInfo?.translationContent}
          deferredTextAreaValue={deferredTextAreaValue}
          setTextAreaValue={setTextAreaValue}
        />
        <Divider mt={10} mb={0} />
        {/* 保存 */}
        <Grid container py={20} justifyContent="center">
          <Button color="PRIMARY" sx={{ width: "100px" }} onClick={handleSaveEdit}>
            {t("保存")}
          </Button>
        </Grid>
      </Grid>
    </Modal>
  )
}

/**
 * 群公告语种翻译
 */
const GroupAnnouncementTranslation: React.FC<{
  translationInfo: {
    channel: string
    language: string
    languageLabel: string
    setTranslationList: Dispatch<SetStateAction<TranslationListType>>
  }
  announcementContent: string
  onEditTranslation: (editTranslationInfo: EditTranslationType) => void
}> = ({ translationInfo, announcementContent, onEditTranslation }) => {
  const { t } = useTranslation()

  // 是否已编辑
  const [isEditTranslation, setIsEditTranslation] = useState(false)
  const [translationContent, setTranslationContent] = useState("")
  const {
    data: translationData,
    refresh: translationRefresh,
    loading,
    error,
  } = useRequest(translationGroupAnnouncement)

  useEffect(() => {
    if (translationData) {
      setTranslationContent(translationData)
    }
  }, [translationData])

  useEffect(() => {
    translationInfo.setTranslationList((oldTranslationList) => {
      return {
        ...oldTranslationList,
        [translationInfo.language]: { content: translationContent, loading },
      }
    })
  }, [loading, translationContent])

  // 触发编辑翻译
  const handleEdit = useCallback(() => {
    onEditTranslation({
      language: translationInfo.languageLabel,
      translationContent,
      setTranslationContent,
      setIsEditTranslation,
    })
  }, [translationContent])

  // 翻译群公告
  function translationGroupAnnouncement() {
    return bizClient.translate.translateText(announcementContent, {
      translationChannel: translationInfo.channel,
      translationLanguage: translationInfo.language,
    })
  }

  return (
    <Grid mb={10}>
      <LanguageTranslationTitleContainer>
        <span>{translationInfo.languageLabel}</span>
        <EditIcon cursor="pointer" onClick={handleEdit} />
      </LanguageTranslationTitleContainer>
      <EllipsisContainer>
        {!isEditTranslation &&
          (loading ? (
            <>{t("翻译中")}...</>
          ) : !error ? (
            <>{translationData}</>
          ) : (error as any)?.code !== 40422 ? (
            <Grid container alignItems="center">
              <RefreshIcon onClick={translationRefresh} cursor="pointer" />
              <Grid ml={4} color="#4791FF">
                {t("翻译失败，请重试")}!
              </Grid>
            </Grid>
          ) : (
            <Grid color="#4791FF">{t("字符不足，翻译失败")}!</Grid>
          ))}
        {isEditTranslation && <>{translationContent}</>}
      </EllipsisContainer>
    </Grid>
  )
}

interface IGroupNoticeProps {
  groupInfo: IGroupChat
  editGroupNotice?: GroupNoticeListResponseItem
  onClose: (isRefresh?: boolean) => void
}

/**
 * 群组群公告详情
 *
 * @returns 群组群公告详情节点
 */
export const GroupNoticeAddEditModal: React.FC<IGroupNoticeProps> = (props) => {
  const { groupInfo, editGroupNotice, onClose } = props
  const { t } = useTranslation()

  // 公告发布配置
  const options = [
    {
      id: 0,
      label: t("发送至会话"),
    },
    {
      id: 1,
      label: t("在会话内置顶显示"),
    },
    {
      id: 2,
      label: t("发送至会话并置顶"),
    },
  ]

  // 默认选中语种
  const defaultLang = {
    label: t("英文"),
    value: "en",
  }

  const flashToast = useFlashToast()

  const currentConversation = useConversationByRouteParams()
  // const members = useDetailedGroupMemberRecord(currentConversation?.targetId)
  // const currentUserMember = members[session.userId]
  const currentUserMemberRole = useGetGroupMemberRole(currentConversation?.targetId, session.userId) || "MEMBER"

  // const textAreaRef = useRef<HTMLTextAreaElement>(null)
  const sendTranslationRef = useRef<IChannelAndLanguageRef>(null)

  // 取消和设置群公告详情对话框
  const unsetGroupAnnouncementDetailsModal = useCallback(() => {
    initGroupAnnouncement()
    onClose()
  }, [])

  const [textAreaValue, setTextAreaValue] = useState<string>("")
  const deferredTextAreaValue = useDeferredValue(textAreaValue)
  const [selectedId, setSelectedId] = useState<number>(1)

  const handleCheckboxClick = useCallback(
    (id: number) => () => {
      setSelectedId(id)
    },
    [],
  )
  const announcement = editGroupNotice || undefined

  // 默认翻译配置
  const [defaultTranslationConfig, setDefaultFTranslationConfig] = useState<any>()
  // 翻译配置
  const [translationConfig, setTranslationConfig] = useState<{
    channel: string
    langList: IOptionItemType[]
  } | null>(null)
  // 是否提交翻译
  const [isTranslationGroupAnnouncement, setIsTranslationGroupAnnouncement] = useState(false)
  // 是否允许发布
  const [isAllowPublish, setIsAllowPublish] = useState(false)
  // 是否发布
  const [isGroupAnnouncementPublish, setIsGroupAnnouncementPublish] = useState(false)
  // 编辑语种翻译
  const [editModalVisible, setEditModalVisible] = useState(false)
  // 语种翻译信息
  const [editTranslationInfo, setEditTranslationInfo] = useState<EditTranslationType>()
  // 选择语种翻译内容
  const [translationList, setTranslationList] = useState<TranslationListType>({})
  // 群公告内容
  const announcementTranslate = useGropAnnouncementContent(
    announcement?.content || "",
    announcement?.translateContent || "",
  )

  const isShowTranslation = useTranslationSwitch()

  // 更新翻译账户状态
  useEffect(() => {
    // 翻译状态
    setIsTranslationGroupAnnouncement(false)
  }, [])

  useEffect(() => {
    if (!announcement) return

    if (announcement?.content) {
      setTextAreaValue(announcement.content)
    }

    if (announcement?.translateContent) {
      // 初始化翻译配置
      setDefaultFTranslationConfig(JSON.parse(announcement.translateContent))
    }
  }, [announcement])

  // 翻译信息加载
  useEffect(() => {
    if (isTranslationGroupAnnouncement && Object.values(translationList).findIndex((t) => t.loading) === -1) {
      setIsAllowPublish(true)
    } else {
      setIsAllowPublish(false)
    }
  }, [translationList])

  // 获取群公告翻译信息字符串
  const getTranslationListText = useCallback((channel: string, langList: TranslationListType) => {
    const resultLangList = Object.keys(langList).reduce(
      (
        result: {
          [key: string]: string
        },
        key: string,
      ) => {
        result[key] = langList[key].content

        return result
      },
      {},
    )
    const resultChannel = {
      channelId: channel,
    }

    return JSON.stringify({
      ...resultChannel,
      ...resultLangList,
    })
  }, [])

  // 不稳定的删除群公告
  const deleteGroupNotice = useCallback(async () => {
    // 不需要在此处删除公告
    return
    // const group = groupInfo
    //
    // if (!group || !group.announcement) {
    //   return
    // }
    //
    // try {
    //   group.announcement.id && (await groups.deleteGroupNotice(group.id, group.announcement.id))
    // } catch (error: any) {
    //   if (isShowErrorMessage(error)) {
    //     flashToast(error.message)
    //   }
    //
    //   return
    // }
    //
    // unsetGroupAnnouncementDetailsModal()
    // groupModule.dispatch(updateGroup(group?.id, { announcement: undefined }))
  }, [groupInfo, unsetGroupAnnouncementDetailsModal, flashToast])

  // 创建群公告
  const createGroupAnnouncement = useCallback(
    async (groupId: EntityId) => {
      const translationContent =
        isTranslationGroupAnnouncement && translationConfig?.channel
          ? getTranslationListText(translationConfig.channel, translationList)
          : ""

      try {
        await groups.createGroupNotice(groupId, deferredTextAreaValue, translationContent, selectedId)
        onClose(true)
        flashToast(t("发布成功"))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return
      }
    },
    [
      translationConfig?.channel,
      translationList,
      unsetGroupAnnouncementDetailsModal,
      deferredTextAreaValue,
      selectedId,
      flashToast,
    ],
  )

  // 编辑更新群公告
  const updateGroupNotice = useCallback(
    async (announcementId: EntityId, groupId: EntityId, selectedId: number) => {
      const translationContent =
        isTranslationGroupAnnouncement && translationConfig?.channel
          ? getTranslationListText(translationConfig.channel, translationList)
          : ""

      try {
        await groups.updateGroupNotice(announcementId, groupId, deferredTextAreaValue, translationContent, selectedId)
        onClose(true)
        flashToast(t("编辑成功"))
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return
      }
    },
    [
      translationConfig?.channel,
      translationList,
      unsetGroupAnnouncementDetailsModal,
      deferredTextAreaValue,
      selectedId,
      flashToast,
    ],
  )

  // 提交公告信息
  const onConfirm = useCallback(async () => {
    const group = groupInfo

    if (!group) {
      return
    }

    if (deferredTextAreaValue.trim().length === 0) {
      flashToast(t("公告内容不能为空"))

      return
    }

    if (editGroupNotice && editGroupNotice.noticeId) {
      void (await updateGroupNotice(editGroupNotice.noticeId, group.id, selectedId))

      return
    }

    // group.announcement => isEmpty(group.announcement)---新建的群 group.announcement 为 "{}"，所以不能使用 !group.announcement 判断
    if (isEmpty(editGroupNotice)) {
      void (await createGroupAnnouncement(group.id))

      return
    }
  }, [
    createGroupAnnouncement,
    deleteGroupNotice,
    groupInfo,
    deferredTextAreaValue.length,
    updateGroupNotice,
    selectedId,
  ])

  // 通道语种切换
  const handleChangeTranslationConfig = useCallback((config: IChannelAndLanguageRef) => {
    const { selectedChannel, selectedLanguage } = config

    if (selectedChannel.length && selectedLanguage) {
      setTranslationConfig({
        channel: selectedChannel[0].value,
        langList: selectedLanguage,
      })
    } else {
      setTranslationConfig(null)
    }
  }, [])

  // 发布原文
  const handlePublishText = async () => {
    if (deferredTextAreaValue.trim().length === 0) {
      flashToast(t("公告内容不能为空"))

      return
    }

    // 发布状态
    setIsGroupAnnouncementPublish(true)
  }

  // 提交翻译
  const handleSubmitTranslation = async () => {
    if (deferredTextAreaValue.trim().length === 0) {
      flashToast(t("公告内容不能为空"))

      return
    }

    if (!translationConfig?.channel || !translationConfig?.langList.length) {
      return flashToast(t("选择群公告翻译通道和语种"))
    }

    // 翻译公告状态
    setIsTranslationGroupAnnouncement(true)
  }

  // 发布翻译群公告
  const handlePublishTranslation = () => {
    if (!translationList[defaultLang.value].content) {
      return flashToast(t("英文内容不可为空"))
    }

    // 发布状态
    setIsGroupAnnouncementPublish(true)
  }

  // 编辑语种
  const handleEditLanguageTranslation = (editTranslationInfo: EditTranslationType) => {
    setEditModalVisible(true)
    setEditTranslationInfo(editTranslationInfo)
  }

  // 初始化群公告编辑配置
  const initGroupAnnouncement = useCallback(() => {
    setIsGroupAnnouncementPublish(false)
    setIsTranslationGroupAnnouncement(false)
    setTextAreaValue("")
    setTranslationConfig(null)
    setTranslationList({})
    setDefaultFTranslationConfig({})
    setSelectedId(1)
  }, [])

  return (
    <>
      <Modal
        maxWidth={420}
        width="90%"
        boxSizing="border-box"
        style={{ transform: "translateX(-50%) translateY(-50%)", zIndex: 310 }}
      >
        {/* 默认展示 */}
        {!isGroupAnnouncementPublish && (
          <Grid container flexDirection="column" position="relative">
            {/* 关闭按钮 */}
            <Grid
              container
              position="absolute"
              top={15}
              right={10}
              p={10}
              sx={{ cursor: "pointer" }}
              alignItems="center"
              justifyContent="center"
              onClick={unsetGroupAnnouncementDetailsModal}
            >
              <CloseIcon />
            </Grid>
            <Grid container justifyContent="center" py={20} typography="announcementModalTitle">
              <Grid color="groupAnnouncementDetailsModal.foregroundTitle">{t("群公告")}</Grid>
            </Grid>
            <Divider m={0} />
            {/* 是否普通成员 */}
            {currentUserMemberRole === "MEMBER" ? (
              <Grid
                container
                flexGrow={1}
                px={20}
                my={20}
                typography="groupAnnouncementDetailsModalContent"
                color="groupAnnouncementDetailsModal.foregroundContent"
                sx={{
                  minHeight: 260,
                  maxHeight: "60vh",
                  wordBreak: "break-all",
                  overflowY: "auto",
                }}
              >
                {announcementTranslate}
              </Grid>
            ) : isTranslationGroupAnnouncement ? (
              // 提交翻译且已登录翻译账户
              <>
                {/* 原文标题 */}
                <LanguageTranslationTitleContainer>{t("原文")}</LanguageTranslationTitleContainer>
                <EllipsisContainer>{deferredTextAreaValue}</EllipsisContainer>
                <Divider mt={20} mb={6} />
                {/* 译文标题 */}
                <LanguageTranslationTitleContainer>{t("译文")}</LanguageTranslationTitleContainer>
                {/* 译文列表 */}
                <LanguageTranslationListContainer>
                  {translationConfig?.langList.map((lang) => {
                    return (
                      <GroupAnnouncementTranslation
                        key={lang.value}
                        translationInfo={{
                          channel: translationConfig.channel,
                          language: lang.value,
                          languageLabel: lang.label,
                          setTranslationList,
                        }}
                        announcementContent={deferredTextAreaValue}
                        onEditTranslation={handleEditLanguageTranslation}
                      />
                    )
                  })}
                </LanguageTranslationListContainer>
                <Grid container py={20} justifyContent="center">
                  <Button
                    color="PRIMARY"
                    sx={{ width: "100px" }}
                    onClick={handlePublishTranslation}
                    disabled={!isAllowPublish}
                  >
                    {t("发布")}
                  </Button>
                </Grid>
              </>
            ) : (
              <>
                <TextAreaLimitLength
                  defaultValue={announcement?.content}
                  deferredTextAreaValue={deferredTextAreaValue}
                  setTextAreaValue={setTextAreaValue}
                />
                <Divider mt={10} />
                {isShowTranslation && (
                  <Grid px={20} mb={12} fontSize={14} color="#666">
                    {t("选择群公告翻译通道和语种")}
                  </Grid>
                )}
                {/* 选择通道和语种 */}
                {isShowTranslation && (
                  <ChannelAndLanguage
                    ref={sendTranslationRef}
                    onChange={handleChangeTranslationConfig}
                    defaultLang={defaultLang}
                    defaultTranslationConfig={defaultTranslationConfig}
                  />
                )}
                {/* 发布提交 */}
                <Grid container py={20} gap={50} justifyContent="center">
                  <Button
                    sx={{
                      width: "100px",
                      color: "groupAnnouncementDetailsModal.skeletonButtonColor",
                      borderWidth: "1px",
                      borderStyle: "solid",
                      borderColor: "groupAnnouncementDetailsModal.skeletonButtonColor",
                    }}
                    onClick={handlePublishText}
                  >
                    {t("发布原文")}
                  </Button>
                  {isShowTranslation && (
                    <Button color="PRIMARY" sx={{ width: "100px" }} onClick={handleSubmitTranslation}>
                      {t("提交翻译")}
                    </Button>
                  )}
                </Grid>
              </>
            )}
          </Grid>
        )}
        {/* 提交发布 */}
        {isGroupAnnouncementPublish && currentUserMemberRole !== "MEMBER" && (
          <Grid container flexDirection="column" position="relative">
            {/* 关闭按钮 */}
            <Grid
              container
              position="absolute"
              top={15}
              right={10}
              p={10}
              sx={{ cursor: "pointer" }}
              alignItems="center"
              justifyContent="center"
              onClick={unsetGroupAnnouncementDetailsModal}
            >
              <CloseIcon />
            </Grid>
            <Grid container p={20} typography="announcementModalTitle">
              <Grid color="groupAnnouncementDetailsModal.foregroundTitle">{t("群公告发布设置")}</Grid>
            </Grid>
            {options.map((option) => (
              <React.Fragment key={option.id}>
                <Grid container alignItems="center" px={24} mt={14} onClick={handleCheckboxClick(option.id)}>
                  <Checkbox checked={selectedId === option.id} />
                  <Grid ml={10} color="secondary.contrastText" fontSize={14} sx={{ cursor: "pointer" }}>
                    {option.label}
                  </Grid>
                </Grid>
              </React.Fragment>
            ))}
            <Grid
              container
              pt={28}
              pb={18}
              pr={32}
              gap={16}
              justifyContent="flex-end"
              sx={{
                "& button": {
                  padding: 0,
                  width: "96px",
                  height: "36px",
                },
              }}
            >
              <Button
                sx={{
                  color: "groupAnnouncementDetailsModal.cancelButtonForeground",
                  bgcolor: "groupAnnouncementDetailsModal.cancelButtonBackground",
                }}
                onClick={unsetGroupAnnouncementDetailsModal}
              >
                {t("取消")}
              </Button>
              <Button color="PRIMARY" onClick={onConfirm}>
                {t("确定")}
              </Button>
            </Grid>
          </Grid>
        )}
      </Modal>
      {/* 翻译编辑模态框 */}
      {editModalVisible && (
        <TranslationEditModal setEditModalVisible={setEditModalVisible} editTranslationInfo={editTranslationInfo} />
      )}
    </>
  )
}

// 语种翻译列表
const LanguageTranslationListContainer = styled(Grid)(
  () => `
    height: 322px;
    overflow: hidden;
    overflow-y: auto;
  `,
)

// 语种翻译标题
const LanguageTranslationTitleContainer = styled(Grid)(
  () => `
    display: flex;
    padding: 0 20px;
    margin-top: 10px;
    font-size: 16px;
    color: #333;
    line-height: 22px;
    align-items: center;

    & span {
      margin-right: 6px;
    }
  `,
)

// 三行文本样式
const EllipsisContainer = styled(Grid)(
  () => `
    padding: 0 20px;
    margin-top: 10px;
    font-size: 14px;
    color: #666;
    line-height: 20px;
    overflow: hidden;
    text-overflow: ellipsis;
    display: -webkit-box;
    -webkit-line-clamp: 3;
    -webkit-box-orient: vertical;
  `,
)
