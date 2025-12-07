import { isNumber, isString } from "lodash"
import { createElement } from "react"
import { createRoot, Root } from "react-dom/client"

import { Toast, ToastRefType } from "./Toast"

type ToastOptionType = {
  message: string
  type?: "info" | "success"
  callback?: () => void
  time?: number
  mask?: boolean
}

let timer: number
let parentElement: HTMLElement | null = null
let toastInstance: Root | null = null
let toastRef: ToastRefType | null = null

const setOptions = (options: Pick<ToastOptionType, "message" | "mask" | "type">) => {
  timer && window.clearTimeout(timer)
  toastRef && toastRef.setOptions(options)
}

export const destroyToast = () => {
  toastInstance?.unmount()
  timer && window.clearTimeout(timer)
  parentElement && document.body.removeChild(parentElement)

  parentElement = null
  toastInstance = null
  toastRef = null
}

export const showToast = (options: ToastOptionType | string, t?: number) => {
  if (isString(options)) {
    options = { message: options }
  }

  const { callback, time, type, message, mask } = {
    time: 2000,
    ...options,
    ...(isString(options) ? { message: options } : {}),
    ...(isNumber(t) ? { time: t } : {}),
  }

  if (toastInstance) {
    setOptions({ message, mask, type })
  } else {
    // create react node
    parentElement = document.createElement("div")
    toastInstance = createRoot(parentElement)
    toastInstance.render(
      createElement(Toast, {
        message,
        mask,
        type,
        ref: (elm) => (toastRef = elm),
      }),
    )
    document.body.appendChild(parentElement)
  }

  if (type !== "success") {
    timer = window.setTimeout(() => {
      destroyToast()
      callback?.()
    }, time)
  }
}

export const showLoadingToast = (options?: Pick<ToastOptionType, "message" | "mask"> | string) => {
  if (isString(options)) {
    options = { message: options }
  } else {
    options = options || { message: "" }
  }

  showToast({
    mask: true,
    ...options,
    type: "success",
  })

  return {
    setMessage: (message: string) =>
      setOptions({
        message,
        mask: true,
        type: "success",
      }),
    close: destroyToast,
  }
}
