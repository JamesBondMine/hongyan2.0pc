import { MessageTranslateConfig } from "~/StateManager"
import { EntityId } from "~/utils"

import { BaseService, Client } from "../base"

export type UploadTranslateConfig = {
  channel: string
  channelName: string
  level: number
  targetLang: string
  targetLangName: string
  translateSwitch: number
  userUid: EntityId
  dialogId?: EntityId
  id?: EntityId
}

export class RawTranslateService extends BaseService {
  constructor(client: Client) {
    super(client, "userTranslate")
  }

  async getUserTranslate(id: string) {
    return this._client.postJSON<MessageTranslateConfig[]>(`${this._pathPrefix}/all`, { userUid: id })
  }

  async uploadTranslateConfig(params: MessageTranslateConfig) {
    return this._client.postJSON(`${this._pathPrefix}/uploadConfig`, params)
  }
}
