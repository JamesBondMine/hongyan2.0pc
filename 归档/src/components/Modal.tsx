import { useStopPropagation } from "~/hooks"
import { Grid, Popup, styled } from "~/system"

import { ReactComponent as AnticlockwiseIcon } from "./assets/AnticlockwiseIcon.svg"
import { ReactComponent as ClockwiseIcon } from "./assets/clockwiseIcon.svg"
import { ReactComponent as CloseIcon } from "./assets/icon-close.svg"
import { ReactComponent as ZoomInIcon } from "./assets/zoomInIcon.svg"
import { ReactComponent as ZoomOutIcon } from "./assets/zoomOutIcon.svg"
import { CreateElementAddToElement } from "./CreateElementAddToElement"

// Styled range input for scale control
const StyledRangeInput = styled("input")(({ theme }) => ({
  width: "100%",
  height: "4px",
  borderRadius: "2px",
  outline: "none",
  appearance: "none",
  WebkitAppearance: "none",
  background: "rgba(255, 255, 255, 0.3)",
  cursor: "pointer",
  "&::-webkit-slider-thumb": {
    appearance: "none",
    WebkitAppearance: "none",
    width: "16px",
    height: "16px",
    borderRadius: "50%",
    background: "#ffffff",
    cursor: "pointer",
    "&:hover": {
      background: "#f0f0f0",
    },
  },
  "&::-moz-range-thumb": {
    width: "16px",
    height: "16px",
    borderRadius: "50%",
    background: "#ffffff",
    border: "none",
    cursor: "pointer",
    "&:hover": {
      background: "#f0f0f0",
    },
  },
}))

/**
 * 模态对话框属性，可传入 Popup 的属性
 */
export type ModalProps = {
  // 关闭回调
  onClose?: (e: React.MouseEvent<HTMLDivElement>) => void
  onZoomIn?(e: React.MouseEvent<HTMLDivElement>): void
  onZoomOut?(e: React.MouseEvent<HTMLDivElement>): void
  onAnticlockwise?(e: React.MouseEvent<HTMLDivElement>): void
  onClockwise?(e: React.MouseEvent<HTMLDivElement>): void
  // 缩放滑动条
  scale?: number
  onScaleChange?: (value: number) => void
  minScale?: number
  maxScale?: number
  // 阻止点击透传
  stopPropagation?: boolean
  type?: string
  addBody?: boolean
} & React.ComponentProps<typeof Popup>

/**
 * 模态对话框
 *
 * @param props 模态对话框属性
 * @returns 模态对话框节点
 */
export const Modal: React.FC<ModalProps> = ({
  children,
  onClose,
  onZoomIn,
  onZoomOut,
  onAnticlockwise,
  onClockwise,
  scale,
  onScaleChange,
  minScale = 0.5,
  maxScale = 10,
  stopPropagation = true,
  zIndex,
  type = undefined,
  addBody = false,
  ...popupProps
}) => {
  const withstopPropagation = useStopPropagation()
  const onClick = stopPropagation ? withstopPropagation : undefined

  const ContainerElement = addBody ? CreateElementAddToElement : Grid

  return (
    <ContainerElement
      position="fixed"
      left={0}
      top={0}
      width="100vw"
      height="100vh"
      zIndex={zIndex || 200}
      onClick={onClick}
      bgcolor="modal.backgroundBackdrop"
    >
      <Popup
        className="zero-modal"
        display="block"
        bgcolor="common.background"
        color="text.foreground"
        borderRadius={8}
        maxWidth={"90%"}
        {...popupProps}
      >
        {children}
      </Popup>
      {onClose && (
        <Grid
          position="absolute"
          top={type === "childModal" ? 60 : 20}
          right={20}
          sx={{ cursor: "pointer" }}
          onClick={onClose}
        >
          <CloseIcon />
        </Grid>
      )}
      {(onAnticlockwise || onClockwise || onZoomIn || onZoomOut || onScaleChange) && (
        <Grid
          sx={{
            position: "fixed",
            bottom: 0,
            left: 0,
            zIndex: 260,
            height: 60,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            width: "100vw",
            gap: "10px",
          }}
        >
          {onAnticlockwise && (
            <Grid sx={{ margin: "10px" }} onClick={onAnticlockwise}>
              <AnticlockwiseIcon />
            </Grid>
          )}
          {onClockwise && (
            <Grid sx={{ margin: "10px" }} onClick={onClockwise}>
              <ClockwiseIcon />
            </Grid>
          )}
          {onZoomIn && (
            <Grid sx={{ margin: "10px" }} onClick={onZoomIn}>
              <ZoomInIcon />
            </Grid>
          )}
          {onZoomOut && (
            <Grid sx={{ padding: "10px" }} onClick={onZoomOut}>
              <ZoomOutIcon />
            </Grid>
          )}
          {onScaleChange && scale !== undefined && (
            <Grid
              sx={{
                display: "flex",
                alignItems: "center",
                flexDirection: "column",
                width: "200px",
                padding: "0 20px",
                gap: "4px",
              }}
              onClick={(e) => e.stopPropagation()}
            >
              <StyledRangeInput
                type="range"
                value={scale}
                onChange={(e) => onScaleChange(parseFloat(e.target.value))}
                min={minScale}
                max={maxScale}
                step={0.1}
              />
            </Grid>
          )}
        </Grid>
      )}
    </ContainerElement>
  )
}
