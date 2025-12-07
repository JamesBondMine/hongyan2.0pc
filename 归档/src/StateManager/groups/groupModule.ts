import { EntityId } from "@reduxjs/toolkit"
import { Draft } from "immer"
import { useCallback, useEffect, useState } from "react"

import { BaseUser, GroupNotifications, GroupNotificationsUnReadMessage, IGroup, IGroupChatMember } from "~/entities"
import { RobotList } from "~/services/java/biz-sdk/SystemService"

import { Action, Store } from "../store"

import { groupReducer } from "."

/**
 * Group 模块的状态类型定义
 */
export type GroupModuleModuleStroe = {
  groups: Record<EntityId, IGroup>
  groupMembers: Record<EntityId, IGroupChatMember>
  // 群机器人列表
  groupRobots: Record<EntityId, BaseUser>
  // 群id+群成员id  群成员,只在群接收到被撤回时，才会触发此逻辑
  recallGroupIDMembers: Record<string, IGroupChatMember>
  // 群邀请通知列表
  groupNotifications: Record<EntityId, GroupNotifications>
  // 群邀请通知未读数
  groupNotificationsUnReadMessage: GroupNotificationsUnReadMessage
  groupListUpdateTime?: number // 记录每次重连时群组列表更新时间，除了第一次，后续群组列表进行增量更新，此字段后面配合本地数据库使用最佳
}

export class GroupModule {
  private store: Store<GroupModuleModuleStroe>

  constructor() {
    // 初始化 GroupModuleModuleStroe 的 store
    this.store = new Store<GroupModuleModuleStroe>(
      {
        // groups: LimitedStack(200),
        // groupNotifications: LimitedStack(200),
        groups: {},
        groupMembers: {},
        groupRobots: {},
        recallGroupIDMembers: {},
        groupNotifications: {},
        groupNotificationsUnReadMessage: { unReadCount: 0, messageId: "" },
      },
      this.reducer,
    )
  }

  /**
   * reducer 函数，处理不同的 action 类型
   */
  private reducer(state: Draft<GroupModuleModuleStroe>, action: Action): void {
    groupReducer(state, action)
  }

  /**
   * 获取当前状态
   */
  getState(): GroupModuleModuleStroe {
    return this.store.getState()
  }

  /**
   * 订阅状态变化
   */
  subscribe(listener: (state: GroupModuleModuleStroe) => void): () => void {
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
 * Group 模块的实例
 */
export const groupModule = new GroupModule()

export const useGroupModel = <T extends keyof GroupModuleModuleStroe>(name: T): GroupModuleModuleStroe[T] => {
  useGroupSubscript(name)

  return groupModule.getState()[name]
}

export const useGroupSubscript = <T extends keyof GroupModuleModuleStroe>(name: T): GroupModuleModuleStroe[T] => {
  const [, setUpdate] = useState(0)

  const update = useCallback(() => {
    setUpdate((prevUpdate) => prevUpdate + 1)
  }, [])

  useEffect(() => {
    const unsubscribe = groupModule.subscribe(update)

    return () => {
      unsubscribe()
    }
  }, [update])

  return groupModule.getState()[name]
}
