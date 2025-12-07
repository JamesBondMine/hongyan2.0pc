import { TranslationKey } from "~/i18n"

import imConfig from "../../imconfig.json"

export type THelpTextData = {
  text: TranslationKey
  descriptions: TranslationKey
}

/**
 * 帮助文本数据。
 *
 * @typedef {THelpTextData} helpTextDataItem
 * @property {string} text - 标题。
 * @property {string} descriptions - 描述。
 */
export const helpTextData: THelpTextData[] = [
  {
    text: "为什么需要进行网络设置？",
    descriptions:
      "可以通过客户端随时随地享受数据服务的存储和管理。服务器归属于私有化部署的经营主体，只有经过经营主体许可的人员才能使用，安全性更高、私密性更强，提供非常好的信息安全服务。",
  },
  {
    text: "一、加入服务器",
    descriptions:
      "登录账户时需要加入服务器，以便您能精准找到所属企业或服务主体，支持企业号、域名、IP地址加入服务器。企业号、域名、IP需要您与平台客服人员进行联系或者由公司内部人员告知。服务器登录后，需填写账号密码完成登录，第二次登录不需要再次进行企业号设置。",
  },
  {
    text: "二、输入规范",
    descriptions:
      "企业号方式: 100000 \n域名方式: xxx.com (系统自动匹配 http 或 https://) \nIP方式: 10.10.10.10 (特殊端口需要输入示例: 10.10.10.10:80)",
  },
]

export enum OssStorage {
  SYSTEM_CONFIG = "SYSTEM_CONFIG",
  OSS_CONFIG = "OSS_CONFIG",
  CORPORATE_NUMBER = "CORPORATE_NUMBER",
  HTTP_NETWORK = "HTTP_NETWORK",
  STS_CONFIG = "STS_CONFIG",
  SHOULD_PATH = "SHOULD_PATH",
}

// 内置企业号
export const INNER_COMPANY_ACCOUNT = imConfig.innerCompanyAccount
