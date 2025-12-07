import React, { useMemo } from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as Loading } from "~/App/Login/CorporateNumber/assets/loading.svg"
import { IconButton } from "~/components"
import { ALL_MEMBERS_ID } from "~/components/MessageTextArea/util"
import { emojis, emojiToIcon } from "~/data"
import { useTranslationMessage } from "~/hooks"
import { session } from "~/session"
import { Box, Grid } from "~/system"
import { addLinkStyle, renderTextMessageContent, replaceEmojiMark } from "~/utils"
import { htmlEscape } from "~/utils/common"

import { ReactComponent as CycleIcon } from "./assets/icon-cycle.svg"
type Props = {
  message: any
  isReceive: boolean
}

type Seg = { type: "text"; value: string } | { type: "emoji"; raw: string }

const EMOJI_RE = /\[([^\]\n]{1,40})\]/g

// 如果 emojis 是全局常量/prop，确保此处可访问
const emojiSet = new Set(emojis)

export function ChatViewContentText(props: Props) {
  const { message, isReceive } = props

  const {
    body: { content, atRecord, translate },
    type,
    id: messageId,
  } = message
  const { translationMessage, onTranslate } = useTranslationMessage(messageId, message.conversationId)
  const { t } = useTranslation()

  const translateContentNodes = useMemo(() => {
    // 当此消息本地没有翻译，且消息体中有翻译时，显示翻译，在配置过发送翻译，且，自己使用群发助手发送消息时，会出现此现象,
    if (translationMessage === undefined && translate && !isReceive) {
      return (
        <Grid
          className="translate"
          sx={{
            borderTop: "1px  solid",
            borderColor: `messageContent.translateBorderColor`,
          }}
        >
          {renderText(translate)}
        </Grid>
      )
    }

    if (!translationMessage?.showStatus) {
      return null
    }

    const { loading, errorStatus, showStatus, translateContent, isAutomaticTranslation } = translationMessage
    let translationNodes: React.ReactNode

    if (loading) {
      translationNodes = <Loading width={22} height={22} style={{ marginTop: "12px" }} />
    } else if (errorStatus || (!translateContent && showStatus)) {
      const isSenderWithAutoTranslation = session.userId === message.fromUserId && isAutomaticTranslation

      translationNodes = (
        <Grid
          sx={{
            cursor: `${isSenderWithAutoTranslation ? "text" : "pointer"}`,
            color: !isReceive ? "#fff" : "#4791FF",
          }}
          onClick={isSenderWithAutoTranslation ? undefined : onClickTranslate}
          display={"flex"}
        >
          <IconButton iconNode={<CycleIcon color={!isReceive ? "#fff" : "#4791FF"} />} />
          {t("翻译失败")}
        </Grid>
      )
    } else {
      translationNodes = renderText(translateContent)
    }

    return (
      <Grid
        className="translate"
        sx={{
          borderTop: "1px  solid",
          borderColor: `messageContent.translateBorderColor`,
        }}
      >
        {translationNodes}
      </Grid>
    )
  }, [translationMessage])

  const originalText = useMemo(() => {
    let text = content

    if (isReceive) {
      text = translate || content
    }

    // console.log("text", text)

    text = htmlEscape(text)

    return renderText(text)
  }, [translationMessage, content, isReceive])

  function renderText(content: string) {
    if (type === "AT") {
      return renderTextMessageContent({
        content,
        atRecord,
        atMapper: (userId, nickname, index) => (
          <Box component={"span"} mr={5} key={userId + String(index)}>
            <em key={userId}>@{userId == ALL_MEMBERS_ID ? t("所有人") : nickname} </em>
          </Box>
        ),
        plainMapper,
      })
    }

    return renderTextMessageContent({
      content,
      atRecord: {},
      plainMapper,
    })
  }

  // function plainMapper(plain: string, index: number) {
  //   //添加网址样式
  //   const plain1 = addLinkStyle(plain)

  //   console.log(" replaceEmojiMark(plain1)", replaceEmojiMark(plain1))

  //   // 需要显示全部空格，所以使用HTML方式渲染
  //   return <Box component={"span"} key={index} dangerouslySetInnerHTML={{ __html: replaceEmojiMark(plain1) }} />
  // }

  function tokenizeEmoji(text: string): Seg[] {
    const segs: Seg[] = []
    let last = 0

    for (const m of text.matchAll(EMOJI_RE)) {
      const raw = m[0]
      const idx = m.index ?? 0

      if (idx > last) segs.push({ type: "text", value: text.slice(last, idx) })

      if (emojiSet.has(raw)) {
        segs.push({ type: "emoji", raw })
      } else {
        segs.push({ type: "text", value: raw })
      }

      last = idx + raw.length
    }

    if (last < text.length) segs.push({ type: "text", value: text.slice(last) })

    return segs
  }

  function plainMapper(plain: string, index: number) {
    const segs = tokenizeEmoji(plain ?? "")

    return (
      <Box component="span" key={index} sx={{ whiteSpace: "pre-wrap", wordBreak: "break-word" }}>
        {segs.map((seg, i) =>
          seg.type === "emoji" ? (
            <img
              key={`e-${index}-${i}`}
              height={20}
              style={{ verticalAlign: "middle" }}
              src={emojiToIcon(seg.raw)}
              alt={seg.raw}
            />
          ) : (
            <span key={`t-${index}-${i}`} dangerouslySetInnerHTML={{ __html: addLinkStyle(seg.value) }} />
          ),
        )}
      </Box>
    )
  }

  async function onClickTranslate() {
    try {
      await onTranslate(message)
    } catch (error: any) {
      console.log(error)
    }
  }

  return (
    <Grid>
      <Grid>{originalText}</Grid>
      {translateContentNodes}
    </Grid>
  )
}
