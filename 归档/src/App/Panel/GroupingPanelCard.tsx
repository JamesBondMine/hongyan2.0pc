import { useToggle } from "ahooks"
import React, { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { ConfirmationModal, ContextMenu, ContextMenuItem, EntityCard, Input } from "~/components"
import { NestedList } from "~/components/NestedList"
import type { GroupingsMember } from "~/entities"
import { useAddGroupingName, useDefaultGroupings, useDeleteGroupingName, useUpdateGroupingName } from "~/hooks"
import { Grid, PopupAnchor } from "~/system"
import { getGeometry } from "~/utils"
interface RenderConfirmationModalProps {
  title: string
  onConfirm: () => void
  onCancel: () => void
  value?: string
}
/**
 * 分组面版卡片属性，可传入除 user 外的 EntityCard 的属性
 */
export type GroupingsPanelCardProps = {
  data: GroupingsMember
  handleItemClick: (itemId: string) => void
  expandedItems: string[]
} & Omit<React.ComponentProps<typeof EntityCard>, "entity">

/**
 * 分组面版卡片
 *
 * @param props 分组面版卡片属性
 * @returns 分组面版卡片节点
 */
export const GroupingPanelCard: React.FC<GroupingsPanelCardProps> = ({ data, handleItemClick, expandedItems }) => {
  const { t } = useTranslation()

  const [, setAnchor] = useState<PopupAnchor | undefined>()
  const inputRef = useRef<HTMLInputElement>(null)
  const defaultugUuid = useDefaultGroupings()

  const [
    showBlockFriendConfirmationModal,
    { setLeft: closeBlockFriendConfirmationModal, setRight: openBlockFriendConfirmationModal },
  ] = useToggle(false)
  const [
    showUpdateGroupingConfirmationModal,
    { setLeft: closeUpdateGroupingConfirmationModal, setRight: openUpdateGroupingConfirmationModal },
  ] = useToggle(false)
  const [
    showDeleteGroupingConfirmationModal,
    { setLeft: closeDeleteGroupingConfirmationModal, setRight: openDeleteGroupingConfirmationModal },
  ] = useToggle(false)
  // 新建分组并关闭对话框
  const addGroupingName = useAddGroupingName()
  const onConfirmBlock = useCallback(async () => {
    if (inputRef.current?.value) {
      ;(await addGroupingName(inputRef.current.value)) && closeBlockFriendConfirmationModal()
    }
  }, [closeBlockFriendConfirmationModal, addGroupingName])

  // 重命名分组并关闭对话框
  const updateGroupingName = useUpdateGroupingName()
  const onConfirmUpdate = useCallback(async () => {
    if (inputRef.current?.value) {
      ;(await updateGroupingName(inputRef.current.value, data.id, data.ugType)) &&
        closeUpdateGroupingConfirmationModal()
    }
  }, [closeUpdateGroupingConfirmationModal, updateGroupingName, data.id, data.ugType])

  // 删除分组并关闭对话框
  const deleteGroupingName = useDeleteGroupingName()
  const onConfirmDelete = useCallback(async () => {
    ;(await deleteGroupingName(data, defaultugUuid as string)) && closeDeleteGroupingConfirmationModal()
  }, [closeDeleteGroupingConfirmationModal, deleteGroupingName, data, defaultugUuid])

  // 展示右键菜单
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()
  const cardRef = useRef<HTMLDivElement>(null)
  const onContextMenu = useCallback(() => {
    const avatarGeometry = getGeometry(cardRef, ".zero-entity-card ")

    if (avatarGeometry) {
      const { right: anchorX, bottom: anchorY } = avatarGeometry
      requestAnimationFrame(() => setContextMenuAnchor({ anchorX, anchorY }))
    }
  }, [])

  // 右键菜单展示时
  useEffect(() => {
    setAnchor?.(contextMenuAnchor)
  }, [contextMenuAnchor, setAnchor])
  const renderConfirmationModal = useCallback(
    ({ title, onConfirm, onCancel, value }: RenderConfirmationModalProps) => (
      <ConfirmationModal title={title} onConfirm={onConfirm} onCancel={onCancel}>
        <Input
          value={value === "default" ? data.text : ""}
          slotProps={{ input: { ref: inputRef, maxLength: 20 } }}
          placeholder={t("请输入分组名")}
          sx={{
            backgroundColor: "scrollbar.backgroundThumb",
            typography: "verificationInput",
            color: "verificationInput.foreground",
            "&::placeholder": {
              color: "verificationInput.foregroundPlaceholder",
            },
          }}
        />
      </ConfirmationModal>
    ),
    [data.text, inputRef, t],
  )

  return (
    <>
      <NestedList
        ref={cardRef}
        data={data}
        handleItemClick={handleItemClick}
        expandedItems={expandedItems}
        onContextMenu={onContextMenu}
        selectionGroupsList={[]}
        selectionUserIds={[]}
      />
      <ContextMenu setAnchor={setContextMenuAnchor} anchor={contextMenuAnchor}>
        <Grid container flexDirection="column" p={10} gap={6}>
          {[
            { onClick: openBlockFriendConfirmationModal, label: t("添加分组") },
            { onClick: openUpdateGroupingConfirmationModal, label: t("重命名该组") },
            ...(data.ugType === "-1" ? [] : [{ onClick: openDeleteGroupingConfirmationModal, label: t("删除分组") }]),
          ].map(({ onClick, label }, index) => (
            <ContextMenuItem onClick={onClick} key={index}>
              {label}
            </ContextMenuItem>
          ))}
        </Grid>
      </ContextMenu>
      {showBlockFriendConfirmationModal &&
        renderConfirmationModal({
          title: t("添加分组"),
          onConfirm: onConfirmBlock,
          onCancel: closeBlockFriendConfirmationModal,
        })}

      {showUpdateGroupingConfirmationModal &&
        renderConfirmationModal({
          value: "default",
          title: t("重命名分组"),
          onConfirm: onConfirmUpdate,
          onCancel: closeUpdateGroupingConfirmationModal,
        })}
      {showDeleteGroupingConfirmationModal && (
        <ConfirmationModal
          title={t("删除分组")}
          confirmText={t("删除")}
          onConfirm={onConfirmDelete}
          onCancel={closeDeleteGroupingConfirmationModal}
        >
          {t("删除后，分组中的好友将自动移动到默认分组，是否继续?")}
        </ConfirmationModal>
      )}
    </>
  )
}

export const MemoedGroupingPanelCard = React.memo(GroupingPanelCard)
