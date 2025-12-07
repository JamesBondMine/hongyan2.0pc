import { session } from "~/session"

import { BaseService, Client } from "../base"

interface ChannelItem {
  id: string
  name: string
  qps: number
  lang_table: LangueItem[]
}

interface LangueItem {
  inner: string
  name: string
  popular: boolean
  slug: string
  target: boolean
}

export type ChannelListResponse = Array<ChannelItem>

export type TranslationConfig = {
  translationChannel: string
  translationLanguage: string
}

export type DefaultTranslateConfig = {
  userUid: string
  sendChannel?: string
  sendChannelName?: string
  sendTargetLang?: string
  sendTargetLangName?: string
  receiveChannel?: string
  receiveChannelName?: string
  receiveTargetLang?: string
  receiveTargetLangName?: string
}

/**
 * @description 翻译相关服务
 */
export class TranslateService extends BaseService {
  /**
   * 构建群组服务
   * @param client 请求客户端
   */
  constructor(client: Client) {
    super(client, "translate")
  }

  // 注册账户
  async registerAccountRequest(account: string, password: string) {
    return this._client.postJSON(`${this._pathPrefix}/register`, { account, password })
  }

  //绑定账户 binding
  async bindingAccountRequest(account: string, password: string) {
    return this._client.postJSON(`${this._pathPrefix}/binding`, { account, password })
  }

  // 获取账号信息 account/info
  async getAccountInfoRequest(id: string | number): Promise<string> {
    return this._client.get(`${this._pathPrefix}/account/info`, { userUid: id })
  }

  // 解绑账户信息 /unbinding
  async unbindAccountRequest(id: string | number): Promise<string> {
    return this._client.postJSON(`${this._pathPrefix}/unbinding`, { userUid: id })
  }

  // 文本翻译
  async translateText(content: string, translate: TranslationConfig): Promise<string> {
    const translateChannel = translate.translationChannel
    const translateLanguage = translate.translationLanguage

    if (!translateChannel || !translateLanguage) {
      throw new Error("通道未配置")
    }

    return this._client.postJSON(`${this._pathPrefix}/translate`, {
      content,
      channelCode: translateChannel,
      to: translateLanguage,
      userUid: session.userId,
    })
  }

  // 翻译配置默认值
  async getDefaultTranslateConfig(): Promise<DefaultTranslateConfig> {
    return this._client.postJSON(`/userTranslateDefault`, { userUid: session.userId })
  }

  // 设置翻译配置默认值
  async setDefaultTranslateConfig(config: DefaultTranslateConfig): Promise<void> {
    return this._client.postJSON(`/userTranslateDefault/upload`, config)
  }

  // 获取所有通道和语种
  async getChannelLanguageRequest(userUid: string, currentLang?: string): Promise<ChannelListResponse> {
    return this._client.postJSON(`/translate/channelConfig`, { userUid, currentLang })
  }
}
