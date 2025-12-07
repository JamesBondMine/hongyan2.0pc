import { NetCallStatus } from "~/proto"
import { ReceiveUserInfo } from "~/services/java/biz-sdk/type"

import { ReactComponent as ErrorCallIcon } from "../assets/icon-error-call.svg"

import { ErrorCall } from "./ErrorCall"
import { LoadingCallStatus } from "./LoadingCallStatus"

/**
 * ParticipantStatusIndicator组件的Props。
 */
export type ParticipantStatusIndicatorProps = {
  participantsStatus?: NetCallStatus
}

/**
 * 根据参与者的通话状态显示状态指示器。
 * @param {ParticipantStatusIndicatorProps} props - 组件的props。
 *
 * @returns {React.ReactNode} 状态指示器组件。
 */
export const ParticipantStatusIndicator: React.FC<ParticipantStatusIndicatorProps> = ({ participantsStatus }) => {
  if (!participantsStatus) {
    return <LoadingCallStatus />
  }

  switch (participantsStatus) {
    // 待接通
    case NetCallStatus.WAITING_TO_CONNECT:
      return <LoadingCallStatus />
    // 取消
    case NetCallStatus.CANCELED:
      return <ErrorCall text="对方已取消" iconNode={<ErrorCallIcon />} />
    // 拒绝
    case NetCallStatus.REJECT:
      return <ErrorCall text="对方已拒绝" iconNode={<ErrorCallIcon />} />
    // 挂断
    case NetCallStatus.HANGUP:
      return <ErrorCall text="对方已挂断" iconNode={<ErrorCallIcon />} />
    // 通话中断
    case NetCallStatus.DROPPED_CALL:
      return <ErrorCall text="通话中断" iconNode={<ErrorCallIcon />} />

    default:
      return null
  }
}
