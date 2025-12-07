import { styled } from "@mui/system"

import { Button as GenericButton } from "~/components"

export const LoginContainer = styled("div")({
  width: "100%",
  minHeight: "100vh",
  padding: "0 21px",
  boxSizing: "border-box",
  position: "relative",
  background:
    "linear-gradient(194.22deg, #E7EFFC -2.73%, rgba(255, 255, 255, 0) 81.31%),linear-gradient(203.44deg, #F3D3D3 21.66%, #F1EAD8 41.43%, #F7F7FF 66.38%, #F9F4FF 109.38%)",
})

export const Button = styled(GenericButton)({
  width: "100%",
  height: 40,
  borderRadius: 20,
  background: "#4791FF",
  "&::disabled": {
    background: "#4791FF80",
  },
})

export const Input = styled("input")({
  width: "100%",
  fontSize: 12,
  color: "#333",
  outline: "none",
  appearance: "none",
  "&::placeholder": {
    color: "#BCBDC2",
  },
})

export const InputBox = styled("div")({
  boxSizing: "border-box",
  display: "flex",
  alignItems: "center",
  height: 40,
  borderRadius: 20,
  border: "1px solid #d9d9d9",
  backgroundColor: "#fff",
  padding: "0 15px",
  "&:hover": {
    borderColor: "#4791FF",
  },
  "&:focus": {
    borderColor: "#4791FF",
  },
})

export const SelectOption = styled("div")<{ isSelect: boolean }>(({ isSelect }) => ({
  paddingBottom: 5,
  display: "inline-flex",
  position: "relative",
  marginRight: 20,
  cursor: "pointer",
  color: isSelect ? "#4791FF" : "#999",
  fontWeight: isSelect ? 600 : 400,
  "&::before": {
    content: '""',
    display: isSelect ? "block" : "none",
    position: "absolute",
    bottom: 0,
    left: "50%",
    width: 16,
    marginLeft: -8,
    height: 2,
    background: "#4791FF",
    borderRadius: 1.5,
  },
}))
