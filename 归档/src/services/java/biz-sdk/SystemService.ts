import { AxiosResponse } from "axios"

import { ALIYUN_DNS_API_URL } from "~/constant"
import { BaseService, Client } from "~/services/java/base"
import { session } from "~/session"
import { EntityId } from "~/utils/entity"

// 扫码的行为枚举，
export enum SCAN_TYPE {
  ADD_FRIEND = 1, //扫码加好友
  JOIN_GROUP = 2, // 扫码入群
  PC_LOGIN = 3, // 扫码登录
}

export interface RobotList {
  id: number
  userUid: number
  robotName: string
  robotDesc: string
  headPhoto: string
  robotType: string
  webhook: string
  signatureKey: string
  ipWhitelist: string
  groupId: number
  enable: number
  deleteEditCondition: number
  createUserId: number
  updateUserId: number
  createTime: string
  updateTime: string
  hookUuid: string
}

// 用户角色
export interface RoleConfigItem {
  roleId: number
  roleName: string
  enName: string
  showRoleName: boolean
}

// DNS上报信息参数
export type DnsReportDataType = {
  clientType: number // 所属客户端类型，0 表示安卓，1 表示 ios，2 表示桌面端
  createTime?: string // 记录的创建时间
  decodedContent: string // 解码后的内容
  isResolvedSuccess: number // 是否解析成功，用整数表示（0 表示失败，1 表示成功）
  publicIp: string // 公网 IP
  requestedDomain: string // 请求的域名
  resolutionDuration: number // 解析耗时
  resolutionFailureReason: string // 解析失败原因
  returnRecord: string // 返回的解析记录
}

/**
 * 系统服务
 */
export class SystemService extends BaseService {
  constructor(client: Client) {
    super(client, "")
  }

  /**
   * 生成二维码
   * @param content
   * @param type
   */
  async generateScanContent(content: string, type: SCAN_TYPE): Promise<{ content: string; expireTime: number }> {
    return this._client.postJSON(`/scan/createScanContent/v2`, {
      content,
      type,
      userUid: session.userId,
    })
  }

  async getRobotNum(groupId: EntityId): Promise<number> {
    return this._client.get(`/robots/count`, { groupId })
  }

  async getRobotList(groupId: EntityId): Promise<RobotList[]> {
    return this._client.get<RobotList[]>(`/robots/list`, { groupId })
  }

  // 为兼容老版本登录 getSystemConfig 不加验签 不加密
  async getSystemConfig(url: string) {
    return this._client.racePostJSON(`${url}/biz/system/getSystemConfig`, { projectId: "" })
  }

  // 为兼容老版本登录 getSystemConfig 不加验签 不加密
  async getHttpSystemConfig(url: string) {
    return this._client.postJSON(`${url}/biz/system/getSystemConfig`, { projectId: "" })
  }

  // 新版本 V2 版本 验签 加密
  async getSystemConfigV2(url: string) {
    return this._client.racePostJSON(`${url}/biz/system/v2/getSystemConfig`, { projectId: "" })
  }

  // 新版本 V2 版本 验签 加密
  async getHttpSystemConfigV2(url: string) {
    return this._client.postJSON(`${url}/biz/system/v2/getSystemConfig`, { projectId: "" })
  }

  // 获取更新版本 为兼容老版本 不验签 不加密
  async getLatestVersion(param: Record<string, unknown> | Uint8Array | undefined) {
    return this._client.postJSON(`/system/getLatestVersion`, { ...param })
  }

  // 获取更新版本 V2 版本 验签 加密
  async getLatestVersionV2(param: Record<string, unknown> | Uint8Array | undefined) {
    return this._client.postJSON(`/system/v2/getLatestVersion`, { ...param })
  }

  // 获取角色配置
  async getRoleConfig(): Promise<RoleConfigItem[]> {
    return this._client.get<RoleConfigItem[]>("/system/getRoleConfig")
  }

  // DNS上报信息
  dnsReportInfo(url: string, data: DnsReportDataType) {
    return this._client.postJSON(`${url}/biz/dns/report`, data)
  }

  // 获取公网 ip
  fetchPublicNetwork(url: string, signal?: AbortSignal) {
    return this._client.getResult<any>(url, undefined, signal)
  }

  // 请求 阿里 DNS
  async aliyunResolveDns(query?: Record<string, unknown>): Promise<AxiosResponse<string[]> | undefined> {
    try {
      return await this._client.getResult(ALIYUN_DNS_API_URL, query)
    } catch (error) {
      return
    }
  }

  // 企业号合并，节点可用 ping 请求
  pingNodeIsUsable(url: string) {
    return this._client.getResult<any>(`${url}/zlcpig`)
  }
}
