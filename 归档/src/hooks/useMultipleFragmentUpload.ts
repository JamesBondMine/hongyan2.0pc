import { cloneDeep } from "lodash"

import { FILE_TYPE } from "~/constant"
import { FileMessageType } from "~/entities"
import { MultipleUploadTypes } from "~/services/java/oss-sdk/type"

import { useSendFileWithMultipleFragment, useUploadingCallback } from "./useSendFileMessage"

/** 分片上传
 *
 * @description 将分片上传包装成 Promise 形式的 hook
 * @author libin
 * @date 2024年4月2日 16:35:40
 */
export const useMultipleFragmentUpload = () => {
  // @ 分片上传
  const { sendFileWithMultipleFragment } = useSendFileWithMultipleFragment()
  // @ 更新发送进度
  const uploadingCallback = useUploadingCallback()
  /**
   * 分片上传映射
   *
   * @description 将分片上传转化为 Promise function.
   */
  const multipleFragmentUpload = (
    params: Pick<MultipleUploadTypes, "file" | "message">,
  ): Promise<{ message: FileMessageType | undefined; path: string } | undefined> => {
    return new Promise((resolve) => {
      const { file, message } = params
      const fileType: string = file.name.split(".").pop() || FILE_TYPE.OTHER
      // > 执行分片上传操作
      sendFileWithMultipleFragment({
        message,
        file,
        fileType,
        uploadingCallback,
        errorCallback() {
          resolve(undefined)
        },
        uploadCompleteCallback(message: FileMessageType | undefined) {
          // ! 相比于抽象前版本, 此处判断仅上传后文件路径存在, 才算上传成功.
          if (message?.body?.path) {
            const path: string = message.body.path
            const paramsSuffixIndex: number = path ? path.indexOf("?") : -1
            const standardPath: string = path && paramsSuffixIndex !== -1 ? path.slice(0, paramsSuffixIndex) : path

            // ! 深拷贝, 将缓存消息体替换成新的, 以进行二次操作
            message = cloneDeep(message)
            message.body.path = standardPath

            resolve({ message, path: standardPath })
          } else {
            resolve(undefined)
          }
        },
      })
    })
  }

  return {
    multipleFragmentUpload,
  }
}
