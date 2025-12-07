import { t } from "i18next"
import { MutableRefObject, useMemo, useState } from "react"

import { MessagePreCheckDialog } from "~/App/Popup/MessagePreCheckDialog"
import { MessagePreCheckDialogInfo } from "~/App/Popup/MessagePreCheckDialogInfo"
import { User } from "~/entities/user"
import { MessageForPreCheckRes } from "~/services/java/biz-sdk/MessageService"

type WarnModalProps = {
  open: boolean
  goSend: () => void
  onCancel: () => void
  preCheckInfoRef: MutableRefObject<MessageForPreCheckRes[]>
  limitTimeUsersRef: MutableRefObject<User[]>
  isBtnDisabled: boolean
}
// 告警提示弹窗，告警内容弹窗
const WarnModal = (props: WarnModalProps) => {
  const { open, goSend, onCancel, preCheckInfoRef, limitTimeUsersRef, isBtnDisabled } = props
  const [detailsOpen, setDetailsOpen] = useState(false)

  const messagePreCheckInfo = useMemo(() => {
    if (!detailsOpen) return []

    return onCombineNoPassMembers(preCheckInfoRef.current, limitTimeUsersRef.current, t("发送间隔提示"))
  }, [detailsOpen])

  return (
    <>
      {open && (
        <MessagePreCheckDialog
          onClose={onCancel}
          goSend={goSend}
          goException={() => setDetailsOpen(true)}
          isBtnDisabled={isBtnDisabled}
        />
      )}
      {detailsOpen && (
        <MessagePreCheckDialogInfo onClose={() => setDetailsOpen(false)} messagePreCheckInfo={messagePreCheckInfo} />
      )}
    </>
  )
}

export default WarnModal

// 合并后台检查不通过的数据和还在发送时间限制范围内的数据
const onCombineNoPassMembers = (
  preCheckData: MessageForPreCheckRes[],
  intervalLimitData: User[] | undefined,
  intervalLimitText: string,
) => {
  const preCheckObj: Record<string, true> = {}
  const intervalLimitArr: Array<MessageForPreCheckRes> = []

  preCheckData.forEach((x) => {
    preCheckObj[x.dialogInfo.dialogId] = true
  })

  intervalLimitData?.forEach((y) => {
    if (!preCheckObj[y.id!]) {
      intervalLimitArr.push({
        dialogInfo: {
          avatar: y.avatar!,
          dialogId: y.id!,
          dialogType: y.type === "GROUP" ? 1 : 0,
          nickname: y.nickname,
        },
        exceptionInfo: {
          code: 123456, // 随便定义的，为了与preCheckMembers保持相同的ts类型
          codeMsg: intervalLimitText,
          message: intervalLimitText,
        },
      })
    }
  })

  return preCheckData.concat(intervalLimitArr)
}
