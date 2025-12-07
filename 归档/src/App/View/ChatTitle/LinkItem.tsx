import React, { useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { LinkAvatar } from "~/App/View/ChatTitle/LinkAvatar"
import { ContextMenu, ContextMenuItem, SingleLineEllipsisGrid } from "~/components"
import { GROUP_NOTICE_MESSAGE_ID, MESSAGE_TAB_ID } from "~/constant"
import { useCurrentUser } from "~/hooks"
import { Link } from "~/Provider/CustomLinkProvider"
import { Grid, PopupAnchor } from "~/system"

export type LinkItemProps = {
  link: Link
  isAction?: boolean
  onClick: (link: Link) => void
  handleEdit?: (link: Link) => void
  handleDelete?: (link: Link) => void
  idx: number
}
export const LinkItem: React.FC<LinkItemProps> = ({ link, isAction, onClick, handleEdit, handleDelete, idx }) => {
  const cardRef = useRef<HTMLDivElement>(null)
  const [contextMenuAnchor, setContextMenuAnchor] = useState<PopupAnchor>()

  const currentUser = useCurrentUser()
  const { t } = useTranslation()
  const onContextMenu = (e: React.MouseEvent) => {
    const { pageX, pageY } = e
    e.preventDefault()
    e.stopPropagation()

    setContextMenuAnchor({
      anchorX: pageX,
      anchorY: pageY,
    })
  }

  const showOperation = useMemo(() => {
    if (!link || !currentUser) return

    return link.tagId !== MESSAGE_TAB_ID && link.tagId !== GROUP_NOTICE_MESSAGE_ID && isAction
  }, [link, currentUser, isAction])

  const menus = useMemo(
    () => [
      { onClick: () => handleEdit?.(link), label: t("编辑"), condition: showOperation },
      { onClick: () => handleDelete?.(link), label: t("删除"), condition: showOperation },
    ],
    [handleDelete, handleEdit, link, showOperation, t],
  )
  const showMenusLength = useMemo(() => menus.filter((item) => item.condition).length, [menus])
  const renderTagName = (link: Link) => {
    switch (link.tagId) {
      case MESSAGE_TAB_ID:
      case GROUP_NOTICE_MESSAGE_ID:
        // @ts-ignore
        return t(link.tagName)
      default:
        return link.tagName
    }
  }

  return (
    <>
      <Grid
        ref={cardRef}
        onContextMenu={showMenusLength ? onContextMenu : undefined}
        onClick={() => onClick(link)}
        container
        px={6}
        alignItems={"center"}
        height={24}
        borderRadius={6}
        mr={3}
        flexWrap={"nowrap"}
        flexShrink={0}
        sx={{
          color: "linkContainer.linkItem.color",
          cursor: "pointer",
          bgcolor:
            link.tagId === MESSAGE_TAB_ID ? "linkContainer.linkItem.activeBgcolor" : "linkContainer.linkItem.bgcolor",
          ":hover": {
            color: "linkContainer.linkItem.activeColor",
            bgcolor: "linkContainer.linkItem.activeBgcolor",
          },
        }}
      >
        {/*图标*/}
        <Grid mr={5}>
          <LinkAvatar link={link} />
        </Grid>
        {/*链接名称*/}
        <SingleLineEllipsisGrid>{renderTagName(link)}</SingleLineEllipsisGrid>
      </Grid>
      {showMenusLength ? (
        <ContextMenu setAnchor={setContextMenuAnchor} anchor={contextMenuAnchor}>
          <Grid container flexDirection="column" p={10} gap={6}>
            {menus.map(({ onClick, label, condition }, index) =>
              condition === undefined || condition ? (
                <ContextMenuItem onClick={onClick} key={index}>
                  {label}
                </ContextMenuItem>
              ) : null,
            )}
          </Grid>
        </ContextMenu>
      ) : null}
    </>
  )
}
