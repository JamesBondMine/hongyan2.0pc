import { Outlet } from "react-router"

import { Grid } from "~/system"

import { BackButton } from "../BackButton"

export const RetrievePassword = () => (
  <Grid container flexDirection="column" px={48} py={43} flexGrow={1}>
    <BackButton />

    <Outlet />
  </Grid>
)
