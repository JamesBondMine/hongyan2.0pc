import { type CSSProperties, type FC } from "react"
import { useNavigate } from "react-router"

import { Box } from "~/system"

import { ReactComponent as ArrowInputIcon } from "../assets/bottom.svg"

interface BackButtonProps {
  sx?: CSSProperties
  onClick?: () => void
}

const BackButton: FC<BackButtonProps> = ({ sx, onClick }) => {
  const navigate = useNavigate()

  const onClickBack = () => {
    if (onClick) {
      onClick()
    } else {
      navigate(-1)
    }
  }

  return (
    <Box mt={52} sx={sx}>
      <Box
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          border: "1px solid #dfdfdf",
          height: 30,
          width: 30,
          borderRadius: 8,
          cursor: "pointer",
        }}
        onClick={onClickBack}
      >
        <ArrowInputIcon style={{ width: 14, height: 14, color: "#4791FF", transform: "rotate(90deg)" }} />
      </Box>
    </Box>
  )
}

export default BackButton
