import {
  OptionUnstyled,
  optionUnstyledClasses,
  PopperUnstyled,
  SelectUnstyled,
  selectUnstyledClasses,
  SelectUnstyledProps,
  SelectUnstyledRootSlotProps,
} from "@mui/base"
import { styled } from "@mui/system"
import React from "react"

export const CustomSelect = React.forwardRef(function CustomSelect<
  // eslint-disable-next-line @typescript-eslint/ban-types
  TValue extends {},
  Multiple extends boolean,
>(
  props: {
    buttonNode?: any
  } & SelectUnstyledProps<TValue, Multiple>,
  ref: React.ForwardedRef<HTMLButtonElement>,
) {
  const { buttonNode, ...rest } = props
  const slots = {
    root: props.buttonNode || StyledButton,
    listbox: StyledListbox,
    popper: StyledPopper,
    ...props.slots,
  }

  return <SelectUnstyled {...rest} ref={ref} slots={slots} />
})

// eslint-disable-next-line @typescript-eslint/ban-types
const Button = React.forwardRef<HTMLButtonElement, SelectUnstyledRootSlotProps<Record<string, any>, boolean>>(
  (props, ref) => {
    const { ownerState, ...other } = props

    return (
      <button type="button" {...other} ref={ref}>
        {other.children}
      </button>
    )
  },
)
const StyledButton = styled(Button, { shouldForwardProp: () => true })(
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

const StyledListbox = styled("ul")(
  ({ theme }) => `
  font-family: IBM Plex Sans, sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 0;
  overflow: auto;
  cursor: pointer;
  outline: 0px;
  background: #FFF;
  box-shadow: 0px 0px 2px rgba(87, 100, 146, 0.15), 0px 0px 4px rgba(87, 100, 146, 0.1);
  border-radius: 4px;
  `,
)
export const StyledOption = styled(OptionUnstyled)(
  ({ theme }) => `
  list-style: none;
  padding:0 8px;
  box-sizing: border-box;
  font-size: 14px;
  height:25px;
  color: #999;
  line-height:25px;
  border-radius: 4px;
  &:last-of-type {
    border-bottom: none;
  }

  &.${optionUnstyledClasses.selected} {
    background-color: ${theme.palette.mode === "dark" ? blue.backBackgroundColor : blue.lightBackgroundColor};
    color: ${theme.palette.mode === "dark" ? blue.lightBackgroundColor : blue.backBackgroundColor};
  }

  &.${optionUnstyledClasses.highlighted} {
    background-color: ${
      theme.palette.mode === "dark" ? grey.hoverBackgroundColor.dark : grey.hightLightLightBackgroudColor
    };
    color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.light : grey.highlightedColor};
  }

  &.${optionUnstyledClasses.highlighted}.${optionUnstyledClasses.selected} {
    background-color: #fff;
    color: #4791FF;
    box-shadow: 0px 0px 4px rgba(87, 100, 146, 0.1), 0px 0px 2px rgba(87, 100, 146, 0.05);
  }

  &.${optionUnstyledClasses.disabled} {
    color: ${theme.palette.mode === "dark" ? grey.optionDisabledColor.dark : grey.optionDisabledColor.dark};
  }

  &:hover:not(.${optionUnstyledClasses.disabled}) {
    background-color: #FFF;
    color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.light : "#4791FF"};
  }
  `,
)
export const blue = {
  borderColor: "#3399FF",
  lightBorderColor: "#99CCF3",
  darkOutlineColor: "#007FFF",
  lightOutlineColor: "#99CCF3",
  lightBackgroundColor: "#DAECFF",
  backBackgroundColor: "#003A75",
}

const grey = {
  hightLightLightBackgroudColor: "#eaeef2",
  highlightedColor: "#24292f",

  optionDisabledColor: {
    dark: "#424a53",
    light: "#8c959f",
  },
  hoverBorderColor: {
    dark: "#57606a",
    light: "#afb8c1",
  },
  hoverBackgroundColor: {
    dark: "#32383f",
    light: "#f6f8fa",
  },
}
const StyledPopper = styled(PopperUnstyled)`
  z-index: 1;
  box-sizing: border-box;
`
