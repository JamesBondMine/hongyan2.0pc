import { last } from "lodash"
import React, { useEffect, useState } from "react"
import Storage from "store"

import { receivedData } from "~/App/Popup/ChildModal"
import { Message } from "~/entities"
import { IMChatMessage } from "~/proto/im_message"
import { Grid } from "~/system"
import { createChildWindows } from "~/utils"

import { MessageRecordItem } from "./MessageRecordItem"

type ForwardMessageRecordModalProps = {
  messageList: IMChatMessage[]
  modalTitle: string
  title: string
  handleClose: () => void
  handlePreviewMedia: (message: Message) => void
  setVisible: (flag: boolean) => void
  multipleDeepLength: number
}
export const ForwardMessageRecordModal: React.FC<ForwardMessageRecordModalProps> = ({
  messageList,
  modalTitle,
  title,
  handlePreviewMedia,
  setVisible,
}) => {
  const [forwardMessageData, setForwardMessageData] = useState<IMChatMessage[][]>([])
  // const updateMultipleDeepLength = useUpdateMultipleDeepLength()
  // const multipleDeepLength = useMultipleDeepLength()
  const onMessageNext = (msg: IMChatMessage[], title: string, item: IMChatMessage) => {
    // setForwardMessageData((pre) => [...pre, msg])
    const receivedData: receivedData = Storage.get("MESSAGE")
    // 打开子窗口
    createChildWindows({
      url: receivedData.loadUrl,
      currentUserId: receivedData.currentUserId,
      modalTitle,
      title,
      uniqueId: receivedData.id,
      msgId: item.msgId,
      messageList: msg,
      deepLength: receivedData.deepLength + 1,
      isChild: true,
    })
  }
  // const handleMessageBack = () => {
  //   setForwardMessageData((pre) => {
  //     return pre.slice(0, -1)
  //   })
  //   updateMultipleDeepLength(multipleDeepLength - 1)
  // }

  useEffect(() => {
    setForwardMessageData([messageList])
  }, [messageList])

  return (
    <Grid
      className="zero-forward-message-record-modal"
      flexGrow={1}
      overflow={"auto"}
      onClick={(e) => e.stopPropagation()}
      p={20}
      pb={40}
      boxSizing="border-box"
      bgcolor={"forwardMessageRecordModal.bgcolor"}
      container
      sx={{
        "&::-webkit-scrollbar": {
          width: 10,
        },
        "&::-webkit-scrollbar-thumb": {
          bgcolor: "scrollbar.backgroundThumb",
          borderRadius: 10,
        },
      }}
    >
      <Grid width={500}>
        <Grid color={"forwardMessageRecordModal.title.color"} typography={"title"}>
          {title}
        </Grid>
        <Grid>
          {last(forwardMessageData)?.map((item, index) => {
            return (
              <MessageRecordItem
                key={index}
                index={index}
                imChatMessage={item}
                handlePreviewMedia={handlePreviewMedia}
                setVisible={setVisible}
                handleMessageNext={(messageList, title) => onMessageNext(messageList, title, item)}
              />
            )
          })}
        </Grid>
      </Grid>
    </Grid>
  )
}
