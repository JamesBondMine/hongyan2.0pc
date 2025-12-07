import { useToggle } from "ahooks"
import { useContext, useEffect, useRef } from "react"
import Storage from "store"

import { OssStorage } from "~/constant"
import { MessageDirectionType, VoiceMessageType } from "~/entities"
import { useMultipleSelectVisible } from "~/hooks"
import { ConversationContext } from "~/Provider/ConversationProvider"
import { Grid, MusicalFireBox, MusicBox } from "~/system"
import { useTheme } from "~/theme"
import { voiceMessageFragmentGridProps } from "~/utils"
import { OnContextMenuType } from "~/utils/types"

import { ReactComponent as AudioPlayIcon } from "./assets/icon-play-audio.svg"
import { ReactComponent as AudioStop } from "./assets/icon-stop-audio.svg"

type TVoiceMessageFragmentProps = {
  message: VoiceMessageType
  onContextMenu: OnContextMenuType
  direction: MessageDirectionType
  // 上色模式
  colorMode?: "fill" | "stroke"
  index: number
}

// 播放音频文件
export const VoiceMessageFragment: React.FC<TVoiceMessageFragmentProps> = ({
  message,
  direction,
  colorMode = "fill",
  onContextMenu,
  index,
}) => {
  const { currentIndex, setCurrentIndex } = useContext(ConversationContext)
  const [isPlaying, { toggle: onPlayAudio }] = useToggle()
  const audioRef = useRef<HTMLAudioElement>(null)
  const multipleSelectVisible = useMultipleSelectVisible()
  const selectVisable = () => {
    !multipleSelectVisible && onPlayAudio()
    setCurrentIndex?.(index)
  }
  const { theme } = useTheme()
  const { audioPlayIcon: incomingAudioPlayIcon, musicalFirrBackground: incomingMusicalFirrBackground } =
    theme.palette.incomingVoiceMessageFragment
  const { audioPlayIcon: outgoingAudioPlayIcon, musicalFirrBackground: outgoingMusicalFirrBackground } =
    theme.palette.outgoingVoiceMessageFragment

  useEffect(() => {
    if (audioRef.current) {
      isPlaying ? audioRef.current.play() : audioRef.current.pause()
    }
  }, [isPlaying])

  const handleAudioPath = () => {
    const originPath = message.body.name

    if (!originPath || originPath.startsWith("http")) return originPath

    // 根据图片那边这样处理存储设置为系统存储
    const { http } = Storage.get(OssStorage.HTTP_NETWORK) ?? {}

    if (http) return `${http}${originPath}`

    return originPath
  }

  const isDirectionIncoming = direction === "INCOMING"

  return (
    <>
      <Grid
        container
        alignItems="center"
        flexDirection={isDirectionIncoming ? "row" : "row-reverse"}
        px={12}
        py={9}
        gap={8}
        borderRadius={4}
        onClick={selectVisable}
        onContextMenu={onContextMenu}
        {...voiceMessageFragmentGridProps(direction)}
        sx={{
          cursor: "pointer",
          "& svg *": {
            [colorMode]: isDirectionIncoming ? `${incomingAudioPlayIcon}` : `${outgoingAudioPlayIcon}`,
          },
        }}
      >
        {currentIndex === index && isPlaying ? <AudioStop /> : <AudioPlayIcon />}
        <MusicBox>
          {[...Array(12)].map((_, i) => (
            <MusicalFireBox
              key={i}
              className={`musical-${i}`}
              backgroundColor={
                isDirectionIncoming ? `${incomingMusicalFirrBackground}` : `${outgoingMusicalFirrBackground}`
              }
              animate={`${currentIndex === index && isPlaying}`}
            />
          ))}
        </MusicBox>
        <audio ref={audioRef} onEnded={onPlayAudio}>
          <source src={handleAudioPath()} type="audio/mp3" />
        </audio>
        <Grid color={voiceMessageFragmentGridProps(direction).color}>{message.body.length}s</Grid>
      </Grid>
    </>
  )
}
