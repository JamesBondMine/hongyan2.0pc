import { styled } from "@mui/system"

export const CompanyWrapper = styled("div")({
  margin: "0 0 21px",
  padding: "0 10px",
  height: 40,
  backgroundColor: "#F6F8FA",
  borderRadius: 6,
  border: "1px solid #eaeaea",
  display: "flex",
  justifyContent: "space-between",
  alignItems: "center",
  fontSize: 14,
  boxSizing: "border-box",
})

export const CompanyList = styled("div")({
  flex: 1,
  position: "relative",
  paddingLeft: 11,
  "&::before": {
    content: '""',
    position: "absolute",
    left: 0,
    top: "50%",
    marginTop: -10,
    width: 4,
    height: 20,
    background: "#4791FF",
    borderRadius: 9,
  },
})
