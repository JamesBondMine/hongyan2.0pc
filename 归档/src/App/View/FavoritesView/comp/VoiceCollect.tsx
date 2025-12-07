import { useToggle } from "ahooks"
import { useEffect, useRef } from "react"

import type { VoiceMessageType } from "~/entities"
import { useMultipleSelectVisible } from "~/hooks"
import { Grid, MusicBox, MusicalFireBox } from "~/system"
import { useTheme } from "~/theme"

import { ReactComponent as AudioPlayIcon } from "../../ChatViewContent/assets/icon-play-audio.svg"

type VoiceCollectProps = {
  message: VoiceMessageType
  // 上色模式
  colorMode?: "fill" | "stroke"
}

// 音频文件收藏
export const VoiceCollect: React.FC<VoiceCollectProps> = ({ message, colorMode = "fill" }) => {
  const [isPlaying, { toggle: onPlayAudio }] = useToggle()
  const audioRef = useRef<HTMLAudioElement>(null)
  const multipleSelectVisible = useMultipleSelectVisible()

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

  const isDirectionIncoming = true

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
        border={0.5}
        borderColor="fileMessageFragment.borderColor"
        onClick={multipleSelectVisible ? undefined : onPlayAudio}
        sx={{
          cursor: "pointer",
          "& svg *": {
            [colorMode]: isDirectionIncoming ? `${incomingAudioPlayIcon}` : `${outgoingAudioPlayIcon}`,
          },
        }}
      >
        <AudioPlayIcon />
        <MusicBox>
          {[...Array(12)].map((_, index) => (
            <MusicalFireBox
              key={index}
              className={`musical-${index}`}
              backgroundColor={
                isDirectionIncoming ? `${incomingMusicalFirrBackground}` : `${outgoingMusicalFirrBackground}`
              }
              animate={isPlaying ? "true" : "false"}
            />
          ))}
        </MusicBox>
        <audio ref={audioRef} onEnded={onPlayAudio}>
          <source src={message.body.name} type="audio/mpeg" />
        </audio>
        <Grid>{message.body.length}s</Grid>
      </Grid>
    </>
  )
}
