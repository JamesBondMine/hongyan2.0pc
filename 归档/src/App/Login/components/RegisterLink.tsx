import type { FC, ReactNode, CSSProperties } from "react"
import { Link } from "react-router-dom"

import { Box } from "~/system"

interface RegisterLinkProps {
  to: string
  iconNode: ReactNode
  title: string
  subTitle: string
  style?: CSSProperties
}

const RegisterLink: FC<RegisterLinkProps> = ({ to, iconNode, title, subTitle, style }) => {
  return (
    <Link
      to={to}
      style={{
        display: "flex",
        alignItems: "center",
        padding: "0 15px",
        height: 75,
        borderRadius: 14,
        border: "1px solid #dfdfdf",
        backgroundColor: "#fff",
        boxSizing: "border-box",
        marginBottom: 20,
        ...style,
      }}
    >
      <Box
        sx={{
          backgroundColor: "#4791FF",
          height: 44,
          width: 44,
          borderRadius: 14,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          marginRight: 10,
        }}
      >
        {iconNode}
      </Box>
      <Box>
        <Box sx={{ fontSize: 16, fontWeight: 500, color: "#333", marginBottom: 3 }}>{title}</Box>
        <Box sx={{ fontSize: 14, fontWeight: 400, color: "#999" }}>{subTitle}</Box>
      </Box>
    </Link>
  )
}

export default RegisterLink
