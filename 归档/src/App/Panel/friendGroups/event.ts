import { useEffect } from "react"

export const UserCardDeleteEvent = "UserCardDeleteEvent"
export const UserCardChangeEvent = "UserCardChangeEvent"
export const UserCardOnOfflineEvent = "UserCardOnOfflineEvent"

export const useCustomEventListener = (eventName: string, callback: (e: any) => void) => {
  useEffect(() => {
    window.addEventListener(eventName, callback)

    return () => {
      window.removeEventListener(eventName, callback)
    }
  })
}

export const dispatchCustomEvent = (eventName: string, detail?: any) => {
  window.dispatchEvent(
    new CustomEvent(eventName, {
      detail,
    }),
  )
}

export const emitUserCardDeleteEventListener = (detail: Record<string, any>) => {
  dispatchCustomEvent("UserCardDeleteEvent", detail)
}

export const emitUserCardChangeEventListener = (detail?: Record<string, any>) => {
  dispatchCustomEvent("UserCardChangeEvent", detail)
}

export const emitUserCardOnOfflineEventListener = () => {
  dispatchCustomEvent("UserCardOnOfflineEvent")
}
