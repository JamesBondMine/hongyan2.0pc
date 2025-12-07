import { styled } from "@mui/system"
import { useTranslation } from "react-i18next"

import { Grid } from "~/system"

// error: 逆天命名
export type AtMembersPickerPickerProps = {
  policyHandler(e: React.MouseEvent<HTMLDivElement>): void
  serveHandler(e: React.MouseEvent<HTMLDivElement>): void
}

const ServiceAgreement = styled("span")(
  () => `
  font-family: IBM Plex Sans, sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 0;
  overflow: auto;
  cursor: pointer;
  outline: 0px;
  background: #FFF;
  border-radius: 4px;
  color: #4791FF;
  `,
)
const PrivacyPolicy = styled("span")(
  () => `
  font-family: IBM Plex Sans, sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 0;
  overflow: auto;
  cursor: pointer;
  outline: 0px;
  background: #FFF;
  border-radius: 4px;
  color: #4791FF;
  `,
)

export const AgreedPolicy: React.FC<AtMembersPickerPickerProps> = ({ policyHandler, serveHandler }) => {
  const { t } = useTranslation()
  const serviceAgreementLink = <ServiceAgreement onClick={serveHandler}>《{t("服务协议")}》</ServiceAgreement>
  const privacyPolicyLink = <PrivacyPolicy onClick={policyHandler}>《{t("隐私政策")}》</PrivacyPolicy>

  return (
    <>
      <Grid color="text.foreground" typography="common">
        {t("我已阅读并同意")}
        {serviceAgreementLink}和{privacyPolicyLink}
      </Grid>
    </>
  )
}
