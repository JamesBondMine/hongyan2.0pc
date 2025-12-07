import axios, { AxiosInstance, AxiosRequestConfig, AxiosResponse, InternalAxiosRequestConfig } from "axios"
import { t } from "i18next"
import { cloneDeep } from "lodash"
import qs from "qs"

import { showToast } from "~/components/UncappedToast"
import { HTTP_TIME_OUT } from "~/constant"
import { login } from "~/services"
import type { AddHeaders } from "~/services/api"
import type { OnProgressFunction } from "~/services/api/callback"
import { session } from "~/session"
import { popupModule, setForbiddenUserModal } from "~/StateManager"
import { getFullAppVersion } from "~/utils/common"
import { resizeElectronMinWindow } from "~/utils/login"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import {
  decryptInterceptorsResponse,
  getBestOptimalNode,
  getDomain,
  isAccessInterface,
  isHttpLink,
  replaceDomain,
  signatureInterceptorsRequest,
} from "~/utils/service"

import { GenericError } from "./errors"
import type { Response } from "./types"

interface InterceptorsResponseFun {
  (response: any): any
}

interface InterceptorsRequestFun {
  (response: any): any
}

export type ResponseClientTime<T> = {
  clientTime: string
  data: T
}

/**
 * 请求客户端
 */
export class Client {
  post(
    arg0: string,
    arg1: { userUid: import("@reduxjs/toolkit").EntityId; stickersSetId: import("@reduxjs/toolkit").EntityId },
  ):
    | import("../biz-sdk/EmojiService").EmojiListResponse
    | PromiseLike<import("../biz-sdk/EmojiService").EmojiListResponse> {
    throw new Error("Method not implemented.")
  }

  /**
   * axios 实例
   */
  private readonly _axios: AxiosInstance

  private isRefreshingToken = false
  private requestQueue: (() => Promise<void>)[] = []

  /**
   * 构建请求客户端
   *
   * @param baseURL 地址前缀
   */
  constructor(
    baseURL: string,
    interceptorsResponse: InterceptorsResponseFun,
    interceptorsRequest: InterceptorsRequestFun,
  ) {
    this._axios = axios.create({ baseURL, timeout: HTTP_TIME_OUT })
    // 根据请求地址添加验证签名
    this._axios.interceptors.request.use(signatureInterceptorsRequest)
    this._axios.interceptors.request.use((config: AxiosRequestConfig, ...rest) => {
      // @ts-ignore 计算接口耗时
      config.requestTime = new Date().getTime()

      return interceptorsRequest(config)
    })

    // 根据请求地址进行数据解密
    this._axios.interceptors.response.use(decryptInterceptorsResponse)
    this._axios.interceptors.response.use(
      (response: AxiosResponse) => {
        // @ts-ignore
        const requestTime = response.config?.requestTime as number
        const requestUseTime = new Date().getTime() - requestTime

        if (requestTime && requestUseTime > 2000) {
          const { baseURL, url, method, data, headers } = response.config || {}
          const { token, Accept, ...rest } = headers || {}
          const { code, traceId } = response.data || {}

          delayLogReport(
            "接口响应耗时超过2秒",
            {
              request: { url, headers: rest, baseURL, method, data },
              response: { code, traceId },
              requestUseTime,
              pathname: window.location.href,
            },
            LOG_TYPE.CUSTOM,
          )
        }

        // @ts-ignore 计入接口耗时
        response.requestUseTime = requestUseTime

        return interceptorsResponse(response)
      },
      (error: any) => {
        const requestTime = error.config?.requestTime as number
        const requestUseTime = new Date().getTime() - requestTime
        error.requestUseTime = requestUseTime

        // console.log(error)
        // 非状态码为200，写入日志
        delayLogReport("网络异常", { error: error?.response || error }, LOG_TYPE.SHORT_CONNECT)

        // 非接口不通问题直接抛出
        if (!isAccessInterface(error.code)) throw error

        // 获取当前 baseURL
        const currentDomain = getDomain(error.config.baseURL)
        // 如果为非当前域名请求，获取其域名
        const urlDomain = isHttpLink(error.config.url) ? getDomain(error.config.url) : currentDomain

        // 非当前域名请求，以及 ping 请求直接抛出
        if (error.config.url.includes("zlcpig") || currentDomain !== urlDomain) throw error

        // 获取最优节点
        const { isInitOptimal, bestDomain } = getBestOptimalNode(currentDomain)

        // 还未进行择优处理，直接抛出错误
        if (!isInitOptimal) throw error

        // 择优所有节点异常，抛出异常
        if (!bestDomain) {
          showToast(t("网络连接异常,请联系管理员"))
          error.code = "allNodeDisabled"
          error.message = ""

          throw error
        }

        // 切换最优节点，重新发起请求
        return this.changeDomainRequest(error.config, bestDomain)
      },
    )
  }

