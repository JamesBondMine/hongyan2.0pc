import { EntityId } from "@reduxjs/toolkit"
import { useCallback } from "react"

import { RawQuickApplication } from "~/entities"
import { quickApplicationDetail } from "~/services/java/users"
import { session } from "~/session"
import { useAppSelector } from "~/store"
import { isShowErrorMessage } from "~/utils/service"

import { useFlashToast } from "../toasts"

export const useQuickApplications = () =>
  useAppSelector((state) => {
    const entities = state.quickApplications.entities

    const addButton = {
      id: session.userId,
      avatar: "",
      name: "",
      url: "",
      password: "",
      isOpenPassword: false,
      operatorUid: session.userId,
    }

    const quickApplications = Object.values(entities).filter((item) => item !== undefined) as RawQuickApplication[]

    // quickApplications.push(addButton)

    return quickApplications
  })

export const useGetAccessPasswordConfirmationModal = () =>
  useAppSelector((state) => state.quickApplications.setAccessPasswordConfirmationModal)

export const useQuickApplicationDetail = () => {
  const flashToast = useFlashToast()

  return useCallback(
    async (id: EntityId, password: string) => {
      try {
        const res = await quickApplicationDetail(id, password)

        return res
      } catch (error: any) {
        if (isShowErrorMessage(error)) {
          flashToast(error.message)
        }
      }
    },
    [flashToast],
  )
}

export const useGetEditQuickApplicationConfirmationModal = () =>
  useAppSelector((state) => state.quickApplications.setEditQuickApplicationConfirmationModal)
