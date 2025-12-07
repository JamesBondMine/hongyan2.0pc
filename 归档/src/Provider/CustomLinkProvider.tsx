import { useToggle } from "ahooks"
import { createContext, useState } from "react"

import { OperationType } from "~/App/View/ChatTitle/types"
import { GROUP_NOTICE_MESSAGE_ID, MESSAGE_TAB_ID } from "~/constant"
import { Group } from "~/entities"
import { useCurrentConversation, useGetGroupById } from "~/hooks"
import { TagFromServer } from "~/services/java/biz-sdk/CustomUrlService"
import { popupModule, setGroupNoticeDialog } from "~/StateManager"
import { openGroupAnnouncementListModal, openQuickApplication } from "~/StateManager/Popup/processor"
import { isElectronEnvironment } from "~/utils/electron"
export type Link = Partial<TagFromServer>

export type CustomLinContextType = {
  currentLink?: Link | TagFromServer
  operationType: OperationType
  saveAsLinkType: string
  addOrEditVisible: boolean
  deleteModalVisible: boolean
  setAddOrEditVisible?: (flag: boolean) => void
  setDeleteModalVisible?: (flag: boolean) => void
  handleEdit?: (link: Link) => void
  handleDelete?: (link: Link) => void
  setCurrentLink?: (link: Link | TagFromServer | undefined) => void
  handleClickLink?: (link: Link) => void
  setOperationType?: (type: OperationType) => void
  setSaveAsLinkType?: (type: string) => void
  handleAdd?: () => void
}
export const CustomLinkContext = createContext<CustomLinContextType>({
  currentLink: undefined,
  operationType: OperationType.ADD,
  saveAsLinkType: "0",
  addOrEditVisible: false,
  deleteModalVisible: false,
})

export const CustomLinkProvider = (props: any) => {
  const currentConversation = useCurrentConversation()
  const [links, setLinks] = useState<Link[]>([])
  const [currentLink, setCurrentLink] = useState<Link | TagFromServer | undefined>(undefined)
  const [operationType, setOperationType] = useState(OperationType.ADD)
  const [saveAsLinkType, setSaveAsLinkType] = useState("0")
  const [addOrEditVisible, { set: setAddOrEditVisible }] = useToggle(false)
  const [deleteModalVisible, { set: setDeleteModalVisible }] = useToggle(false)
  const group = useGetGroupById(currentConversation?.targetId) as Group

  const handleAdd = () => {
    setCurrentLink?.(undefined)
    setOperationType?.(OperationType.ADD)
    setSaveAsLinkType("0")
    setAddOrEditVisible?.(true)
  }

  const handleEdit = (link: Link) => {
    setCurrentLink(link)
    setOperationType(OperationType.EDIT)
    setSaveAsLinkType("0")
    setAddOrEditVisible(true)
  }

  const handleDelete = (link: Link) => {
    setCurrentLink(link)
    setDeleteModalVisible(true)
  }

  const handleClickLink = (link: Link) => {
    const { tagUrl: url, tagId, isInnerApp } = link
    switch (tagId) {
      case MESSAGE_TAB_ID:
        return
      case GROUP_NOTICE_MESSAGE_ID:
        openGroupAnnouncementListModal(group.id)

        return
      default:
        if (isElectronEnvironment) {
          if (!url) return

          if (isInnerApp) {
            openQuickApplication({
              url: url.startsWith("http://") || url.startsWith("https://") ? url : `http://${url}`,
              isShow: true,
              sourceType: currentConversation?.type,
              sourceId: String(currentConversation?.targetId),
            })

            return
          }

          window.__ELECTRON_CONTEXT_BRIDGE__?.openUrl({ url })
        } else {
          window.open(url, "_blank")
        }
    }
  }

  return (
    <CustomLinkContext.Provider
      value={{
        handleEdit,
        currentLink,
        operationType,
        saveAsLinkType,
        addOrEditVisible,
        deleteModalVisible,
        handleDelete,
        setCurrentLink,
        setOperationType,
        setSaveAsLinkType,
        setDeleteModalVisible,
        handleAdd,
        setAddOrEditVisible,
        handleClickLink,
      }}
    >
      {props.children}
    </CustomLinkContext.Provider>
  )
}
