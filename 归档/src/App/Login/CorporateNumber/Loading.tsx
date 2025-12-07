import { styled } from "@mui/system"

import LoadingImage from "./assets/loading.svg"

export const Loading: React.FC = () => {
  const Loading = styled("div")(
    () => `
      position: fixed;
      z-index: 10000;
      background:rgba(255,255,255,.5);
      width: 100%;
      height: 100%;
      top:0;
      left:0;
      margin:auto;
      display:flex;
      justify-content: center;
      align-items: center;
      `,
  )
  const LoadingImg = styled("img")(
    () => `
      @keyframes rote360 {
        from{}
        to{
        transform: rotate(360deg);
        }
      }
      position: fixed;
      width: 50px;
      height: 50px;
      transition:transform 1s linear;
      animation-play-state:running;
      animation: rote360 1s linear infinite;
  `,
  )

  return (
    <>
      <Loading>
        <LoadingImg src={LoadingImage} />
      </Loading>
    </>
  )
}
