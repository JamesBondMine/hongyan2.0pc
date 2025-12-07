import { Client } from "~/services/java/base"
import { CustomUrlService } from "~/services/java/biz-sdk/CustomUrlService"
import { GroupSendingService } from "~/services/java/biz-sdk/GroupSendingService"
import { SensitiveService } from "~/services/java/biz-sdk/SensitiveService"
import { SystemService } from "~/services/java/biz-sdk/SystemService"
import { ZeGoService } from "~/services/java/biz-sdk/ZeGoService"
import { interceptorsRequest, interceptorsResponse } from "~/utils"

import { CollectService } from "./CollectService"
import { DialogService } from "./DialogServie"
import { FavoriteEmojiService } from "./EmojiFavoriteService"
import { SearchEmojiService } from "./EmojiSearchService"
import { EmojiService } from "./EmojiService"
import { FileService } from "./FileService"
import { FriendService } from "./FriendService"
import { GroupMemberService } from "./GroupMemberService"
import { GroupService } from "./GroupService"
import { MessageService } from "./MessageService"
import { PublicKeyService } from "./PublicKeyService"
import { RawTranslateService } from "./RawTranslateService"
import { SearchService } from "./SearchService"
import { TranslateService } from "./TranslateService"
import { UserService } from "./UserServices"

/**
 * 好友服务客户端
 *
 * @link http://114.116.9.52:8301/doc.html
 */
export class BizClient {
  public readonly rawTranslate: RawTranslateService

  /**
   * 翻译服务
   */
  public readonly translate: TranslateService
  /**
   * 表情包服务
   */
  public readonly stickersSet: EmojiService
  /**
   * 表情包搜索服务
   */
  public readonly stickers: SearchEmojiService
  /**
   * 表情包收藏服务
   */
  public readonly stickersCollect: FavoriteEmojiService
  /**
   * 文件服务
   */
  public readonly file: FileService

  /**
   * 好友服务
   */
  public readonly friend: FriendService

  /**
   * 群组服务
   */
  public readonly group: GroupService

  /**
   * 群组成员服务
   */
  public readonly groupMember: GroupMemberService

  /**
   * 消息服务
   */
  public readonly message: MessageService

  /**
   * 搜索服务
   */
  public readonly search: SearchService

  /**
   * 用户服务
   */
  public readonly user: UserService

  /**
   * 收藏服务
   */
  public readonly collect: CollectService

  /**
   * 对话服务
   */
  public readonly dialog: DialogService

  /* 公钥
   */
  public readonly publicKey: PublicKeyService
  public readonly system: SystemService
  public readonly groupSending: GroupSendingService
  /**
   * 即构服务
   */
  public readonly zeGo: ZeGoService
  /**
   * 脱敏服务
   */
  public readonly sensitive: SensitiveService
  /**
   * 自定义链接
   */
  public readonly customUrl: CustomUrlService
  /**
   * 请求客户端
   */
  private readonly _client: Client

  /**
   * 构建业务服务客户端
   *
   * @param baseURL 地址前缀
   */
  constructor(baseURL: string) {
    this._client = new Client(baseURL, interceptorsResponse, interceptorsRequest)
    this.file = new FileService(this._client)
    this.friend = new FriendService(this._client)
    this.group = new GroupService(this._client)
    this.groupMember = new GroupMemberService(this._client)
    this.message = new MessageService(this._client)
    this.search = new SearchService(this._client)
    this.user = new UserService(this._client)
    this.dialog = new DialogService(this._client)
    this.publicKey = new PublicKeyService(this._client)
    this.system = new SystemService(this._client)
    this.groupSending = new GroupSendingService(this._client)
    this.zeGo = new ZeGoService(this._client)
    this.collect = new CollectService(this._client)
    this.sensitive = new SensitiveService(this._client)
    this.customUrl = new CustomUrlService(this._client)
    this.translate = new TranslateService(this._client)
    this.rawTranslate = new RawTranslateService(this._client)
    this.stickersSet = new EmojiService(this._client)
    this.stickers = new SearchEmojiService(this._client)
    this.stickersCollect = new FavoriteEmojiService(this._client)
  }
}
