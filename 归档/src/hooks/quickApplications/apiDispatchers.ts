import { useCallback } from "react"

import { CreateParams } from "~/services/java/user-sdk/QuickApplicationsService"
import { useAppDispatch } from "~/store"
import { addQuickApplication, fetchQuickApplications } from "~/thunks"

export const useFetchQuickApplications = () => {
  const dispatch = useAppDispatch()

  return useCallback(
    (pageNumber = 1, pageSize = 99999) =>
      dispatch(
        fetchQuickApplications({
          pageNumber,
          pageSize,
        }),
      ),
    [dispatch],
  )
}

export const useDeletedQuickApplications = () => {
  const dispatch = useAppDispatch()

  return useCallback(
    ({ avatar, url, name, password, isOpenPassword }: CreateParams) =>
      dispatch(addQuickApplication({ avatar, url, name, password, isOpenPassword })),
    [dispatch],
  )
}
