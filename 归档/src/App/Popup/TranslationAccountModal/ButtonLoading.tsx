import { styled } from "@mui/system"

import LoadingImage from "~/App/Login/CorporateNumber/assets/loading.svg"

export const ButtonLoading: React.FC = () => {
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
      width: 80px;
      height: 80px;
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
