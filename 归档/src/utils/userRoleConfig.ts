import type { RoleConfigItem } from "~/services/java/biz-sdk/SystemService"
import { bizClient } from "~/services/java/clients"
import { store } from "~/store"
import { clearRoleList, setRoleList } from "~/store/roleList"

export interface RoleConfigData {
  [index: number]: RoleConfigItem
}

export const findUserRole = (roleList: Record<string, RoleConfigItem>, roleId: number): RoleConfigItem => {
  const role = roleList[roleId]

  return role || {}
}

export const cleanRoleConfig = () => {
  store.dispatch(clearRoleList())
}

export const getRoleConfig = async () => {
  try {
    const res = await bizClient.system.getRoleConfig()

    if (res && res.length > 0) {
      const currentRoleConfig = res.reduce((prev: any, next) => {
        prev[next.roleId] = next

        return prev
      }, {})

      store.dispatch(setRoleList(currentRoleConfig))
    } else {
      cleanRoleConfig()
    }
  } catch (error) {
    console.log(error)
    cleanRoleConfig()
  }
}
