import { ReactNode } from "react"

import { Grid } from "~/system"

type OperationButtonProps = {
  children: ReactNode
  btnRef?: React.RefObject<HTMLDivElement>
  onClick: () => void
}
export const OperationButton: React.FC<OperationButtonProps> = ({ children, onClick, btnRef }) => {
  return (
    <Grid
      borderRadius={6}
      component="div"
      sx={{
        color: "linkContainer.icon.color",
        cursor: "pointer",
        bgcolor: "linkContainer.icon.bgcolor",
        ":hover": {
          color: "linkContainer.icon.activeColor",
          bgcolor: "linkContainer.icon.activeBgcolor",
        },
      }}
      ref={btnRef}
      mx={0}
      px={5}
      height={24}
      container
      alignItems={"center"}
      width={24}
      justifyContent={"center"}
      onClick={onClick}
    >
      {children}
    </Grid>
  )
}
