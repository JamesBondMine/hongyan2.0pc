import type { CSSProperties, FC, ReactNode } from "react"

import { Box } from "~/system"
import { useTheme } from "~/theme"

import FormInput from "../Login/components/FormInput"

interface InputProps {
  value: string
  placeholder?: string
  onChange: (value: string) => void
  onEnter?: () => void
  style?: CSSProperties | any
  prefix?: ReactNode
  children?: ReactNode
}

export const Input: FC<InputProps> = ({ value, style, children, onChange, prefix, onEnter, placeholder }) => {
  const { theme } = useTheme()

  return (
    <Box
      color="appSearchInput.foregroundInput"
      sx={{
        display: "flex",
        height: 38,
        borderRadius: 19,
        background: theme.palette.mode === "dark" ? "#9B9EA3" : "#F5F6F9",
        padding: "0 18px",
        alignItems: "center",
        "& input::placeholder": {
          color: "appSearchInput.foregroundInputPlaceholder",
        },
        ...style,
      }}
    >
      {prefix && (
        <Box display="inline-flex" pr={8}>
          {prefix}
        </Box>
      )}
      <FormInput value={value} onChange={onChange} onEnter={onEnter} placeholder={placeholder} />
      {children}
    </Box>
  )
}

export default Input
