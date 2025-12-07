import type { Entity } from "~/utils"

import { User } from "./user"

/**
 * 分组列表数据 entity
 */
export type Groupings = Entity<{
  ugName: string
  ugOrder: number
  ugType: string
  ugUpdateDateTime: string
  ugUuid: string
  delFlag?: 0 | 1
}>

/**
 * 分组成员
 */
export type GroupingsMember = {
  id: string
  text: string
  children: User[]
  length: number
  onLineLength: number
  ugOrder: number
  ugType: string
}
