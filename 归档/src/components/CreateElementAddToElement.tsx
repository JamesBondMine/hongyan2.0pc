import { useKeyPress } from "ahooks"
import { useEffect, useLayoutEffect, useMemo } from "react"
import ReactDOM from "react-dom"
import { useTranslation } from "react-i18next"

import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

import { Button, ButtonColor } from "./Button"
import { Modal } from "./Modal"

let createElementAddToElementCount = 0
export type CreateElementAddToElementProps = {
  // id选择器 或者 class选择器
  toSelector?: string
} & React.ComponentProps<typeof Grid>

export const CreateElementAddToElement: React.FC<CreateElementAddToElementProps> = ({
  toSelector,
  className,
  children,
  ...props
}) => {
  const containerElement = useMemo(() => {
    let element = null

    if (toSelector) {
      element = document.querySelector(toSelector)

      if (!element) {
        console.log("CreateElementAddToElement 使用的选择器 toSelector 不存在", toSelector)
      }
    }

    if (!element) {
      element = document.querySelector("body")
    }

    return element
  }, [toSelector])

  const createElementAddToElementId = useMemo(() => {
    createElementAddToElementCount++

    return `createelementaddtoelementid_${createElementAddToElementCount}`
  }, [])

  if (!containerElement) {
    return null
  }

  return ReactDOM.createPortal(
    <Grid id={createElementAddToElementId} key={createElementAddToElementId} className={className} {...props}>
      {children}
    </Grid>,
    containerElement,
  )
}
