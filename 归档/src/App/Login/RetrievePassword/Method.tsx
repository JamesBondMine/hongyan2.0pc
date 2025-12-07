import { useCallback } from "react"
import { useNavigate } from "react-router"

import { Divider } from "~/components"
import { useSetLoginType } from "~/hooks"
import { Grid } from "~/system"

import { retrievePasswordMethods, SignupMethods } from "../authConfig"
import { AuthMethodCard } from "../AuthMethodCard"

export const RetrievePasswordMethods = () => {
  const navigate = useNavigate()

  const setLoginType = useSetLoginType()

  const onSelectedSignupMethod = useCallback(
    ({ path, type }: { path: string; type: number }) =>
      () => {
        setLoginType(type)
        navigate(path)
      },
    [navigate],
  )

  return (
    <Grid container flexDirection="column" gap={40}>
      <Grid container flexWrap="nowrap" justifyContent="space-between" alignItems="center" gap={24} mt={60}>
        <Divider width={86} />
        <Grid fontSize={24} whiteSpace="nowrap">
          选择找回密码方式
        </Grid>
        <Divider width={86} />
      </Grid>
      <Grid container gap={20}>
        {retrievePasswordMethods.map(({ method, descriptions, path, iconNode, type }: SignupMethods, index: number) => {
          return (
            <AuthMethodCard
              key={index}
              method={method}
              descriptions={descriptions}
              iconNode={iconNode}
              onClick={onSelectedSignupMethod({ path, type })}
            />
          )
        })}
      </Grid>
    </Grid>
  )
}
