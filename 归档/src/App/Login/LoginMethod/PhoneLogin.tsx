import { useContext, useRef } from "react"
import { useTranslation } from "react-i18next"

import { useGeometry } from "~/hooks"
import { Grid } from "~/system"

import { AreaCodeInput } from "./AreaCodeInput"
import { AreaCodeView } from "./AreaCodeView"

import { LoginContext } from "."

export const PhoneLogin: React.FC = () => {
  const { account, onAccountProxy, onClickClearAccountInput } = useContext(LoginContext)

  const { t } = useTranslation()
  const formInputRef = useRef<HTMLDivElement>(null)
  const areaCodeRefGeometry = useGeometry(formInputRef)

  return (
    <>
      <Grid container flexWrap="nowrap">
        <AreaCodeView geometry={areaCodeRefGeometry} />
        <AreaCodeInput
          gridBorderRadius="0 14px 14px 0"
          ref={formInputRef}
          onChange={onAccountProxy}
          onClickClearInput={onClickClearAccountInput}
          placeholder={t("请输入手机号")}
          autoFocus
          slotProps={{ input: { minLength: 5, maxLength: 15 } }}
          value={account}
        />
      </Grid>
    </>
  )
}
