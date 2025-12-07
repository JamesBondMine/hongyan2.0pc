import ButtonUnstyled from "@mui/base/ButtonUnstyled"
import PopperUnstyled from "@mui/base/PopperUnstyled"
import useAutocomplete, { UseAutocompleteProps, AutocompleteGetTagProps } from "@mui/base/useAutocomplete"
import { styled } from "@mui/system"
import { unstable_useForkRef as useForkRef } from "@mui/utils"
import { t } from "i18next"
import { forwardRef } from "react"
import type { CSSProperties, ForwardedRef, MouseEvent } from "react"

import { Checkbox } from "~/components"

import { ReactComponent as ArrowIcon } from "../assets/icon-arrow.svg"
import { ReactComponent as CheckIcon } from "../assets/icon-check.svg"
import { ReactComponent as CloseIcon } from "../assets/icon-close.svg"

export type IOptionItemType = {
  label: string
  value: string
}

type IProps = UseAutocompleteProps<IOptionItemType, true, false, false> & {
  style?: CSSProperties
  notFoundContent?: string
  placeholder?: string
  isMultiple?: boolean
}

interface TagProps extends ReturnType<AutocompleteGetTagProps> {
  option: IOptionItemType
}

/**
 * 多选标签内容
 */
const MultipleTag = (props: TagProps) => {
  const { option, onDelete, ...other } = props

  return (
    <div {...other}>
      <CloseIcon onClick={onDelete} />
      <span>{option.label}</span>
    </div>
  )
}

// 多选标签样式
const StyledMultipleTag = styled(MultipleTag)<TagProps>(
  ({ theme }) => `
    display: flex;
    align-items: center;
    margin-right: 10px;
    outline: 0;
    overflow: hidden;

    &[aria-disabled=true] {
      pointer-events: none;
    }
 
    & span {
      font-size: 12px;
      overflow: hidden;
      white-space: nowrap;
      text-overflow: ellipsis;
    }

    & svg {
      width: 12px;
      height: 12px;
      cursor: pointer;
      margin-right: 2px;
      padding: 2px;
      background-color: ${theme.palette.mode === "dark" ? grey[600] : grey[300]};
      border-radius: 12px;

      path {
        fill: #fff;
      }

      &:hover {
        background-color: #4791FF;
      }
    }
  `,
)

/**
 * 多选下拉框
 */
