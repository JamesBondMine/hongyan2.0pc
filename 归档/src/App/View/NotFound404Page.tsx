import React, { PropsWithChildren, useCallback, useMemo } from "react"
import { useTranslation } from "react-i18next"
import { useNavigate } from "react-router"

import { MobileActionTitle } from "~/components/MobileActionTitle"
import { Box, Button, Grid } from "~/system"

export const NotFound404Page: React.FC = () => {
  const navigate = useNavigate()
  const goToHomeFun = useCallback(() => {
    navigate("/conversation", { replace: true })
  }, [])

  return (
    <Grid>
      <Grid>
        {location.pathname}
        {location.search}
      </Grid>
      <MobileActionTitle title={"404，出错了，点击左边的小箭头返回"} backTo={"/conversation"} isShowBack={true} />
      <Button sx={{ margin: 30, cursor: "pointer", fontSize: 30 }} onClick={goToHomeFun}>
        点击返回首页
      </Button>
    </Grid>
  )
}
