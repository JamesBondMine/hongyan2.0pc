import { HTMLInputTypeAttribute, forwardRef, useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { useStopPropagation } from "~/hooks"
import { TranslationKey } from "~/i18n"
import { Grid, Input } from "~/system"

import { ReactComponent as ClearInputIcon } from "../../../components/assets/icon-clear-input.svg"
import { ReactComponent as FormInputHideSensitiveIcon } from "../../../components/assets/icon-form-input-hide-sensitive.svg"
import { ReactComponent as FormInputShowSensitiveIcon } from "../../../components/assets/icon-form-input-show-sensitive.svg"
/**
 * 表单输入框属性，可传入 Input 的属性
 */
export type SettingsHotkeyInputProps = {
  // 清空输入框
  onClickClearInput?: () => void
  // 输入回车
  onEnter?: () => void
  // 保存
  onBave?: (clear?: string) => void
  // 标签
  label?: TranslationKey
  // label CSSProperties
  labelProps?: React.CSSProperties
} & React.ComponentProps<typeof Input>

/**
 * 表单输入框
 *
 * 输入框类型为密码时单独处理
 *
 * @returns 表单输入框节点
 */

export const SettingsHotkeyInput = forwardRef<HTMLDivElement, SettingsHotkeyInputProps>(
  (
    {
      type,
      value,
      label,
      onEnter,
      onKeyDown,
      onChange,
      onBave,
      onClickClearInput,
      labelProps,
      sx: inputBaseSx,
      slotProps: { input: inputSlotProps, ...slotProps } = {},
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
      setShowSensitive(internalInputType !== "password")
    }, [internalInputType])

    useEffect(() => {
      setInternalInputValue(value as string)
    }, [value])

    const onFocusProxy = useCallback(() => {
      setIsFocus(true)
      internalInputValue && onBave && onBave()
    }, [onBave, internalInputValue])
    const onBlurProxy = useCallback(() => {
      setIsFocus(false)
      const regex =
        /^(?=(?:(?:Super|Shift|Alt|Control|Menu|Command|Option|Ctrl|Capslock)(?:\+(?:Super|Shift|Alt|Control|Menu|Command|Option|Ctrl|Capslock))?){1,8}$).*$/

      if (regex.test(internalInputValue)) {
        setInternalInputValue("")

        return
      }

      onBave && onBave(internalInputValue.length > 0 ? "" : "clear")
    }, [onBave, internalInputValue])

    const onChangeProxy = useCallback(
      (e: React.ChangeEvent<HTMLInputElement>) => {
        setInternalInputValue(e.target.value)
        onChange && onChange(e)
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
        onBave && onBave("clear")
      }
    })

    const sensitiveNode = useMemo(
      () => (showSensitive ? <FormInputShowSensitiveIcon /> : <FormInputHideSensitiveIcon />),
      [showSensitive],
    )

    // 处理回车回调函数
    const onKeyDownProxy = useCallback(
      (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === "Backspace" && !e.shiftKey) {
          e.preventDefault()
          setInternalInputValue("")
          onBave && onBave("clear")

          return
        }

        onKeyDown && onKeyDown(e)

        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault()
          onEnter && onEnter()
        }
      },
      [onKeyDown, onEnter],
    )

    const { t } = useTranslation()

    return (
      <Grid container ref={ref}>
        <Grid container gap={18} flexGrow={1} alignItems={"center"} justifyContent={"space-between"}>
          {label && (
            <Grid
              display="inline-block"
              typography="formInputLabel"
              color="common.foreground"
              sx={{ ...labelProps, textAlignLast: "justify", textAlign: "justify", textJustify: "distrbute-all-lines" }}
            >
              {t(label)}
            </Grid>
          )}

          <Grid
            container
            alignItems="center"
            flexWrap="nowrap"
            flexGrow={1}
            px={10}
            py={6}
            bgcolor="settingsHotkeyInput.background"
            border={1}
            borderColor={`${!isFocus ? "settingsHotkeyInput.borderColor" : "settingsHotkeyInput.focusBorderColor"}`}
            borderRadius={4}
            gap={10}
            height={38}
            width={180}
            maxWidth={180}
          >
            <Input
              autoComplete="off"
              slotProps={{
                input: { type: internalInputType, ref: inputRef, maxLength: 0, ...inputSlotProps },
                ...slotProps,
              }}
              sx={{
                display: "flex",
                width: "100%",
                "& input": {
                  width: "100%",
                  // 传入输入框类型为密码，显示输入密码内容时保留文字间距
                  letterSpacing: internalInputType === "password" ? 6 : "revert",
                  padding: 0,
                  color: "formInput.foreground",
                  // typography: "formInput",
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
        </Grid>
      </Grid>
    )
  },
)
