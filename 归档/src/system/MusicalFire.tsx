import { Box, keyframes, styled } from "@mui/system"

const jump = keyframes({
  "10%": { height: "20%" },
  "20%": { height: "50%", backgroundPosition: "-100% 0" },
  "40%": { height: "30%" },
  "60%": { height: "25%" },
  "80%": { height: "0" },
  "100%": { height: "50%" },
})

export const MusicBox = styled("div")({
  height: "20px",
  display: "flex",
  transform: "rotate(180deg)",
  gap: 5,
})

export const MusicalFireBox = styled(Box)<{ animate: "true" | "false"; backgroundColor: string }>(
  ({ animate, backgroundColor }) => ({
    height: "20px",
    flex: "none",
    width: "2px",
    backgroundColor,
    backgroundSize: "500%",
    animation: animate === "true" ? `${jump} .3s linear 0s infinite alternate` : "none",
    "&:nth-of-type(2n)": {
      height: "20%",
      animationDuration: animate === "true" ? "1.5s" : "none",
      backgroundPosition: "100% 25%",
    },
    "&:nth-of-type(3n)": {
      height: "50%",
      animationDuration: animate === "true" ? "1.8s" : "none",
      backgroundPosition: "-200% 0",
    },
    "&:nth-of-type(5n)": {
      height: "30%",
      animationDuration: animate === "true" ? "2.1s" : "none",
      backgroundPosition: "-100% 100%",
    },
  }),
)
