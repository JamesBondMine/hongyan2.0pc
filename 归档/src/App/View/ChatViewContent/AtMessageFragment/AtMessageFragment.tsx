import React from "react"
import { useTranslation } from "react-i18next"

import { ALL_MEMBERS_ID } from "~/components/MessageTextArea/util"
import { AtMessage } from "~/proto/im_message"
import { Box, Grid } from "~/system"
import { generateATBody } from "~/thunks/messages/utils"
import { renderTextMessageContent, replaceEmojiMark } from "~/utils"
import { htmlEscape } from "~/utils/common"

export type AtMessageFragmentProps = {
  atMessage: AtMessage
  nick: string
}
export const AtMessageFragment: React.FC<AtMessageFragmentProps> = ({ atMessage, nick }) => {
  const { t } = useTranslation()
  const body = generateATBody(atMessage)

  if (!body) return null

  const { atRecord, content, translate } = body

  let contentText = translate || content

  if (contentText) {
    contentText = htmlEscape(contentText)
  }

  const contentNodes = renderTextMessageContent({
    content: contentText,
    atRecord,
    atMapper: (userId, nickname) => (
      <Grid mr={5}>
        <em key={userId}>@{userId == ALL_MEMBERS_ID ? t("所有人") : nickname}</em>
      </Grid>
    ),
    plainMapper: (plain, index) => <Box key={index} dangerouslySetInnerHTML={{ __html: replaceEmojiMark(plain) }} />, // 需要显示全部空格，所以使用HTML方式渲染
  })

  return (
    <Grid container>
      {nick ? `${nick}:` : ""} {contentNodes}
    </Grid>
  )
}
