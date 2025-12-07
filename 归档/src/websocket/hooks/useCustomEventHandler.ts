import { useCallback } from "react"

import {
  CallRole,
  CustomEvent,
  GroupCallAction,
  GroupCallParticipantStatus,
  PhoneCallCustomEvent,
  PhoneCallState,
} from "~/proto"
import { phone } from "~/services"
import { session } from "~/session"
import { groupCallSlice, phoneCallSlice, useAppDispatch } from "~/store"

// 处理发起方事件
const useHandlePhoneCallInitiatorEvent = () => {
  const dispatch = useAppDispatch()

  return useCallback(
    async (event: PhoneCallCustomEvent) => {
      const { state } = event.event

      // 请求等待中
      if (state === PhoneCallState.waiting) {
        const { mode, hash, to_id } = event.event
        dispatch(phoneCallSlice.actions.setRole(CallRole.initiator))
        dispatch(phoneCallSlice.actions.setMode(mode))
        dispatch(phoneCallSlice.actions.setHash(hash))
        dispatch(phoneCallSlice.actions.setFriendUserId(to_id))
        dispatch(phoneCallSlice.actions.setShowCallDialog(true))
      }

      // 请求被接听
      if (state === PhoneCallState.accept) {
        const { connection } = await phone.confirmCall(event.event.hash)
        dispatch(phoneCallSlice.actions.setConnection(connection))
      }
    },
    [dispatch],
  )
}

// 处理被叫方事件
const useHandlePhoneCallTargetEvent = () => {
  const dispatch = useAppDispatch()

  return useCallback(
    async (event: PhoneCallCustomEvent) => {
      const { state } = event.event

      // 收到请求
      if (state === PhoneCallState.request) {
        const { mode, hash, from_id } = event.event
        await phone.receiveCall(hash)
        dispatch(phoneCallSlice.actions.setRole(CallRole.target))
        dispatch(phoneCallSlice.actions.setMode(mode))
        dispatch(phoneCallSlice.actions.setHash(hash))
        dispatch(phoneCallSlice.actions.setFriendUserId(from_id))
        dispatch(phoneCallSlice.actions.setShowInvitationDialog(true))
      }

      // 确认通话
      if (state === PhoneCallState.confirm) {
        dispatch(phoneCallSlice.actions.setConnection(event.event.connection))
        dispatch(phoneCallSlice.actions.setShowCallDialog(true))
      }
    },
    [dispatch],
  )
}

/**
 * 返回自定义事件 handler
 *
 * @returns 自定义事件 handler
 */
export const useCustomEventHandler = () => {
  const dispatch = useAppDispatch()

  const handlePhoneCallTargetEvent = useHandlePhoneCallTargetEvent()
  const handlePhoneCallInitiatorEvent = useHandlePhoneCallInitiatorEvent()

  const handleCustomEvent = useCallback(
    async (customEvent: CustomEvent) => {
      const { type } = customEvent

      // 单聊音视频
      if (type === "CUSTOM_PHONE_CALL") {
        const { state, to_id } = customEvent.event

        // 设置通话状态
        dispatch(phoneCallSlice.actions.setCallState(state))

        // 当前通话人身份
        const phoneCallRole = to_id === session.userId ? CallRole.target : CallRole.initiator

        if (phoneCallRole === CallRole.initiator) {
          handlePhoneCallInitiatorEvent(customEvent)
        } else {
          handlePhoneCallTargetEvent(customEvent)
        }

        // 处理挂断
        if (state === PhoneCallState.discard) {
          dispatch(phoneCallSlice.actions.setShowCallDialog(false))
          dispatch(phoneCallSlice.actions.setShowInvitationDialog(false))
          dispatch(phoneCallSlice.actions.cleanup())
        }
      }

      // 群聊音视频
      if (type === "CUSTOM_GROUP_CALL") {
        const { action } = customEvent.event

        // 设置通话动作
        dispatch(groupCallSlice.actions.setAction(action))

        // 成员收到请求
        if (action === GroupCallAction.request) {
          const { mode, hash, participants, args } = customEvent.event
          dispatch(groupCallSlice.actions.setInitiatorId(args[0]))
          dispatch(groupCallSlice.actions.setMode(mode))
          dispatch(groupCallSlice.actions.setHash(hash))
          dispatch(groupCallSlice.actions.setRole(CallRole.target))
          dispatch(groupCallSlice.actions.setParticipants(participants))
          dispatch(groupCallSlice.actions.setShowInvitationDialog(true))
        }

        // 成员加入
        if (action === GroupCallAction.join) {
          const { stage, args } = customEvent.event
          dispatch(groupCallSlice.actions.setStage(stage))
          dispatch(
            groupCallSlice.actions.updateParticipantStatus({ id: args[0], status: GroupCallParticipantStatus.joined }),
          )
        }

        // 成员离开
        if (action === GroupCallAction.leave) {
          const { args } = customEvent.event
          dispatch(
            groupCallSlice.actions.updateParticipantStatus({ id: args[0], status: GroupCallParticipantStatus.leaved }),
          )
        }

        // 成员挂断
        if (action === GroupCallAction.discard) {
          dispatch(groupCallSlice.actions.setShowCallDialog(false))
          dispatch(groupCallSlice.actions.setShowInvitationDialog(false))
          dispatch(groupCallSlice.actions.cleanup())
        }
      }
    },
    [dispatch, handlePhoneCallInitiatorEvent, handlePhoneCallTargetEvent],
  )

  return { handleCustomEvent }
}