const AutocompleteMultiple = forwardRef((props: IProps, ref: ForwardedRef<HTMLDivElement>) => {
  const {
    disableClearable = false,
    disabled = false,
    readOnly = false,
    notFoundContent,
    placeholder,
    isMultiple = true,
    ...other
  } = props

  const {
    getRootProps,
    getInputProps,
    getTagProps,
    getPopupIndicatorProps,
    getClearProps,
    getListboxProps,
    getOptionProps,
    dirty,
    id,
    value,
    popupOpen,
    focused,
    anchorEl,
    setAnchorEl,
    groupedOptions,
  } = useAutocomplete({
    ...props,
    multiple: true,
    isOptionEqualToValue: (option, value) => option.value === value.value,
    disableCloseOnSelect: isMultiple,
    componentName: "BaseAutocompleteIntroduction",
  })
  const hasClearIcon = !disableClearable && !disabled && dirty && !readOnly

  const rootRef = useForkRef(ref, setAnchorEl)

  // 阻止点击事件冒泡到其他地方
  function stopPropagation(event: MouseEvent<HTMLUListElement>) {
    event.stopPropagation()
  }

  return (
    <>
      <StyledAutocompleteRoot
        aria-disabled={disabled}
        {...getRootProps(other)}
        ref={rootRef}
        className={focused ? "focused" : undefined}
      >
        {/* 多选项展示 */}
        {isMultiple &&
          value
            .slice(0, 2)
            .map((option: IOptionItemType, index: number) => (
              <StyledMultipleTag option={option} {...getTagProps({ index })} key={index} />
            ))}
        {isMultiple && value.length - 2 > 0 && <span style={{ fontSize: "14px" }}>+{value.length - 2}</span>}
        {/* 单选展示 */}
        {!isMultiple && value.length > 0 && <span style={{ fontSize: "12px" }}>{value[0].label}</span>}
        {/* 输入框 */}
        <StyledInput
          className={value.length > 0 ? "hide" : undefined}
          id={id}
          readOnly={readOnly}
          placeholder={placeholder}
          {...getInputProps()}
        />
        {/* 快速清除 Icon */}
        {hasClearIcon && (
          <StyledClearIndicator {...getClearProps()}>
            <CloseIcon />
          </StyledClearIndicator>
        )}
        {/* 下拉 Icon */}
        <StyledPopupIndicator {...getPopupIndicatorProps()} className={popupOpen ? "popupOpen" : undefined}>
          <ArrowIcon />
        </StyledPopupIndicator>
      </StyledAutocompleteRoot>
      {/* 下拉菜单 */}
      {anchorEl ? (
        <PopperUnstyled
          open={popupOpen}
          anchorEl={anchorEl}
          placement={"bottom-end"}
          slots={{
            root: StyledPopper,
          }}
          modifiers={[
            { name: "flip", enabled: false },
            { name: "preventOverflow", enabled: false },
          ]}
        >
          <StyledListbox onClick={stopPropagation} {...getListboxProps()}>
            {(groupedOptions as IOptionItemType[]).map((option, index) => {
              const optionProps = getOptionProps({ option, index })

              return (
                <StyledOption key={index} data-multiple={String(isMultiple)} {...optionProps}>
                  <span style={{ flex: 1 }}>{option.label}</span>
                  {isMultiple ? (
                    <Checkbox checked={optionProps["aria-selected"] === true} />
                  ) : (
                    optionProps["aria-selected"] && <CheckIcon />
                  )}
                </StyledOption>
              )
            })}

            {groupedOptions.length === 0 && (
              <StyledNoOptions>{notFoundContent || t("全局搜索结果为空提示语句")}</StyledNoOptions>
            )}
          </StyledListbox>
        </PopperUnstyled>
      ) : null}
    </>
  )
})

export default AutocompleteMultiple

const blue = {
  100: "#DAECFF",
  200: "#99CCF3",
  400: "#3399FF",
  500: "#007FFF",
  600: "#0072E5",
  700: "#0059B2",
  900: "#003A75",
}

const grey = {
  50: "#F3F6F9",
  100: "#E5EAF2",
  200: "#DAE2ED",
  300: "#C7D0DD",
  400: "#B0B8C4",
  500: "#9DA8B7",
  600: "#6B7A90",
  700: "#434D5B",
  800: "#303740",
  900: "#1C2025",
}

const StyledAutocompleteRoot = styled("div")(
  ({ theme }) => `
    display: flex;
    flex-wrap: wrap;
    flex-grow: 1;
    align-items: center;
    height: 38px;
    box-sizing: border-box;
    margin-left: 12px;
    padding: 0 54px 0 12px;
    font-family: 'IBM Plex Sans', sans-serif;
    font-weight: 400;
    border-radius: 4px;
    color: ${theme.palette.mode === "dark" ? grey[300] : grey[500]};
    background: ${theme.palette.mode === "dark" ? grey[900] : "#fff"};
    border: 1px solid ${theme.palette.mode === "dark" ? grey[700] : grey[200]};
    box-shadow: 0px 2px 4px ${theme.palette.mode === "dark" ? "rgba(0,0,0, 0.5)" : "rgba(0,0,0, 0.05)"};
    position: relative;

    &.focused {
      border-color: ${blue[400]};
      box-shadow: 0 0 0 2px ${theme.palette.mode === "dark" ? blue[700] : blue[200]};
    }

    &:hover {
      background: ${theme.palette.mode === "dark" ? grey[800] : grey[50]};
      border-color: ${theme.palette.mode === "dark" ? grey[600] : grey[300]};
    }

    &:focus-visible {
      outline: 0;
    }

    &[aria-disabled=true] {
      color: ${theme.palette.mode === "dark" ? grey[600] : grey[400]};
      background: ${theme.palette.mode === "dark" ? grey[700] : grey[50]};
      pointer-events: none;

      input, button {
        cursor: not-allowed;
      }
    }
  `,
)