  // 触发切换域名
  changeDomainRequest(config: InternalAxiosRequestConfig, newDomain: string) {
    const newConfig = cloneDeep(config)
    // 更新请求配置
    newConfig.baseURL = replaceDomain(config.baseURL || "", newDomain)

    return this._axios.request(newConfig)
  }

  /**
   * 通用请求头
   */
  get commonHeaders() {
    return {
      deviceType: session.deviceType,
      deviceUuid: session.deviceUuid,
      token: session.token,
      orgName: session.orgName,
      ztid: session.lineId,
      platform: session.platform,
      version: getFullAppVersion(),
      conid: session.corporateNum,
    }
  }

  flushReqQueue = async () => {
    if (this.requestQueue.length === 0) {
      return
    }

    try {
      await Promise.all(this.requestQueue.map((callbackFn) => callbackFn()))
    } finally {
      this.requestQueue = []
      this.isRefreshingToken = false
    }
  }

  /**
   * 处理返回异常
   */
  async _handleResponseError<T>(
    response: Response<T> & { rawMessage?: string },
    config: InternalAxiosRequestConfig,
  ): Promise<Response<T> | void> {
    if (response.code === 40035 || response.code === 10002 || response.code === 10005 || response.code === 40038) {
      const tempResult: Promise<Response<T> | void> = new Promise((resolve) => {
        // 缓存网络请求，等token刷新后直接执行
        this.requestQueue.push(async () => {
          config.headers.set("authorization", session.token)
          const refreshedResponse = await this._axios.request<Response<T>>(config)
          resolve(refreshedResponse.data)
        })
      })

      try {
        if (!this.isRefreshingToken) {
          this.isRefreshingToken = true
          const refreshedToken = await login.refreshToken()
          session.refresh(refreshedToken)
          await this.flushReqQueue()
        }
      } catch (error) {
        this.requestQueue = []
        session.signOut()
      }

      return tempResult
    } else if (response.code === 40015) {
      // 账号封禁
      popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 2, message: response?.rawMessage || "" }))
      response.message = ""
      throw new GenericError(response)
    } else if (response.code === 40029) {
      // 设备封禁
      popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 11, message: response?.rawMessage || "" }))
      response.message = ""
      throw new GenericError(response)
    } else if (response.code === 40030) {
      // IP封禁
      popupModule.dispatch(setForbiddenUserModal({ userId: "", type: 10, message: response?.rawMessage || "" }))
      response.message = ""
      throw new GenericError(response)
    } else if (response.code === 90019) {
      // 未查询到软件记录
      // response.message = ""
      throw new GenericError(response)
    } else if (response.code === 40061 || response.code === 90018) {
      // token已被销毁 || IP 白名单发生变化
      session.signOut()
      resizeElectronMinWindow()
      window.globalNavigate?.("/login")
      throw new GenericError(response)
    } else if (response.code !== 10000) {
      throw new GenericError(response)
    }
  }

  /**
   * POST JSON 请求
   *
   * @param path 路径
   * @param payload 载荷记录
   * @param onProgress
   * @param addHeaders
   * @returns 响应数据
   */
  async postJSON<T>(
    path: string,
    payload?: Record<string, unknown> | Uint8Array,
    onProgress?: OnProgressFunction,
    addHeaders?: AddHeaders,
  ): Promise<T> {
    try {
      let isReturnClientTime = false

      if (Object.prototype.toString.call(payload) === "[object Object]") {
        isReturnClientTime = (payload as Record<string, any>)["IS_RETURN_CLIENT_TIME"] || false
        delete (payload as Record<string, any>)["IS_RETURN_CLIENT_TIME"]
      }

      const res = await this._axios.post<Response<T>>(path, payload, {
        headers: { ...this.commonHeaders, ...addHeaders },
        onUploadProgress: ({ progress }) => !!onProgress && onProgress(progress || 0),
      })
      const { data: response, config } = res

      const newResponse = await this._handleResponseError(response, config)

      if (newResponse) {
        return newResponse.data
      }

      // 获取返回服务器时间
      const dateHeader = res.headers["date"]

      // 服务器时间 当前本地时间 差值
      localStorage.setItem("DifferenceTime", String(new Date(dateHeader).getTime() - new Date().getTime()))

      if (isReturnClientTime) {
        return { data: response.data, clientTime: String(new Date(dateHeader).getTime()) } as T
      }

      return response.data
    } catch (error: any) {
      if (error.code !== "allNodeDisabled" && axios.isAxiosError(error)) {
        throw new GenericError({ code: 999, message: "UNKNOWN" })
      }

      throw error
    }
  }

  /**
   * POST 表单请求
   *
   * @param path 路径
   * @param form 表单记录
   * @param onProgress 进度更新回调
   * @param addHeaders 返回缩略图所需要的参数
   * @returns 响应数据
   */
  async postForm<T>(
    path: string,
    form?: Record<string, string | File>,
    onProgress?: OnProgressFunction,
    addHeaders?: AddHeaders,
  ): Promise<T> {
    try {
      const formData = new FormData()
      form && Object.entries(form).forEach(([field, value]) => void formData.append(field, value))

      const { data: response, config } = await this._axios.post<Response<T>>(path, formData, {
        headers: { ...this.commonHeaders, ...addHeaders },
        onUploadProgress: ({ progress }) => !!onProgress && onProgress(progress || 0),
      })

      const newResponse = await this._handleResponseError(response, config)

      if (newResponse) {
        return newResponse.data
      }

      return response.data
    } catch (error: any) {
      if (error.code !== "allNodeDisabled" && axios.isAxiosError(error)) {
        throw new GenericError({ code: 999, message: "UNKNOWN" })
      }

      throw error
    }
  }

  /**
   * GET 请求
   *
   * @param path 路径
   * @param query 查询记录
   * @returns 响应数据
   */
  async get<T>(path: string, query?: Record<string, unknown>): Promise<T> {
    try {
      const { data: response, config } = await this._axios.get<Response<T>>(path, {
        headers: this.commonHeaders,
        params: query,
      })

      // @ts-ignore   TODO: 需要后端返回就是一个字符串，需返回正确格式
      if (typeof response === "string") {
        return response
      }

      const newResponse = await this._handleResponseError(response, config)

      if (newResponse) {
        return newResponse.data
      }

      return response.data
    } catch (error: any) {
      if (error.code !== "allNodeDisabled" && axios.isAxiosError(error)) {
        throw new GenericError({ code: 999, message: "UNKNOWN" })
      }

      throw error
    }
  }

  /**
   * GET 请求
   *
   * @param path 路径
   * @param query 查询记录
   * @returns 响应数据
   */
  // async ossGet<T>(path: string, query?: Record<string, unknown>): Promise<T> {
  //   const queryString = qs.stringify(query)

  //   const { data: response } = await this._axios.get(`${path}?${queryString}`, {
  //     headers: this.commonHeaders,
  //   })

  //   return response
  // }

  async ossGetResult<T>(path: string, query?: Record<string, unknown>): Promise<T> {
    const queryString = qs.stringify(query)

    const { ztid, ...res } = this.commonHeaders

    return await this._axios.get(`${path}?${queryString}`, {
      headers: {
        ...res,
        "Cache-Control": "no-cache",
        Pragma: "no-cache",
      },
    })
  }

  /**
   * GET 请求
   */
  getResult<T>(path: string, query?: Record<string, unknown>, signal?: AbortSignal): Promise<T> {
    return this._axios.get(path, {
      headers: this.commonHeaders,
      params: query,
      signal,
    })
  }

  /**
   * POST JSON 请求
   *
   * @param path 路径
   * @param payload 载荷记录
   * @param onProgress
   * @param addHeaders
   * @returns 响应数据
   */
  async racePostJSON(
    path: string,
    payload?: Record<string, unknown>,
    onProgress?: OnProgressFunction,
    addHeaders?: AddHeaders,
  ) {
    const response = await this._axios.post(path, payload, {
      headers: { ...this.commonHeaders, ...addHeaders },
      onUploadProgress: ({ progress }) => !!onProgress && onProgress(progress || 0),
    })

    return response
  }
}
