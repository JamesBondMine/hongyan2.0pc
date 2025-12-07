import { styled } from "@mui/system"
import { forwardRef, useImperativeHandle, useState } from "react"

import { SvgIcon } from "~/icons"

// toast 蒙层样式
const ToastMaskStyled = styled("div")({
  position: "fixed",
  top: 0,
  left: 0,
  right: 0,
  bottom: 0,
  zIndex: 998,
  // backgroundColor: "rgba(0, 0, 0, 0.25)",
  backgroundColor: "transparent",
})

// toast 样式
const ToastStyled = styled("div")({
  position: "fixed",
  top: "50%",
  left: "50%",
  transform: "translate(-50%, -50%)",
  zIndex: 999,
  width: "max-content",
  maxWidth: "80%",
  maxHeight: "80%",
  overflow: "hidden",
  backgroundColor: "#000000A3",
  color: "#fff",
  fontSize: "14px",
  borderRadius: "6px",
  padding: "10px",
  lineHeight: "20px",
  display: "inline-flex",
  alignItems: "center",

  ".zeroim-toast__message": {
    display: "inline-flex",
  },

  ".zeroim-toast__message-success": {
    marginLeft: "10px",
  },
})

export type ToastPropsType = {
  message: string
  mask?: boolean
  type?: "success" | "info"
}

export type ToastRefType = {
  setOptions: (opt: ToastPropsType) => void
}

export const Toast = forwardRef<ToastRefType, ToastPropsType>((props, ref) => {
  const [options, setOptions] = useState<ToastPropsType>(props)
  const isSuccess = options.type === "success"

  useImperativeHandle(ref, () => ({
    setOptions: (opt: ToastPropsType) => {
      setOptions(opt)
    },
  }))

  return (
    <>
      {options.mask && <ToastMaskStyled />}
      <ToastStyled>
        {isSuccess && <style>{`body{overflow: hidden}`}</style>}
        {isSuccess && <SvgIcon type="icon-loading" size={18} spin />}
        {options.message && (
          <span className={`zeroim-toast__message ${isSuccess ? "zeroim-toast__message-success" : ""}`}>
            {options.message}
          </span>
        )}
      </ToastStyled>
    </>
  )
})

export default Toast
