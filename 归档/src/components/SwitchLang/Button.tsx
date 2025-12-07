import { selectUnstyledClasses, SelectUnstyledRootSlotProps } from "@mui/base"
import { styled } from "@mui/system"
import React, { CSSProperties } from "react"

import { ReactComponent as ArrowBottom } from "./assets/arrow-bottom.svg"
import { ReactComponent as LabelIcon } from "./assets/vector.svg"
import { blue } from "./Select"

export const Button = React.forwardRef<
  HTMLButtonElement,
  { style?: CSSProperties } & SelectUnstyledRootSlotProps<Record<string, any>, boolean>
>((props, ref) => {
  const { ownerState, style, ...other } = props

  return (
    <button type="button" style={{ display: "inline-flex", alignItems: "center", ...style }} {...other} ref={ref}>
      <span style={{ display: "inline-flex", marginRight: 4 }}>
        <LabelIcon />
      </span>
      {other.children}
      <span style={{ display: "inline-flex", marginLeft: 4 }}>
        <ArrowBottom />
      </span>
    </button>
  )
})

export const StyledButton = styled(Button, { shouldForwardProp: () => true })(
  ({ theme }) => `
  font-family: IBM Plex Sans, sans-serif;
  box-sizing: border-box;
  padding: 0 12px 0 5px;
  text-align: left;
  font-size: 16px;
  cursor: pointer;
  color: #666;
  font-weight: 500;
  position: relative;

  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 120ms;

  &.${selectUnstyledClasses.focusVisible} {
    border-color: ${blue.borderColor};
    outline: 3px solid ${theme.palette.mode === "dark" ? blue.darkOutlineColor : blue.lightOutlineColor};
  }

  & > svg {
    font-size: 1rem;
    position: absolute;
    height: 100%;
    top: 0;
    right: 10px;
  }
  `,
)