const StyledInput = styled("input")(
  ({ theme }) => `
    font-size: 12px;
    font-family: inherit;
    font-weight: 400;
    line-height: 1.5;
    color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
    background: inherit;
    border: none;
    outline: 0;
    flex-grow: 1;

    &.hide {
      opacity: 0;
      width: 0;
    }
  `,
)

// ComponentPageTabs has z-index: 1000
const StyledPopper = styled("div")`
  position: relative;
  z-index: 1001;
  width: 340px;
  overflow: hidden;
  @media (max-width: 620px) {
    width: 210px;
  }
`

const StyledListbox = styled("ul")(
  ({ theme }) => `
    font-family: 'IBM Plex Sans', sans-serif;
    font-size: 0.875rem;
    box-sizing: border-box;
    padding: 6px;
    margin: 12px 0;
    border-radius: 12px;
    overflow: auto;
    outline: 0px;
    max-height: 200px;
    z-index: 1;
    background: ${theme.palette.mode === "dark" ? grey[900] : "#fff"};
    border: 1px solid ${theme.palette.mode === "dark" ? grey[700] : grey[200]};
    color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
    box-shadow: 0px 4px 6px ${theme.palette.mode === "dark" ? "rgba(0,0,0, 0.3)" : "rgba(0,0,0, 0.05)"};
  `,
)

const StyledOption = styled("li")(
  ({ theme }) => `
    display: flex;
    list-style: none;
    padding: 8px;
    font-size: 12px;
    border-radius: 8px;
    cursor: default;

    &:last-of-type {
      border-bottom: none;
    }

    &:hover {
      cursor: pointer;
    }

    & span {
      flex-grow: 1;
    }

    &.Mui-focused,
    &.Mui-focusVisible {
      background-color: ${theme.palette.mode === "dark" ? grey[800] : grey[100]};
      color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
    }

    &.Mui-focusVisible {
      box-shadow: 0 0 0 3px ${theme.palette.mode === "dark" ? blue[500] : blue[200]};
    }

    &[aria-selected=true].Mui-focused,
    &[aria-selected=true].Mui-focusVisible {
      background-color: ${theme.palette.mode === "dark" ? blue[900] : blue[100]};
      color: ${theme.palette.mode === "dark" ? blue[100] : blue[900]};
    }
  `,
)

const StyledPopupIndicator = styled(ButtonUnstyled)(
  ({ theme }) => `
    display: flex;
    justify-content: center;
    align-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    outline: 0;
    box-shadow: none;
    border: 0;
    border-radius: 4px;
    background-color: transparent;
    position: absolute;
    right: 12px;
    top: 50%;
    transform: translateY(-50%);

    &:hover {
      background-color: ${theme.palette.mode === "dark" ? grey[700] : blue[100]};
      cursor: pointer;
    }

    &.popupOpen > svg {
      transform: rotate(180deg);
    }
  `,
)

const StyledClearIndicator = styled(ButtonUnstyled)(
  ({ theme }) => `
    display: flex;
    justify-content: center;
    align-items: center;
    width: 20px;
    height: 20px;
    padding: 0;
    outline: 0;
    box-shadow: none;
    border: 0;
    border-radius: 4px;
    background-color: transparent;
    position: absolute;
    right: 34px;
    top: 50%;
    transform: translateY(-50%);

    &:hover {
      background-color: ${theme.palette.mode === "dark" ? grey[700] : blue[100]};
      cursor: pointer;
    }

    & > svg {
      transform: scale(0.9);
    }
  `,
)

const StyledNoOptions = styled("li")`
  list-style: none;
  padding: 8px;
  cursor: default;
  font-size: 12px;
`
