import OSS from "ali-oss"

import { FileMessageType } from "~/entities"

export enum OSS_CONFIG_TYPE {
  MINIO = "0",
  ALIYUN = "1",
  AWS = "2",
  TENCENT = "3",
  HUAWEI = "4",
  CDNETWORKS = "5",
}

export type getSTSTokenResponse = {
  credentials: credentialsItem
}

export type credentialsItem = {
  accessKeyId: string
  securityToken: string
  accessKeySecret: string
  expiration: string
}

export type ThirdPartyOssConfig = {
  type: OSS_CONFIG_TYPE
  client: OSS | any
}

export type MultipleUploadTypes = {
  message?: FileMessageType
  file: File
  fileType: string
  fileName?: string
  uploadingCallback: (progress: number, message?: FileMessageType) => void
  errorCallback: () => void
  uploadCompleteCallback: (message?: FileMessageType) => void
}
