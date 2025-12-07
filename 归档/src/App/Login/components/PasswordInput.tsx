import { Box } from "@mui/system"
import { useState } from "react"
import type { CSSProperties, FC } from "react"

import { ReactComponent as EyeInputIcon } from "../assets/eye.svg"
import { ReactComponent as NoEyeInputIcon } from "../assets/no-eye.svg"

import FormInput from "./FormInput"
import { InputBox } from "./style"

interface PasswordInputProps {
  value?: string
  onChange?: (value: string) => void
  placeholder?: string
  maxLength?: number
  style?: CSSProperties
  inputLimitRule?: RegExp
  inputResultRules?: { pattern: RegExp; msg?: string }[]
}

export const PasswordInput: FC<PasswordInputProps> = ({
  value,
  placeholder,
  style,
  onChange,
  maxLength,
  inputLimitRule,
  inputResultRules,
}) => {
  const [isVisible, setIsVisible] = useState(false)
  const [matchMsg, setMatchMsg] = useState<{ isPass: boolean; msg?: string }>({ isPass: true })

  return (
    <Box>
      <InputBox style={style}>
        <FormInput
          value={value}
          onChange={(e) => {
            if (!inputLimitRule || inputLimitRule.test(e)) {
              onChange?.(e)
            }

            if (inputResultRules) {
              const isMatch = inputResultRules.every((rule) => {
                const bool = rule.pattern.test(e)

                if (!bool) {
                  setMatchMsg({ isPass: false, msg: rule.msg })
                }

                return bool
              })

              if (!isMatch) return

              setMatchMsg({ isPass: true })
            }
          }}
          placeholder={placeholder}
          maxLength={maxLength}
          type={isVisible ? "text" : "password"}
        />
        {value && value.length > 0 ? (
          isVisible ? (
            <EyeInputIcon
              onClick={() => setIsVisible(false)}
              style={{ width: 20, height: 20, marginLeft: 8, cursor: "pointer" }}
            />
          ) : (
            <NoEyeInputIcon
              onClick={() => setIsVisible(true)}
              style={{ width: 20, height: 20, marginLeft: 8, cursor: "pointer" }}
            />
          )
        ) : null}
      </InputBox>
      {matchMsg.isPass ? null : (
        <Box ml={10} mt={-14} mb={6} fontSize={12} color="#ff4d4f">
          {matchMsg?.msg}
        </Box>
      )}
    </Box>
  )
}

export default PasswordInput
