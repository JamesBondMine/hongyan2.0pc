import { useEffect, useRef } from "react"

import { UserRoleAllConfig, UserRoleConfigKeys } from "~/entities"
import { bizClient } from "~/services/java/clients"
import { session } from "~/session"
import { updateCurrentUserRoleConfig, updateUser, userModule, useUserModel } from "~/StateManager"
import { getSettingsDatabase } from "~/thunks"

// 间隔
const TIMEOUT_INTERVAL = 300 * 1000

export function useCurrentUserRoleConfig() {
  // 轮询 获取角色配置
  const pollingTimeOut = useRef<number>()

  useEffect(() => {
    return clearPolling
  }, [])

  function clearPolling() {
    clearTimeout(pollingTimeOut.current)
  }

  async function getCurrentRoleConfig() {
    try {
      clearPolling()
      const result = await bizClient.user.getCurrentUserRoleConfig()

      const roleConfig = Object.keys(result).reduce<UserRoleAllConfig>((allRoleConfig, currentRoleKey) => {
        const key = currentRoleKey as UserRoleConfigKeys
        const currentRole = allRoleConfig[key]

        allRoleConfig[key] = {
          ...currentRole,
          configValue: currentRole.configValue === "true",
        }

        return allRoleConfig
      }, result)

      // 更新当前用户 标签
      const { roleName, enName: roleNameEn } = roleConfig.allowAddFriend
      userModule.dispatch(updateUser(session.userId, { roleName, roleNameEn }))
      userModule.dispatch(updateCurrentUserRoleConfig(roleConfig))
      await getSettingsDatabase()?.setOne({
        id: "userRoleConfig",
        value: {
          ...roleConfig,
        },
      })
    } catch (e: any) {
      console.log(e)
    } finally {
      pollingTimeOut.current = window.setTimeout(getCurrentRoleConfig, TIMEOUT_INTERVAL)
    }
  }

  return { getCurrentRoleConfig, clearPolling }
}

/*
 *  根据key 获取当前角色此 key 的配置 持续更新
 *
 * */
export function useCurrentRoleConfigById(key?: UserRoleConfigKeys) {
  const currentUserRoleConfig = useUserModel("currentUserRoleConfig")
  useEffect(() => {
    if (!currentUserRoleConfig) {
      getRoleConfig()
    }
  }, [currentUserRoleConfig])

  async function getRoleConfig() {
    const result = await getSettingsDatabase()?.getById("userRoleConfig")

    // 控制是否显示标签
    if (result && result?.value) {
      const config = result.value as UserRoleAllConfig
      userModule.dispatch(updateCurrentUserRoleConfig(config))
    }
  }

  if (!currentUserRoleConfig) return { roleConfig: {} as any }

  if (key) return { roleConfig: currentUserRoleConfig[key] }

  return { roleConfig: currentUserRoleConfig }
}

// 控制翻译功能 是否显示
export function useTranslationSwitch() {
  const { roleConfig } = useCurrentRoleConfigById("translation_switch")

  return roleConfig?.configValue !== false
}
