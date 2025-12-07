import { useSwitch, UseSwitchParameters } from "@mui/base"
import { styled } from "@mui/system"
import clsx from "clsx"

const switchColor = {
  darkBackground: "#6F7E8C",
  lightBackground: "#BFC7CF",
  checkedBackground: "#007FFF",
  thumbBackground: "#fff",
  focusBackground: "#AAB4BE",
}

// switch 根组件样式
const BasicSwitchRoot = styled("span")(
  ({ theme }) => `
  font-size: 0;
  position: relative; 
  display: inline-block;
  width: 38px;
  height: 20px;
  cursor: pointer;
  border-radius: 10px;
  background: ${theme.palette.mode === "dark" ? switchColor.darkBackground : switchColor.lightBackground};

  &.Switch-disabled {
    opacity: 0.4;
    cursor: not-allowed;
  }

  &.Switch-checked {
    background: ${switchColor.checkedBackground};
  }
  `,
)

// switch 输入框组件样式
const BasicSwitchInput = styled("input")`
  cursor: inherit;
  position: absolute;
  width: 100%;
  height: 100%;
  top: 0;
  left: 0px;
  opacity: 0;
  z-index: 1;
  margin: 0;
`

// switch 拇指组件样式
const BasicSwitchThumb = styled("span")`
  display: block;
  width: 17px;
  height: 18px;
  top: 1px;
  left: 1px;
  border-radius: 16px;
  background-color: #fff;
  position: relative;
  transition-property: all;
  transition-timing-function: cubic-bezier(0.4, 0, 0.2, 1);
  transition-duration: 120ms;

  &.Switch-focusVisible {
    background-color: ${switchColor.focusBackground};
    box-shadow: 0 0 1px 8px rgba(0, 0, 0, 0.25);
  }

  &.Switch-checked {
    left: 20px;
    top: 1px;
    background-color: #fff;
  }
`

export const Switch = (props: UseSwitchParameters) => {
  const { getInputProps, checked, disabled, focusVisible } = useSwitch(props)

  const stateClasses = {
    "Switch-checked": checked,
    "Switch-disabled": disabled,
    "Switch-focusVisible": focusVisible,
  }

  return (
    <BasicSwitchRoot className={clsx(stateClasses)}>
      <BasicSwitchThumb className={clsx(stateClasses)} />
      <BasicSwitchInput {...getInputProps()} />
    </BasicSwitchRoot>
  )
}
