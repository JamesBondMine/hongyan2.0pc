import { useState } from "react"

import { ReactComponent as EyeInputIcon } from "~/App/Login/assets/eye.svg"
import { ReactComponent as NoEyeInputIcon } from "~/App/Login/assets/no-eye.svg"
import { FormInput, InputBox } from "~/App/Login/components"
import { FormInputProps } from "~/App/Login/components/FormInput"

type NewFormInputProps = FormInputProps & { boxStyle?: React.CSSProperties }

const NewFormInput = (props: NewFormInputProps) => {
  const { boxStyle, type, ...rest } = props
  const [isVisible, setIsVisible] = useState(false)

  return (
    <InputBox style={{ borderRadius: 4, ...boxStyle }}>
      <FormInput {...rest} type={isVisible ? "text" : type} />
      {type === "password" ? (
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
  )
}

export default NewFormInput
