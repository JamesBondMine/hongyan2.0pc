import { useClickAway } from "ahooks"
import React, { useCallback, useEffect, useRef, useState } from "react"

import { useStopPropagation } from "~/hooks"
import { Grid, Input as MUIInput } from "~/system"

import { ReactComponent as ClearInputIcon } from "./assets/icon-clear-input.svg"
import { IconButton } from "./IconButton"

/**
 * 输入框属性，可传入 MUIInput 的属性
 */
export type InputProps = {
  // 显示边框
  bordered?: boolean
  // 可被清空
  clearable?: boolean
  // 默认值
  defaultValue?: string
  // 清空输入框
  onClickClearInput?: () => void
  // 获取焦点回调
  onFocus?: React.FocusEventHandler<HTMLInputElement>
  // 失去焦点回调
  onBlur?: React.FocusEventHandler<HTMLInputElement>
  // 输入回车
  onEnter?: () => void
  // 目标元素外的点击事件
  onClickAway?(): void

  // 是否仅仅通过onChange改变value（为了不影响其他地方，不得已为之）
  isOnlyChangeValue?: boolean
} & React.ComponentProps<typeof MUIInput>

/**
 * 输入框
 *
 * @param props 输入框属性
 * @returns 输入框节点
 */
export const Input: React.FC<InputProps> = ({
  defaultValue,
  bordered = false,
  clearable = false,
  onEnter,
  onFocus,
  onBlur,
  onChange,
  onKeyDown,
  onClickClearInput,
  value,
  isOnlyChangeValue = false,
  onClickAway = () => {},
  sx,
  ...inputBaseProps
}) => {
  const inputRef = useRef<HTMLInputElement>(null)
  const inputContainerRef = useRef<HTMLDivElement>(null)

  useClickAway(onClickAway, inputContainerRef)

  // 更新输入状态
  const focusRef = useRef(false)
  const [showClearButton, setShowClearButton] = useState(false)
  const [inputValue, setInputValue] = useState(value as string)
  const updateClearButton = useCallback(
    () => void (clearable && setShowClearButton(focusRef.current && !!inputRef.current?.value)),
    [clearable, setShowClearButton],
  )
  useEffect(updateClearButton, [defaultValue, updateClearButton])

  useEffect(() => {
    if (inputValue !== value) {
      setInputValue(value as string)
    }
  }, [value])

  // 获取和失去焦点时触发更新
  const onFocusProxy = useCallback(
    (e: React.FocusEvent) => {
      focusRef.current = true
      updateClearButton()
      onFocus && onFocus(e)
    },
    [onFocus, updateClearButton],
  )
  const onBlurProxy = useCallback(
    (e: React.FocusEvent) => {
      setTimeout(() => {
        focusRef.current = false
        updateClearButton()
        onBlur && onBlur(e)
      }, 200)
    },
    [onBlur, updateClearButton],
  )

  // 清除输入
  const clearInput = useCallback(() => {
    if (inputRef.current) {
      inputRef.current.value = ""
      setInputValue("")
      // @ts-ignore
      onChange && onChange({ target: { value: "" } })

      onClickClearInput && onClickClearInput()

      updateClearButton()
    }
  }, [updateClearButton, onClickClearInput])
  const clearInputWithoutPropagation = useStopPropagation(clearInput)

  // 内容变更时更新清除按钮
  const onChangeProxy = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      if (!isOnlyChangeValue) {
        setInputValue(e.target.value)
      }

      onChange && onChange(e)
      updateClearButton()
    },
    [onChange, updateClearButton, isOnlyChangeValue],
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
    <Grid
      ref={inputContainerRef}
      container
      alignItems="center"
      justifyContent="space-between"
      flexWrap="nowrap"
      gap={10}
      padding={4}
      sx={{ border: bordered ? 1 : 0, borderColor: "#E6E6E6", borderRadius: 4, ...sx }}
    >
      <MUIInput
        className="zero-input"
        slotProps={{ input: { ref: inputRef } }}
        onChange={onChangeProxy}
        onFocus={onFocusProxy}
        onBlur={onBlurProxy}
        value={inputValue}
        onKeyDown={onKeyDownProxy}
        {...inputBaseProps}
      />
      {showClearButton && <IconButton iconNode={<ClearInputIcon />} onClick={clearInputWithoutPropagation} />}
    </Grid>
  )
}
