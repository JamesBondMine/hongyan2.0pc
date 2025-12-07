import { useFriendGroupStore } from "~/stores/friendGroups/index"

/**
 * 返回默认分组ID
 *
 * @returns 默认分组ID
 */
export const useDefaultGroupings = () => {
  return useFriendGroupStore.getState().getDefaultGroupId()
}
