/**
 * 自定义链接容器
 */
import { useToggle, useClickAway } from "ahooks"
import { debounce } from "lodash"
import { useCallback, useContext, useEffect, useMemo, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { useTranslation } from "react-i18next"

import { EditOrAddLinkModal } from "~/App/View/ChatTitle/EditOrAddLinkModal"
import { LinkItem } from "~/App/View/ChatTitle/LinkItem"
import { MoreCustomLinks } from "~/App/View/ChatTitle/MoreLinkList"
import { OperationButton } from "~/App/View/ChatTitle/OperationButton"
import { useHandleError } from "~/App/View/ChatTitle/useHandleError"
import { ConfirmationModal } from "~/components"
import { GROUP_NOTICE_MESSAGE_ID, MESSAGE_TAB_ID } from "~/constant"
import { Conversation } from "~/entities"
import { useFlashToast, useGetGroupById } from "~/hooks"
import { useUpdateSendFileAddOrEditVisible } from "~/hooks/addOrEdit/actionDispatchers"
import { useSendFileAddOrEditModalVisible } from "~/hooks/addOrEdit/getters"
import { useUpdateSendFileCostomLinkVisible } from "~/hooks/customLink/actionDispatchers"
import { useSendFileCustomLinkModalVisible } from "~/hooks/customLink/getters"
import { TranslationKey } from "~/i18n"
import { CONVERSATION_TYPE } from "~/proto"
import { CustomLinkContext } from "~/Provider/CustomLinkProvider"
import { TagType } from "~/services/java/biz-sdk/CustomUrlService"
import { TagFromServer } from "~/services/java/biz-sdk/CustomUrlService"
import { removeCustomUrl } from "~/services/java/customUrl"
import { getCustomUrlList } from "~/services/java/customUrl"
import { getCurrentConversationId, getOnlineStatus } from "~/StateManager"
import { Grid } from "~/system"

import { ReactComponent as AddICon } from "./assets/add.svg"
import { ReactComponent as SettingIcon } from "./assets/setting.svg"
import { SettingsCustomLinks } from "./SettingsCustomLinks"
export type Link = Partial<TagFromServer>
export const LinkBox = ({
  setOfflineDuration,
  currentConversation,
}: {
  setOfflineDuration: (val: string) => void
  currentConversation: Conversation | undefined
}) => {
  const linksBoxModalRef = useRef<HTMLDivElement>(null)
  const settingBtnRef = useRef<HTMLDivElement>(null)
  const addBtnRef = useRef<HTMLDivElement>(null)
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const currentConversationId = getCurrentConversationId()
  const [isCostomLinkVisible, { set: costomLinkVisibility }] = useToggle(false)
  const [links, setLinks] = useState<Link[]>([])
  const group = useGetGroupById(currentConversation?.type === "GROUP" ? currentConversation?.targetId : undefined)

  const {
    currentLink,
    operationType,
    saveAsLinkType,
    handleAdd = () => {},
    setAddOrEditVisible,
    setDeleteModalVisible,
    handleEdit,
    addOrEditVisible,
    deleteModalVisible,
    handleDelete,
    handleClickLink,
  } = useContext(CustomLinkContext)
  const { generateErrorHandler } = useHandleError()

  const messageLink = {
    tagId: MESSAGE_TAB_ID,
    tagName: t("消息"),
  }
  const noticeLink = {
    tagId: GROUP_NOTICE_MESSAGE_ID,
    tagName: t("群公告"),
  }

  const updateCustomUrlList = useCallback(async () => {
    if (!currentConversation) return

    try {
      const res = await getCustomUrlList({
        dialog: currentConversation?.targetId,
        tagType: currentConversation?.type === CONVERSATION_TYPE.FRIEND ? TagType.SINGLE : TagType.GROUP,
      })
      const links: Link[] = res?.groupNotice
        ? [messageLink, noticeLink, ...res.conversationTagVos]
        : [messageLink, ...res.conversationTagVos]

      setLinks(links)
      const lastOnlineStatus = getOnlineStatus(res.lastLineDateTime) as TranslationKey
      setOfflineDuration(t(lastOnlineStatus))
    } catch (e: any) {
      generateErrorHandler(e?.code as number)
    }
  }, [currentConversation, currentConversationId, generateErrorHandler, messageLink, setOfflineDuration, t])

  useEffect(() => {
    const [message, notice, ...rest] = links

    if (group?.announcement?.id) {
      if (notice?.tagId !== GROUP_NOTICE_MESSAGE_ID) {
        const list = [message, noticeLink, notice, ...rest].filter((item) => !!item)
        setLinks(list)
      }
    } else {
      if (notice?.tagId && notice.tagId === GROUP_NOTICE_MESSAGE_ID) {
        const list = [message, ...rest].filter((item) => !!item)

        setLinks(list)
      }
    }
  }, [group?.announcement])

  const isActionLink = useMemo(() => {
    if (group) {
      return ["OWNER", "ADMIN"].includes(group.currentUserRole)
    }

    return true
  }, [group?.id, group?.currentUserRole, currentConversation?.targetId])

  useEffect(() => {
    updateCustomUrlList()
    costomLinkVisibility(false)
  }, [currentConversation?.targetId])

  const updateSendFileCostomLinkVisible = useUpdateSendFileCostomLinkVisible()
  const updateSendFileAddOrEditVisible = useUpdateSendFileAddOrEditVisible()
  const sendFileCustomLinkModalVisible = useSendFileCustomLinkModalVisible()
  const sendFileAddOrEditModalVisible = useSendFileAddOrEditModalVisible()
  const handleSetting = () => {
    updateSendFileAddOrEditVisible(false)
    costomLinkVisibility(!isCostomLinkVisible)
    updateSendFileCostomLinkVisible(!isCostomLinkVisible)
  }

  const handleCloseEditModal = () => {
    setAddOrEditVisible?.(false)
  }

  const confirmDelete = debounce(async () => {
    if (!currentConversation || !currentLink) return

    try {
      const res = await removeCustomUrl({
        tagId: currentLink.tagId as string,
        dialog: currentConversation?.targetId,
        tagType: currentConversation?.type === CONVERSATION_TYPE.FRIEND ? TagType.SINGLE : TagType.GROUP,
      })

      if (res) {
        flashToast(t("操作成功"))
        handleCancelDelete()
        updateCustomUrlList()
      }
    } catch (e: any) {
      generateErrorHandler(e?.code as number)
    }
  }, 250)

  const handleCancelDelete = () => {
    setDeleteModalVisible?.(false)
  }
  const linksBoxDOM = document.getElementById("linksBox") as HTMLElement

  const clickAwayRefs = [linksBoxModalRef, settingBtnRef, addBtnRef]

  useClickAway(
    () => {
      costomLinkVisibility(false)
      updateSendFileCostomLinkVisible(false)
      updateSendFileAddOrEditVisible(false)
    },
    [...clickAwayRefs],
    ["click"],
  )

  return (
    <>
      <Grid position={"relative"} width={"100%"}>
        <Grid container alignItems={"stretch"}>
          <Grid
            container
            flex={1}
            flexWrap={"nowrap"}
            sx={{
              height: 30,
              overflow: "hidden",
              "&:hover": {
                overflow: "scroll hidden",
              },
            }}
          >
            {links.map((link: Link, idx) => {
              return (
                <LinkItem
                  idx={idx}
                  link={link}
                  key={link.tagId}
                  isAction={isActionLink}
                  onClick={() => handleClickLink?.(link)}
                  handleEdit={handleEdit}
                  handleDelete={handleDelete}
                />
              )
            })}
          </Grid>
          {isActionLink && (
            <Grid container>
              {/*添加*/}
              <OperationButton onClick={handleAdd} btnRef={addBtnRef}>
                <AddICon />
              </OperationButton>
              {/*设置*/}
              <OperationButton onClick={handleSetting} btnRef={settingBtnRef}>
                <SettingIcon />
              </OperationButton>
            </Grid>
          )}
        </Grid>
        {addOrEditVisible && (
          <EditOrAddLinkModal
            onClose={handleCloseEditModal}
            type={operationType}
            saveAsLinkType={saveAsLinkType}
            currentLink={currentLink}
            successCb={updateCustomUrlList}
          />
        )}
        {deleteModalVisible && (
          <ConfirmationModal title={t("删除链接")} width={360} onConfirm={confirmDelete} onCancel={handleCancelDelete}>
            {t("确定要删除此链接")}
          </ConfirmationModal>
        )}
      </Grid>
      <Grid component="div" ref={linksBoxModalRef}>
        <GridSettingsCustomLinks
          sendFileCustomLinkModalVisible={sendFileCustomLinkModalVisible}
          linksBoxDOM={linksBoxDOM}
          links={links}
        />
        <GridMoreCustomLinks
          sendFileAddOrEditModalVisible={sendFileAddOrEditModalVisible}
          linksBoxDOM={linksBoxDOM}
          links={links}
        />
      </Grid>
    </>
  )
}

const GridSettingsCustomLinks = (props: {
  sendFileCustomLinkModalVisible: boolean
  linksBoxDOM: HTMLElement | undefined
  links: Partial<TagFromServer>[]
}) => {
  const { sendFileCustomLinkModalVisible, linksBoxDOM, links } = props

  return sendFileCustomLinkModalVisible && linksBoxDOM
    ? createPortal(<SettingsCustomLinks links={links} />, linksBoxDOM)
    : null
}

const GridMoreCustomLinks = (props: {
  sendFileAddOrEditModalVisible: boolean
  linksBoxDOM: HTMLElement | undefined
  links: Partial<TagFromServer>[]
}) => {
  const { sendFileAddOrEditModalVisible, linksBoxDOM, links } = props

  return sendFileAddOrEditModalVisible && linksBoxDOM
    ? createPortal(<MoreCustomLinks links={links} />, linksBoxDOM)
    : null
}
