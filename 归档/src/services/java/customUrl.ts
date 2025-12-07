import {
  AddCustomLinkParams,
  GetCustomLinkParams,
  RemoveCustomLinkParams,
  UpdateCustomLinkParams,
} from "~/services/java/biz-sdk/CustomUrlService"
import { bizClient } from "~/services/java/clients"

/**
 * 添加自定义链接
 *
 * @param params
 */
export const addCustomUrl = async (params: AddCustomLinkParams) => bizClient.customUrl.addCustomLink(params)

/**
 * 获取自定义链接
 *
 * @param params
 */
export const getCustomUrlList = async (params: GetCustomLinkParams) => {
  const res = await bizClient.customUrl.getCustomLinkList(params)

  return res || []
}

/**
 * 移除自定义链接
 *
 * @param params
 */
export const removeCustomUrl = async (params: RemoveCustomLinkParams) => bizClient.customUrl.removeCustomLink(params)

/**
 * 更新自定义链接
 *
 * @param params
 */
export const updateCustomUrlList = async (params: UpdateCustomLinkParams) =>
  bizClient.customUrl.updateCustomLink(params)
