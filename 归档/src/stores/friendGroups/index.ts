import { format } from "date-fns"
import { useEffect, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { create } from "zustand"
import { subscribeWithSelector } from "zustand/middleware"

import { emitUserCardChangeEventListener } from "~/App/Panel/friendGroups/event"
import { DEFAULT_FRIEND_ID } from "~/constant"
import { Groupings, UserDisableStatus } from "~/entities"
import { session } from "~/session"
import { loadGroupings } from "~/StateManager"
import { getAllFriendGroups, deleteOneFriendGroup, updateManyFriendGroupFields } from "~/utils/friendGroups"
import { getAllUserAndOnlineCount, updateManyUserFields } from "~/utils/users"

type FriendGroupStore = {
  // 全部分组
  friendGroups: Record<string, Groupings>
  // 全部在线好友id
  onlineFriendIds: Set<string>
  /** 缓存的分组统计信息，避免每次重新计算 */
  groupSumFriendIds?: Record<
    string,
    {
      onlineIds: number
      totalCount: number
    }
  >
  // 设置好友分组
  setFriendGroups: (groups: Groupings[]) => void
  // 设置在线好友ids
  setOnlineFriendIds: (ids: string[]) => Promise<void>
  // 设置分组统计信息
  setGroupSumFriendIds: (data: { ugUuid: string | null; totalCount: number; onlineCount: number }[]) => void
  // 初始化好友分组数据
  initFriendGroups: () => Promise<void>
  getFriendGroupTotal: () => Promise<void>
  // 删除好友分组
  deleteFriendGroup: (id: string) => Promise<void>
  // 修改好友分组名称
  updateFriendGroupName: (params: { id: string; name: string }) => Promise<void>
  // 获取默认分组id
  getDefaultGroupId: () => string | undefined
}

const initialState: Pick<FriendGroupStore, "friendGroups" | "groupSumFriendIds" | "onlineFriendIds"> = {
  friendGroups: {},
  groupSumFriendIds: {},
  onlineFriendIds: new Set(),
}

export const useFriendGroupStore = create<FriendGroupStore>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,
    // 设置好友分组
    setFriendGroups: (groups: Groupings[]) => {
      const friendGroups: Record<string, Groupings> = {}
      groups.forEach((group) => {
        friendGroups[group.ugUuid] = group
      })
      // console.log("=>(index.ts:54) friendGroups", friendGroups)
      set({ friendGroups })
    },
    // 批量新增在线好友ids
    setOnlineFriendIds: async (ids: string[]) => {
      try {
        const { onlineFriendIds } = get()
        const newOnlineFriendIds = new Set(onlineFriendIds)
        ids.forEach((id) => newOnlineFriendIds.add(id))

        // 批量更新本地用户表中这些用户的在线状态为 true
        if (ids.length > 0) {
          await Promise.all(ids.map((id) => updateManyUserFields({ onlineStatus: true }, { id })))
          console.log(`成功将 ${ids.length} 个用户的在线状态设置为 true`)
        }

        set({ onlineFriendIds: newOnlineFriendIds })
      } catch (error) {
        console.error("设置在线好友ids失败:", error)
      }
    },
    // 设置分组统计信息
    setGroupSumFriendIds: (data) => {
      const { friendGroups } = get()
      const groupSumFriendIds: Record<
        string,
        {
          onlineIds: number
          totalCount: number
        }
      > = {}

      data.forEach((item) => {
        // ugUuid === null 表示默认分组，使用默认分组的 ID
        let groupId: string
        const defaultGroup = Object.values(friendGroups).find((group) => group.ugType === "-1")
        let totalCount = item.totalCount

        if (item.ugUuid === null || item.ugUuid === defaultGroup?.ugUuid) {
          // 获取默认分组 ID（ugType === "-1"）
          groupId = defaultGroup?.ugUuid || "default"

          if (groupSumFriendIds[groupId]) {
            totalCount += groupSumFriendIds[groupId].totalCount
          }
        } else {
          groupId = item.ugUuid
        }

        // 暂时设置空的 onlineIds Set，后续可以根据需要更新
        groupSumFriendIds[groupId] = {
          onlineIds: item.onlineCount,
          totalCount: totalCount,
        }
      })

      // console.log("=>(index.ts) 设置分组统计信息", groupSumFriendIds)
      set({ groupSumFriendIds })
    },
    // 初始化好友分组数据（从本地数据库加载）
    initFriendGroups: async () => {
      try {
        // 从本地数据库查询所有好友分组，按 ugOrder 升序排序
        const groups = await getAllFriendGroups({}, [["ugOrder", "ASC"]])
        // console.log("=>(index.ts:67) 从本地数据库加载分组", groups)

        // 如果本地数据库没有数据，则从远端加载
        if (!groups || groups.length === 0) {
          console.log("本地数据库无分组数据，从远端加载...")
          await loadGroupings()
          // 重新从数据库读取
          const reloadedGroups = await getAllFriendGroups({}, [["ugOrder", "ASC"]])
          console.log("从远端加载后的分组数据:", reloadedGroups)

          if (reloadedGroups && Array.isArray(reloadedGroups)) {
            get().setFriendGroups(reloadedGroups)
          }

          return
        }

        if (groups && Array.isArray(groups)) {
          get().setFriendGroups(groups)
        }
      } catch (error) {
        console.error("初始化好友分组失败:", error)
      } finally {
        get().getFriendGroupTotal()
      }
    },

    // 统计 本地用户表中 分组总人数
    getFriendGroupTotal: async () => {
      try {
        const resultGroupCount = await getAllUserAndOnlineCount(
          {
            id: [DEFAULT_FRIEND_ID.FILE_ASSISTANT, session.userId],
            disableStatus: [UserDisableStatus.ACCOUNT_CANCELLATIONS],
          },
          {
            status: 1,
          },
        )
        // console.log("=>(index.ts:119) resultGroupCount", resultGroupCount)

        if (resultGroupCount && resultGroupCount.length > 0) {
          // 设置分组统计信息（只使用 ugUuid 和 totalCount）
          get().setGroupSumFriendIds(resultGroupCount)
        }
      } catch (error) {
        console.error("获取分组统计信息失败:", error)
      }
    },
    // 删除好友分组
    deleteFriendGroup: async (id: string) => {
      try {
        const { friendGroups, groupSumFriendIds, getFriendGroupTotal } = get()

        if (!friendGroups[id]) {
          console.warn(`分组不存在: ${id}`)

          return
        }

        // 将该分组下的所有用户的 ugUuid 设置为 null
        await updateManyUserFields({ ugUuid: null }, { ugUuid: id })
        console.log("已将分组下所有用户的 ugUuid 设置为 null:", id)

        // 删除指定分组
        const newFriendGroups = { ...friendGroups }
        delete newFriendGroups[id]

        set({ friendGroups: newFriendGroups })

        if (groupSumFriendIds?.[id] && groupSumFriendIds[id].totalCount) {
          await getFriendGroupTotal()
          emitUserCardChangeEventListener()
        }

        // 同步删除本地数据库数据
        await deleteOneFriendGroup(id)
        console.log("删除分组已同步到本地数据库:", id)
      } catch (error) {
        console.error("删除好友分组失败:", error)
      }
    },
    // 修改好友分组名称
    updateFriendGroupName: async ({ id, name }) => {
      try {
        const { friendGroups } = get()

        if (!friendGroups[id]) {
          console.warn(`分组不存在: ${id}`)

          return
        }

        // 更新分组名称
        const date = format(new Date(), "yyyy-MM-dd HH:mm:ss")
        const updatedGroup: Groupings = {
          ...friendGroups[id],
          ugName: name,
          ugUpdateDateTime: date,
        }

        set({
          friendGroups: {
            ...friendGroups,
            [id]: updatedGroup,
          },
        })

        // 同步更新本地数据库数据
        await updateManyFriendGroupFields({ ugName: name, ugUpdateDateTime: date }, { ugUuid: id })
        console.log("更新分组名称已同步到本地数据库:", { id, name })
      } catch (error) {
        console.error("更新好友分组名称失败:", error)
      }
    },
    // 获取默认分组id
    getDefaultGroupId: () => {
      const { friendGroups } = get()
      const defaultGroup = Object.values(friendGroups).find((group) => group.ugType === "-1")

      return defaultGroup?.ugUuid
    },
  })),
)

export const useFriendGroupList = () => {
  const { friendGroups, groupSumFriendIds } = useFriendGroupStore()
  const { t } = useTranslation()

  useEffect(() => {
    useFriendGroupStore.getState().initFriendGroups()
  }, [])

  const friendGroupsList = useMemo(() => {
    const groups = Object.values(friendGroups)
      .sort((a, b) => a.ugOrder - b.ugOrder)
      .map((item: Groupings) => {
        const { ugUuid: id, ugType, ugName } = item
        const name = ugType === "-1" && ugName === "" ? `${t("默认分组")}` : ugName

        const { totalCount = 0, onlineIds = 0 } = groupSumFriendIds?.[id] || {}

        return { ...item, id, ugName: name, text: name, children: [], totalCount: totalCount, onlineCount: onlineIds }
      })

    return groups
  }, [friendGroups, groupSumFriendIds])

  return friendGroupsList
}
