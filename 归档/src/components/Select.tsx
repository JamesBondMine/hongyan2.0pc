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

import { ReactComponent as RightClickIcon } from "~/App/View/assets/icon-right-click.svg"

export const CustomSelect = React.forwardRef(function CustomSelect<
  // eslint-disable-next-line @typescript-eslint/ban-types
  TValue extends {},
  Multiple extends boolean,
>(props: SelectUnstyledProps<TValue, Multiple>, ref: React.ForwardedRef<HTMLButtonElement>) {
  const slots = {
    root: StyledButton,
    listbox: StyledListbox,
    popper: StyledPopper,
    ...props.slots,
  }

  return <SelectUnstyled {...props} ref={ref} slots={slots} />
})

// eslint-disable-next-line @typescript-eslint/ban-types
const Button = React.forwardRef<HTMLButtonElement, SelectUnstyledRootSlotProps<Record<string, any>, boolean>>(
  (props, ref) => {
    const { ownerState, ...other } = props

    return (
      <button type="button" {...other} ref={ref}>
        {other.children}
        <RightClickIcon
          style={{ position: "absolute", transform: other["aria-expanded"] ? "rotate(-90deg)" : "rotate(90deg)" }}
        />
      </button>
    )
  },
)
const StyledButton = styled(Button, { shouldForwardProp: () => true })(
  ({ theme }) => `
  position:realtive;
  font-family: IBM Plex Sans, sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 0 12px;
  border-radius: 12px;
  text-align: left;
  font-size: 12px;
  cursor: pointer;
  background: ${theme.palette.mode === "dark" ? grey.highlightedColor : "#fff"};
  border: 1px solid ${theme.palette.mode === "dark" ? grey.optionDisabledColor.dark : "#E6E6E6"};
  color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.light : grey.highlightedColor};
  position: relative;

  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 120ms;

  &:hover {
    background: ${theme.palette.mode === "dark" ? grey.hoverBackgroundColor.dark : grey.hoverBackgroundColor.light};
    border-color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.dark : grey.hoverBorderColor.light};
  }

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
  
  // &.${selectUnstyledClasses.expanded} {
  //   border-color: #4791FF;
  //   &::after {
  //     transform:rotate(0deg) scale(1.5); 
  //   }
  // }

  // &::after {
  //   content: '▴';
  //   float: right;
  //   font-size:14px;
  //   color:#C4C4C4;
  //   transform:scale(1.5) rotate(180deg);
  // }
  `,
)

const StyledListbox = styled("ul")(
  ({ theme }) => `
  font-family: IBM Plex Sans, sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 6px 0;
  margin: 12px 0;
  border-radius: 4px;
  overflow: auto;
  max-height:230px;
  cursor: pointer;
  outline: 0px;
  background: ${theme.palette.mode === "dark" ? grey.highlightedColor : "#fff"};
  color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.light : grey.highlightedColor};
  box-shadow: 0px 2px 8px ${theme.palette.mode === "dark" ? grey.highlightedColor : "rgba(0, 0, 0, 0.15)"};
  `,
)
export const StyledOption = styled(OptionUnstyled)(
  ({ theme }) => `
  list-style: none;
  padding: 8px 40px 12px 8px;
  box-sizing: border-box;
  font-size: 12px;
  white-space: nowrap;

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
    background-color: ${theme.palette.mode === "dark" ? blue.backBackgroundColor : blue.lightBackgroundColor};
    color: ${theme.palette.mode === "dark" ? blue.lightBackgroundColor : blue.backBackgroundColor};
  }

  &.${optionUnstyledClasses.disabled} {
    color: ${theme.palette.mode === "dark" ? grey.optionDisabledColor.dark : grey.optionDisabledColor.dark};
  }

  &:hover:not(.${optionUnstyledClasses.disabled}) {
    background-color: ${theme.palette.mode === "dark" ? grey.hoverBackgroundColor.dark : "#F0F6FF"};
    color: ${theme.palette.mode === "dark" ? grey.hoverBorderColor.light : "#4791FF"};
  }
  `,
)
const blue = {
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
