import { styled } from "@mui/system"
import React from "react"

import LoadingImage from "~/components/assets/image-uploading.svg"

// loading 加载
const LoadingStyled = styled("div")(
  () => `
    position: absolute;
    z-index: 9;
    background: rgba(0, 0, 0, .8);
    width: 100%;
    height: 100%;
    top: 0;
    left: 0;
    margin: auto;
    display: flex;
    justify-content: center;
    align-items: center;
   `,
)

const LoadingImgStyled = styled("img")(
  () => `
    @keyframes rote360 {
      from{}
      to{
      transform: rotate(360deg);
      }
    }
    width: 50px;
    height: 50px;
    transition: transform 1s linear;
    animation-play-state: running;
    animation: rote360 1s linear infinite;
  `,
)

// loading 加载
export const ShowLoading: React.FC = () => {
  return (
    <LoadingStyled>
      <LoadingImgStyled src={LoadingImage} />
    </LoadingStyled>
  )
}
