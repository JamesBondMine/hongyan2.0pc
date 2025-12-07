/**
 * 默认存储桶名称前缀
 * @type {string}
 */
export const DEFAULT_BUCKET_NAME_PREFIX = "zim"

/**
 * 文件类型映射
 * @type {Record<FileExtension, FileType>}
 */
export const FILE_TYPE = {
  PDF: "pdf",
  DOC: "doc",
  DOCX: "docx",
  TXT: "txt",
  XLS: "xls",
  XLSX: "xlsx",
  ZIP: "zip",
  OTHER: "other",
}

/**
 * 队列 ID 到服务器 ID 的映射
 * @type {string}
 */
export const MAP_OF_QUEUE_ID_TO_SEVER_ID = "MAP_OF_QUEUE_ID_TO_SEVER_ID"

/**
 * 1 GB 的字节数
 * @type {number}
 */
export const ONE_GB = 1024 * 1024 * 1024

/**
 * 文件切片的最大大小
 * @type {number}
 */
export const MAX_FILE_SLICE_SIZE = 5 * 1024 * 1024

/**
 * 媒体类型枚举
 * @enum {string}
 */
export enum MEDIA_TYPE {
  IMAGE = "image",
  VIDEO = "video",
}

/**
 * 上传时的方形缩略图宽度
 * @type {number}
 */
export const UPLOAD_SQUARE_WIDTH = 68
