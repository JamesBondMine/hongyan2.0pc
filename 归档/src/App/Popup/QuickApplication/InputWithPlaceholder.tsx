import { useCallback } from "react"

import { Input } from "~/system"

export const InputWithPlaceholder: React.FC<{
  value: string
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void
  onKeyDown?: () => void
  placeholder: string
}> = ({ value, onChange, placeholder, onKeyDown }) => {
  const onChangeProxy = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      onChange && onChange(e)
    },
    [onChange],
  )

  return (
    <Input
      value={value}
      onChange={onChangeProxy}
      onKeyDown={onKeyDown}
      placeholder={placeholder}
      slotProps={{
        input: {
          style: {
            width: "100%",
          },
        },
      }}
      sx={{
        bgcolor: "#F5F6F9",
        px: 10,
        py: 9,
      }}
    />
  )
}
