import { User } from "~/entities"

export interface GroupingList {
  ugOrder: string | number
  ugType: string
  ugName: string
  ugUuid: string
}

export interface Grouping {
  ugUuid: string
  id: string
  text: string
  ugOrder: string | number
  ugType: string
  children: User[]
  totalCount: number
  onlineCount: number
}
