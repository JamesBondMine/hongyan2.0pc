import React, { useCallback } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso } from "react-virtuoso"

import { EmptyImage } from "~/App/View/EmptyImage"
import { MemoedVirtuosoGroupItem } from "~/App/View/GroupsView/MemoedVirtuosoGroupItem"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import type { Group } from "~/entities"
import { useGroups } from "~/hooks"
import { Grid } from "~/system"

import emptyContactsImageDark from "../assets/image-empty-contacts-dark.svg?url"
import emptyContactsImageLight from "../assets/image-empty-contacts-light.svg?url"

/**
 * 好友管理视图
 *
 * @returns 好友管理视图节点
 */
export const GroupsView: React.FC = () => {
  // 初始化拉取后不再拉取数据
  // useLoadGroupsEffect()
  const { t } = useTranslation()
  const groups = useGroups() ?? []
  const itemContentRenderer = useCallback((_index: number, group: Group) => {
    return <MemoedVirtuosoGroupItem key={`group-view-${group.id}`} group={group} />
  }, [])

  return (
    <>
      <MobileActionTitle title={t("群聊管理视图")} backTo={"/contactBook"} />
      <Grid container flexDirection="column" px={10} gap={20} flexGrow={1}>
        {groups.length ? (
          <Virtuoso data={groups} fixedItemHeight={56} itemContent={itemContentRenderer} />
        ) : (
          <EmptyImage
            lightSrc={emptyContactsImageLight}
            darkSrc={emptyContactsImageDark}
            translationKey="好友列表为空提示语句"
          />
        )}
      </Grid>
    </>
  )
}
