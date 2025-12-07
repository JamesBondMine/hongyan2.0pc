import { useCallback } from "react"
import { useTranslation } from "react-i18next"

import { GroupingsMember } from "~/entities"
import { groupings } from "~/services"
import { addGrouping, deleteGroupings, updateGrouping } from "~/services/java/groupings"
import { updateUser, userModule } from "~/StateManager"
import { useFriendGroupStore } from "~/stores/friendGroups"
import { updateManyUserFields } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

/**
 * 返回用于新建分组的函数
 *
 * @returns 用于新建分组的函数
 */
export const useAddGroupingName = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return useCallback(
    async (groupingName: string) => {
      try {
        // 用于新增分组的函数
        const res = await addGrouping(groupingName)
        flashToast(t("新建分组成功"))

        return res
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}

/**
 * 返回用于重命名分组的函数
 *
 * @returns 用于重命名分组的函数
 */
export const useUpdateGroupingName = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return useCallback(
    async (groupingName: string, id: string, ugType: string) => {
      try {
        await updateGrouping({ ugName: groupingName, ugUuid: id, ugType })
        flashToast(t("更新分组名称成功"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}
/**
 * 返回用于删除分组的函数
 *
 * @returns 用于删除分组的函数
 */
export const useDeleteGroupingName = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return useCallback(
    async (data: GroupingsMember, ugUuid: string | null) => {
      try {
        await deleteGroupings({ ugUuid: data.id })
        // 被删除组内所有成员ugid变为默认分组的
        data?.children.forEach((item) => {
          userModule.dispatch(updateUser(item.id, { ugUuid: ugUuid as string }))
        })
        // 被删除组内所有成员ugid变为默认分组的
        await updateManyUserFields({ ugUuid: ugUuid as string }, { id: data?.children.map((item) => item.id) || [] })
        flashToast(t("删除分组成功"))

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}
/**
 * 返回用于更新用户分组的函数
 *
 * @returns 用于更新用户分组的函数
 */
export const useUpdateUserGrouping = () => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()

  return useCallback(
    async (object: { uguUgUuid: string; uguUserUid: string; data: { ugUuid: string } }) => {
      try {
        await groupings.updateUserGrouping(object)
        userModule.dispatch(updateUser(object.uguUserUid, object.data))
        flashToast(t("操作成功"))
        await new Promise((resolve) => setTimeout(resolve, 900))
        await useFriendGroupStore.getState().getFriendGroupTotal()

        return true
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [t, flashToast],
  )
}
