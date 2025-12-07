import type { ChangeEvent, KeyboardEvent, FC } from "react"

import { Box } from "~/system"

import { ReactComponent as ClearInputIcon } from "../assets/close.svg"

import { Input } from "./style"

export interface FormInputProps {
  value?: string
  onFocus?: () => void
  onBlur?: () => void
  onChange?: (value: string) => void
  onClear?: () => void
  onKeyDown?: (e: KeyboardEvent<HTMLInputElement>) => void
  onEnter?: (value: string) => void
  placeholder?: string
  className?: string
  style?: object
  minLength?: number
  maxLength?: number
  allowClear?: boolean
  disabled?: boolean
  type?: "text" | "password" | "number"
  children?: React.ReactNode
  autoFocus?: boolean
}

const FormInput: FC<FormInputProps> = ({
  value,
  style,
  placeholder,
  type,
  minLength,
  maxLength,
  onChange,
  onFocus,
  onBlur,
  className,
  disabled = false,
  onClear,
  onKeyDown,
  onEnter,
  allowClear = true,
  children,
  autoFocus = false,
}) => {
  const onChangeInput = (e: ChangeEvent<HTMLInputElement>) => {
    onChange?.(e.target.value || "")
  }

  const onClickClear = () => {
    onChange?.("")
    onClear?.()
  }

  const onKeyDownFn = (e: KeyboardEvent<HTMLInputElement>) => {
    onKeyDown?.(e)

    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault()
      onEnter?.(value || "")
    }
  }

  return (
    <>
      <Box
        sx={{
          "[disabled]": {
            cursor: "not-allowed",
          },
        }}
        flex={1}
        display={"flex"}
        alignItems={"center"}
      >
        <Input
          style={style}
          className={className}
          disabled={disabled}
          value={value}
          onChange={onChangeInput}
          onKeyDown={onKeyDownFn}
          onFocus={onFocus}
          onBlur={onBlur}
          type={type}
          placeholder={placeholder}
          minLength={minLength}
          maxLength={maxLength}
          autoFocus={autoFocus}
        />
      </Box>
      {value && value.length > 0 && allowClear && !disabled && (
        <ClearInputIcon onClick={onClickClear} style={{ width: 16, height: 16, cursor: "pointer" }} />
      )}
      {children}
    </>
  )
}

export default FormInput
