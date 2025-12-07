import { forwardRef, useCallback, useEffect, useRef, useState } from "react"

import { ReactComponent as ClearInputIcon } from "~/components/assets/icon-clear-input.svg"
import { useStopPropagation } from "~/hooks"
import { Grid, Input, Label } from "~/system"

/**
 * 表单输入框属性，可传入 Input 的属性
 */
export type FormInputProps = {
  // 输入框的值
  value: string
  // 清空输入框
  onClickClearInput?: () => void
  // 输入回车
  onEnter?: () => void
  // 标签
  label?: React.ReactNode
  // 国际区号节点
  internationalDialingCodeNode?: React.ReactNode
  // Grid 圆角
  gridBorderRadius?: string | number
  // 是否显示清空输入框 Icon
  isClearInputIcon?: boolean
  //  Grid Props
  gridProps?: React.ComponentProps<typeof Grid>
  //  子 Grid Props
  itemGridProps?: React.ComponentProps<typeof Grid>
  // 输入框的颜色
  inputColor?: string
} & React.ComponentProps<typeof Input>

/**
 * 表单输入框
 *
 * 输入框类型为密码时单独处理
 *
 * @returns 表单输入框节点
 */

export const AreaCodeInput = forwardRef<HTMLDivElement, FormInputProps>(
  (
    {
      value,
      label,
      gridBorderRadius = 14,
      onEnter,
      onKeyDown,
      onChange,
      onClickClearInput,
      isClearInputIcon = true,
      internationalDialingCodeNode,
      sx: inputBaseSx,
      inputColor,
      slotProps: { input: inputSlotProps, ...slotProps } = {},
      gridProps,
      itemGridProps,

      ...inputBaseProps
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [internalInputValue, setInternalInputValue] = useState<string>(value)
    const [isFocus, setIsFocus] = useState<boolean>(false)

    useEffect(() => {
      value && setInternalInputValue(value)
    }, [value])

    const onFocusProxy = () => setIsFocus(true)
    const onBlurProxy = () => setIsFocus(false)
    const onChangeProxy = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        setInternalInputValue(e.target.value)
        onChange && onChange(e)
      },
      [onChange],
    )

    const onClearInput = useStopPropagation(() => {
      if (inputRef.current) {
        inputRef.current.value = ""
        setInternalInputValue("")
        onClickClearInput && onClickClearInput()
      }
    })

    // 处理回车回调函数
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

    return (
      <Grid container flexDirection="column" flexGrow={1} ref={ref} {...gridProps}>
        <Label sx={{ textAlign: "left" }}>
          {label && (
            <Grid container pl={8} mb={10} typography="formInputLabel" color="common.foreground">
              {label}
            </Grid>
          )}

          <Grid
            container
            alignItems="center"
            flexWrap="nowrap"
            flexGrow={1}
            px={24}
            py={12}
            bgcolor="formInput.background"
            border={1}
            borderColor={`${!isFocus ? "formInput.borderColor" : "formInput.focusBorderColor"}`}
            borderRadius={gridBorderRadius}
            gap={10}
            {...itemGridProps}
          >
            <Input
              slotProps={{ input: { type: "text", ref: inputRef, ...inputSlotProps }, ...slotProps }}
              sx={{
                display: "flex",
                flexGrow: 1,
                width: "100%",
                "& input": {
                  width: "100%",
                  flexGrow: 1,
                  // 传入输入框类型为密码，显示输入密码内容时保留文字间距
                  letterSpacing: "revert",
                  padding: 0,
                  color: inputColor ? inputColor : "formInput.foreground",
                  typography: "formInput",
                  "&::placeholder": {
                    color: "formInput.foregroundPlaceholder",
                    letterSpacing: "initial",
                  },
                },
                ...inputBaseSx,
              }}
              value={internalInputValue}
              onKeyDown={onKeyDownProxy}
              onChange={onChangeProxy}
              onFocus={onFocusProxy}
              onBlur={onBlurProxy}
              {...inputBaseProps}
            />
            {internationalDialingCodeNode && internationalDialingCodeNode}
            {internalInputValue && isClearInputIcon && (
              <Grid
                container
                flexShrink={0}
                alignItems="center"
                justifyContent="center"
                width={24}
                sx={{ cursor: "pointer" }}
                onClick={onClearInput}
              >
                <ClearInputIcon />
              </Grid>
            )}
          </Grid>
        </Label>
      </Grid>
    )
  },
)
