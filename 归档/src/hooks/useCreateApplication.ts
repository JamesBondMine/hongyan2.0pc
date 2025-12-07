import { useCallback } from "react"

import { CreateParams } from "~/services/java/user-sdk/QuickApplicationsService"
import { useAppDispatch } from "~/store"
import { addQuickApplication } from "~/thunks"
import { uploadMediaFile } from "~/utils"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "./toasts"

export const uploadAvatar = async (avatar: File) => {
  // const { AVATAR = "" } = generateFileName()
  const uploadMediaFileResponse = await uploadMediaFile({
    file: avatar,
    uploadType: "AVATAR",
  })

  return uploadMediaFileResponse?.thumbnailUri || ""
}

export const useCreateApplication = () => {
  const flashToast = useFlashToast()
  const dispatch = useAppDispatch()

  return useCallback(
    async ({ avatar, url, name, password, isOpenPassword }: CreateParams<true>) => {
      try {
        const uploadedAvatarUrl = avatar ? await uploadAvatar(avatar) : ""
        const result: any = await dispatch(
          addQuickApplication({ avatar: uploadedAvatarUrl, url, name, password, isOpenPassword }),
        )

        if (result.payload.isCreateSuccess) {
          flashToast("创建成功")

          return true
        }

        flashToast(result.payload.message)

        return false
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }

        return false
      }
    },
    [dispatch, flashToast],
  )
}
