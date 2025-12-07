import { styled } from "@mui/system"

import { Grid } from "./mui"

export const TruncatedText = styled(Grid)(() => ({
  overflow: "hidden",
  display: "block",
  textOverflow: "ellipsis",
  whiteSpace: "nowrap",
  width: "100%",
}))
