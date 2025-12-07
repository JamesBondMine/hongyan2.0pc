import { HTMLInputTypeAttribute, forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react"

import { useStopPropagation } from "~/hooks"
import { Grid, Input, Label } from "~/system"

import { ReactComponent as ClearInputIcon } from "./assets/icon-clear-input.svg"
import { ReactComponent as FormInputHideSensitiveIcon } from "./assets/icon-form-input-hide-sensitive.svg"
import { ReactComponent as FormInputShowSensitiveIcon } from "./assets/icon-form-input-show-sensitive.svg"

/**
 * 表单输入框属性，可传入 Input 的属性
 */
export type FormInputProps = {
  // 清空输入框
  onClickClearInput?: () => void
  // 输入回车
  onEnter?: () => void
  // 标签
  label?: React.ReactNode
  // 国际区号节点
  internationalDialingCodeNode?: React.ReactNode
  // form外层盒子样式
  formContainerProps?: object
} & React.ComponentProps<typeof Input>

/**
 * 表单输入框
 *
 * 输入框类型为密码时单独处理
 *
 * @returns 表单输入框节点
 */

// todo：计划废弃
export const FormInput = forwardRef<HTMLDivElement, FormInputProps>(
  (
    {
      type,
      value,
      label,
      onEnter,
      onKeyDown,
      onChange,
      onClickClearInput,
      internationalDialingCodeNode,
      sx: inputBaseSx,
      slotProps: { input: inputSlotProps, ...slotProps } = {},
      formContainerProps = {},
      ...inputBaseProps
    },
    ref,
  ) => {
    const inputRef = useRef<HTMLInputElement>(null)
    const [internalInputType, setInternalInputType] = useState<HTMLInputTypeAttribute | undefined>(type)
    const [internalInputValue, setInternalInputValue] = useState<string>(value as string)
    const [showSensitive, setShowSensitive] = useState<boolean>(false)
    const [isFocus, setIsFocus] = useState<boolean>(false)
    useEffect(() => {
      setShowSensitive(internalInputType !== "password")
    }, [internalInputType])

    useEffect(() => {
      setInternalInputValue(value as string)
    }, [value])

    const onFocusProxy = useCallback(() => setIsFocus(true), [])
    const onBlurProxy = useCallback(() => setIsFocus(false), [])
    const onChangeProxy = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        if (onChange) {
          onChange(e)

          return
        }

        setInternalInputValue(e.target.value)
      },
      [onChange],
    )

    const onToggleShowSensitive = useStopPropagation(() => {
      setInternalInputType(internalInputType === "password" ? "text" : "password")
    })

    const onClearInput = useStopPropagation(() => {
      if (inputRef.current) {
        inputRef.current.value = ""
        setInternalInputValue("")
        onClickClearInput && onClickClearInput()
      }
    })

    const sensitiveNode = useMemo(
      () => (showSensitive ? <FormInputShowSensitiveIcon /> : <FormInputHideSensitiveIcon />),
      [showSensitive],
    )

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
      <Grid container flexDirection="column" width="100%" ref={ref}>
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
            px={10}
            py={8}
            bgcolor="formInput.background"
            border={1}
            borderColor={`${!isFocus ? "formInput.borderColor" : "formInput.focusBorderColor"}`}
            boxSizing={"border-box"}
            gap={10}
            {...formContainerProps}
          >
            {internationalDialingCodeNode && internationalDialingCodeNode}
            <Input
              autoComplete="off"
              slotProps={{ input: { type: internalInputType, ref: inputRef, ...inputSlotProps }, ...slotProps }}
              sx={{
                display: "flex",
                width: "100%",
                "& input": {
                  width: "100%",
                  // 传入输入框类型为密码，显示输入密码内容时保留文字间距
                  letterSpacing: internalInputType === "password" ? 6 : "revert",
                  padding: 0,
                  color: "formInput.foreground",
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

            {internalInputValue && (
              <Grid
                container
                flexShrink={0}
                alignItems="center"
                justifyContent="center"
                width={24}
                sx={{ cursor: "pointer" }}
                onClick={type === "password" ? onToggleShowSensitive : onClearInput}
              >
                {type === "password" ? sensitiveNode : <ClearInputIcon />}
              </Grid>
            )}
          </Grid>
        </Label>
      </Grid>
    )
  },
)
