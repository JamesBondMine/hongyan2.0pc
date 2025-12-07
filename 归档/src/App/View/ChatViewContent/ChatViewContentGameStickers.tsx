import { useEffect, useMemo, useRef, useState } from "react"

import { GameStickersMessage } from "~/entities"
import { messagesModule, updateMessage } from "~/StateManager"
import { Grid } from "~/system"

import { ReactComponent as GameClothIcon } from "./assets/game-cloth-icon.svg"
import { ReactComponent as GameDice1Icon } from "./assets/game-dice1-icon.svg"
import { ReactComponent as GameDice2Icon } from "./assets/game-dice2-icon.svg"
import { ReactComponent as GameDice3Icon } from "./assets/game-dice3-icon.svg"
import { ReactComponent as GameDice4AnimationIcon } from "./assets/game-dice4-animation-icon.svg"
import { ReactComponent as GameDice4Icon } from "./assets/game-dice4-icon.svg"
import { ReactComponent as GameDice5AnimationIcon } from "./assets/game-dice5-animation-icon.svg"
import { ReactComponent as GameDice5Icon } from "./assets/game-dice5-icon.svg"
import { ReactComponent as GameDice6AnimationIcon } from "./assets/game-dice6-animation-icon.svg"
import { ReactComponent as GameDice6Icon } from "./assets/game-dice6-icon.svg"
import { ReactComponent as GameScissorsIcon } from "./assets/game-scissors-icon.svg"
import { ReactComponent as GameStoneIcon } from "./assets/game-stone-icon.svg"

type Props = {
  message: GameStickersMessage
  isShowResult?: boolean // 只按照结果展示
}

type GameItemNode = {
  key: string
  icon: React.ReactNode
  animation?: React.ReactNode
  style?: React.CSSProperties
}

// stone = "石头"  scissors = "剪刀" cloth = "布" 结果 1: 石头 2: 剪刀 3: 布
const gameStoneScissorsClothItems: GameItemNode[] = [
  { key: "stone", icon: <GameStoneIcon />, style: { top: "14px" } },
  { key: "scissors", icon: <GameScissorsIcon />, style: { left: "-9px" } },
  { key: "cloth", icon: <GameClothIcon />, style: { top: "2px" } },
]

const diceStyle = { width: 70, height: 70 }
// 骰子
const gameDiceItems: GameItemNode[] = [
  {
    key: "1",
    icon: <GameDice1Icon {...diceStyle} />,
    animation: <GameDice4AnimationIcon {...diceStyle} />,
  },
  {
    key: "2",
    icon: <GameDice2Icon {...diceStyle} />,
    animation: <GameDice5AnimationIcon {...diceStyle} />,
  },
  {
    key: "3",
    icon: <GameDice3Icon {...diceStyle} />,
    animation: <GameDice6AnimationIcon {...diceStyle} />,
  },
  {
    key: "4",
    icon: <GameDice4Icon {...diceStyle} />,
    animation: <GameDice4AnimationIcon {...diceStyle} />,
  },
  {
    key: "5",
    icon: <GameDice5Icon {...diceStyle} />,
    animation: <GameDice5AnimationIcon {...diceStyle} />,
  },
  {
    key: "6",
    icon: <GameDice6Icon {...diceStyle} />,
    animation: <GameDice6AnimationIcon {...diceStyle} />,
  },
]

export function ChatViewContentGameStickers(props: Props) {
  const { message, isShowResult } = props
  const { body: gameStickersBody, inComingRead, gameStickersAnimationOver } = message
  const { type, result } = gameStickersBody
  const [gameResult, setGameResult] = useState<string>()

  const animationTimeOut = useRef<number>()

  // 渲染游戏表情
  const gameItems = useMemo(() => {
    if (type === 1) return gameStoneScissorsClothItems

    return gameDiceItems
  }, [type])

  // 动作初始化，根据已读未读，处理是否开启动画
  useEffect(() => {
    if (inComingRead || gameStickersAnimationOver || isShowResult) {
      clearAnimationTimeout()
    } else {
      animation()
      setTimeout(clearAnimationTimeout, 3000)
    }

    return () => {
      window.clearTimeout(animationTimeOut.current)
    }
  }, [type])

  // 结束动画，输出结果
  function clearAnimationTimeout() {
    window.clearTimeout(animationTimeOut.current)
    animationTimeOut.current = undefined

    const gameResultNum = Number(result)

    if (gameResultNum > 0) {
      setGameResult(gameItems[gameResultNum - 1]?.key)
    }

    if (!gameStickersAnimationOver) {
      messagesModule.dispatch(
        updateMessage({
          id: message.id,
          conversationId: message.conversationId,
          properties: {
            // ...message,
            gameStickersAnimationOver: true,
          },
        }),
      )
    }
  }

  // 开启动画
  function animation() {
    window.clearTimeout(animationTimeOut.current)
    const delay = type === 1 ? 300 : 100
    animationTimeOut.current = window.setTimeout(() => {
      setGameResult((prevState) => {
        const currentGameResultIndex = gameItems.findIndex((value) => value.key === prevState) + 1

        return gameItems[currentGameResultIndex === gameItems.length ? 0 : currentGameResultIndex].key
      })
      animation()
    }, delay)
  }

  return (
    <Grid sx={{ position: "relative", width: 70, height: 72 }}>
      {gameItems.map((item) => {
        return (
          <Grid
            key={item.key}
            sx={{
              position: "absolute",
              top: 0,
              left: 0,
              opacity: gameResult === item.key ? 1 : 0,
              // transition: "opacity 100ms cubic-bezier(0.29, 0.79, 0.43, 0.98) 0s",
              ...item.style,
            }}
          >
            {animationTimeOut.current !== undefined && item.animation ? item?.animation : item.icon}
          </Grid>
        )
      })}
    </Grid>
  )
}
