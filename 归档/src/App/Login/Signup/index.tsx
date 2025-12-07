import { Dispatch, SetStateAction, createContext, useState } from "react"
import { Outlet } from "react-router"

import { Grid } from "~/system"

import { BackButton } from "../BackButton"

export const INIT_SIGNUP_PARAMS = {
  account: "",
  password: "",
  confirmPassword: "",
  verificationCode: "",
  checked: false,
  inviteCode: "",
  nickName: "",
}
type SignUpContextProps = {
  signUpParams: typeof INIT_SIGNUP_PARAMS
  setSignUpParams: Dispatch<SetStateAction<typeof INIT_SIGNUP_PARAMS>>
}
export const SignUpContext = createContext<null | SignUpContextProps>(null)

export const Signup = () => {
  const [signUpParams, setSignUpParams] = useState(INIT_SIGNUP_PARAMS)

  return (
    <Grid container flexDirection="column" px={48} py={43} flexGrow={1}>
      <BackButton />
      <SignUpContext.Provider value={{ signUpParams, setSignUpParams }}>
        <Outlet />
      </SignUpContext.Provider>
    </Grid>
  )
}
