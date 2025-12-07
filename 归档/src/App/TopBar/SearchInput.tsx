import { CSSProperties, Dispatch, SetStateAction, forwardRef, useCallback, useEffect, useMemo } from "react"

import { Box, Grid, Input } from "~/system"
import { useTheme } from "~/theme"

import { ReactComponent as ClearSearchIcon } from "./assets/icon-clear-search.svg"

/**
 * 搜索输入框属性
 */
export type SearchInputProps = {
  value: string
  setValue: Dispatch<SetStateAction<string>> | ((val: string) => void)
  // 占位符翻译键
  placeholderText: string
  // 是否展开
  expanded: boolean
  expandedWidth?: string | number
  height?: number
  // 图标节点
  icon: React.ReactNode
  // 点击回调
  onClick: () => void
  // 变更回调
  onChange?: React.ChangeEventHandler<HTMLInputElement>
  // 输入回车
  onEnter?: () => void
  style?: CSSProperties
  onCancelExpand?: () => void
} & React.ComponentProps<typeof Input>

/**
 * 搜索输入框
 *
 * @returns 搜索输入框节点
 */
export const SearchInput = forwardRef<HTMLDivElement, SearchInputProps>((props, forwardedRef) => {
  const {
    value,
    setValue,
    placeholderText,
    expanded,
    icon,
    style,
    onClick,
    onChange,
    onEnter,
    onKeyDown,
    expandedWidth,
    height,
    onCancelExpand,
  } = props

  const { theme } = useTheme()
  const fillIcon = useMemo(() => theme.palette.appSearchInput.foregroundIcon, [theme])
  const fillClearIcon = useMemo(() => theme.palette.appSearchInput.foregroundClearIcon, [theme])

  const onClickProxy = useCallback(() => expanded || onClick(), [expanded, onClick])

  const onKeyDownProxy = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      onKeyDown && onKeyDown(e)

      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()
        onEnter && onEnter()
      }
    },
    [onKeyDown, onEnter],
  )

  useEffect(() => {
    if (expanded) {
      setValue("")
    }
  }, [expanded])

  return (
    <Grid
      ref={forwardedRef}
      className={`search-bar ${expanded ? "expanded" : "icon"}`}
      container
      alignItems="center"
      justifyContent="start"
      flexWrap="nowrap"
      gap={8}
      width={28}
      height={height || 28}
      px={5}
      borderRadius={14}
      bgcolor="appSearchInput.background"
      sx={{
        transition: "all 0.2s ease-in-out",
        transitionProperty: "padding, width",
        "& svg path": { fill: fillIcon },
        "& .clear-search-icon svg path": { fill: fillClearIcon },
        "& input": {
          display: "flex",
          width: "100%",
          height: 18,
          lineHeight: "18px",
          fontSize: "appSearchInput.fontSize",
          color: "appSearchInput.foregroundInput",
          "&::placeholder": {
            color: "appSearchInput.foregroundInputPlaceholder",
          },
        },
        "&.icon": {
          cursor: expanded ? undefined : "pointer",
          "& .input": {
            width: 0,
            display: "none",
          },
        },
        "&.expanded": {
          width: expandedWidth || 305,
          px: 12,
        },
        ...style,
      }}
      data-webkit-app-region-drag={false}
      onClick={onClickProxy}
    >
      <Box
        display="flex"
        alignItems="center"
        onClick={() => {
          if (expanded) {
            onCancelExpand?.()
          }
        }}
      >
        {icon}
      </Box>
      <Grid alignItems="center" flexGrow={1} className="input">
        <Input
          value={value}
          onChange={(e) => {
            setValue(e.target.value)
            onChange?.(e)
          }}
          placeholder={placeholderText}
          onKeyDown={onKeyDownProxy}
        />
      </Grid>

      {expanded && value !== "" && (
        <Box className="clear-search-icon" sx={{ cursor: "pointer" }} onClick={() => setValue("")}>
          <ClearSearchIcon />
        </Box>
      )}
    </Grid>
  )
})
