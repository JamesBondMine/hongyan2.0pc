import { useMount } from "ahooks"
import { useCallback, useEffect, useRef, useState } from "react"
import { useTranslation } from "react-i18next"
import { Virtuoso, VirtuosoHandle } from "react-virtuoso"

import { StyleSection, TopBack } from "~/App/Settings/components"
import emptyFriendsImageDark from "~/App/View/assets/image-empty-friend-requests-dark.svg?url"
import emptyFriendsImageLight from "~/App/View/assets/image-empty-friend-requests-light.svg?url"
import { EmptyImage } from "~/App/View/EmptyImage"
import { buildConversationId, Message } from "~/entities"
import { useCollectList, useFetchCollectList } from "~/hooks"
import { CONVERSATION_TYPE, TYPE_MESSAGE_MAPPING } from "~/proto/consts"

import { CollectItemView, FavoritesItemView } from "./FavoritesItemView"

/**
 * 收藏功能视图
 *
 * @returns 收藏功能视图节点
 */
export const FavoritesView: React.FC = () => {
  const { t } = useTranslation()
  const getCollectList = useFetchCollectList()
  const collectList = useCollectList()
  const [showNoneIcon, setShowNoneIcon] = useState(false)

  const collectMessageList = collectList.map<CollectItemView>((collect) => {
    const message: Message = {
      type: TYPE_MESSAGE_MAPPING[collect.mtype],
      id: collect.smsgId,
      targetId: collect.fromUid,
      conversationId: buildConversationId(CONVERSATION_TYPE.FRIEND, collect.fromUid),
      fromUserId: collect.fromUid,
      body: JSON.parse(collect.body),
      timestamp: new Date(collect.sendTime).getTime(),
    }

    return {
      ...collect,
      message,
      id: collect.smsgId,
    }
  })

  const initialTopMostItemIndex = 0
  const virtuosoRef = useRef<VirtuosoHandle>(null)

  useMount(() => {
    getCollectList()

    if (virtuosoRef.current) {
      virtuosoRef.current?.scrollToIndex({ index: 0, align: "start" })
    }
  })
  useEffect(() => {
    setShowNoneIcon(collectList.length == 0)
  }, [collectList])

  const getItemContent = useCallback((index: number, item: CollectItemView) => {
    return <FavoritesItemView item={item} key={item.collectId} />
  }, [])

  return (
    <>
      <StyleSection>
        <TopBack title={t("收藏")} />
        {!showNoneIcon && (
          <Virtuoso
            style={{ height: `calc(100% - 65px)` }}
            ref={virtuosoRef}
            initialTopMostItemIndex={initialTopMostItemIndex}
            data={collectMessageList}
            itemContent={getItemContent}
            increaseViewportBy={100}
          />
        )}

        {showNoneIcon && (
          <EmptyImage
            lightSrc={emptyFriendsImageLight}
            darkSrc={emptyFriendsImageDark}
            translationKey="暂无收藏"
            sx={{ transform: "translateY(0)" }}
          />
        )}
      </StyleSection>
    </>
  )
}
