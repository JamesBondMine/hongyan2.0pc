import { EntityId } from "@reduxjs/toolkit"
import { Draft } from "immer"
import { useCallback, useEffect, useState } from "react"

import type { Invitation, User } from "~/entities"
import { UserRoleAllConfig } from "~/entities"

import { Action, Store } from "../store"

import { userReducer } from "./reducer"

export type TranslateConfig = {
  channel: string
  level: number
  targetLang: string
  translateSwitch: number
  userUid: EntityId
  dialogId: EntityId
  id?: EntityId
}

/**
 * User 模块的状态类型定义
 */
export type UserModuleState = {
  // 所有加载过的用户
  users: Record<string, User>
  // 好友
  friends: Record<string, User>
  // 黑名单
  blockUsers: Record<string, User>
  // 通过搜索，搜索到的用户id
  searchUsersResultId: string[] | undefined
  // 好友邀请通知列表
  userNotifications: Record<EntityId, Invitation>
  // 当前登陆用户 角色权限
  currentUserRoleConfig?: UserRoleAllConfig
  // 本地存储好友列表更新时间，以便下次做增量更新
  friendListUpdateTime?: number
  // 好友邀请未读数量
  userInvitationsNum: number
  // 好友邀请列表更新时间
  userInvitationsUpdateTime?: string

  readList: string[]
}

export class UserModule {
  private store: Store<UserModuleState>

  constructor() {
    // 初始化 UserModuleStroe 的 store
    this.store = new Store<UserModuleState>(
      {
        // users: LimitedStack(200),
        // friends: LimitedStack(200),
        // blockUsers: LimitedStack(200),
        users: {},
        friends: {},
        blockUsers: {},
        searchUsersResultId: undefined,
        userNotifications: {},
        currentUserRoleConfig: undefined,
        userInvitationsNum: 0,
        userInvitationsUpdateTime: undefined,

        readList: JSON.parse(localStorage.getItem("readList") || "[]"),
      },
      this.reducer,
    )
  }

  /**
   * reducer 函数，处理不同的 action 类型
   */
  private reducer(state: Draft<UserModuleState>, action: Action): void {
    userReducer(state, action)
  }

  /**
   * 获取当前状态
   */
  getState(): UserModuleState {
    return this.store.getState()
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: UserModuleState) => void): () => void {
    return this.store.subscribe(listener)
  }

  /**
   * 分发 action
   */
  dispatch(action: Action): void {
    this.store.dispatch(action)
  }

  /**
   * 重置 当前所有状态
   */
  resetState(): void {
    this.store.resetState()
  }
}

/**
 * User 模块的实例
 */
export const userModule = new UserModule()

export const useUserModel = <T extends keyof UserModuleState>(name: T): UserModuleState[T] => {
  useUserSubscript(name)

  return userModule.getState()[name]
}

export const useUserSubscript = <T extends keyof UserModuleState>(name: T): UserModuleState[T] => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [])

  useEffect(() => {
    const unsubscribe = userModule.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [update])

  return userModule.getState()[name]
}
