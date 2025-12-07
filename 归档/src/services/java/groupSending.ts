import { CreateHairGroupParams, SendHairMessageParams } from "~/services/java/biz-sdk/type"
import { bizClient } from "~/services/java/clients"
import { PaginationType } from "~/utils/types"

export const createHairGroup = async (params: CreateHairGroupParams) => {
  return await bizClient.groupSending.createHairGroup(params)
}

export const sendHairMessage = async (params: SendHairMessageParams) =>
  await bizClient.groupSending.sendHairMessage(params)

export const getGroupHairMessageList = async (params: PaginationType) =>
  bizClient.groupSending.getGroupHairMessageList(params)

export const deleteHairMessage = async (taskId: string) => bizClient.groupSending.deleteHairMessage(taskId)

export const getGroupHairUserList = async (params: PaginationType & { taskId: string; labelId: string }) =>
  bizClient.groupSending.getGroupHairUserList(params)

export const getGroupHairErrorUserList = async (params: PaginationType & { taskId: string; labelId: string }) =>
  bizClient.groupSending.getGroupHairErrorUserList(params)
