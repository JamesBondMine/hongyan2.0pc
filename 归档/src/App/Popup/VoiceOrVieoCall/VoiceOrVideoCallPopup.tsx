import { LiveKitRoom } from "@livekit/components-react"
import { EntityId } from "@reduxjs/toolkit"

import { CallInvitationDialog } from "~/App/Popup/VoiceOrVieoCall/CallInvitationDialog"
import { GroupCallDialog } from "~/App/Popup/VoiceOrVieoCall/GroupCallDialog"
import { VideoCallDialog } from "~/App/Popup/VoiceOrVieoCall/VideoCallDialog"
import { VoiceCallDialog } from "~/App/Popup/VoiceOrVieoCall/VoiceCallDialog"
import { useGetUserDisplayName, useGetUserById } from "~/hooks"
import { CallMode, CONVERSATION_TYPE } from "~/proto"
import { groupCallSlice, phoneCallSlice, useAppDispatch, useAppSelector } from "~/store"

export const VoiceOrVideoCallPopup = () => {
  const dispatch = useAppDispatch()
  const phoneCallState = useAppSelector((state) => state.phoneCall)
  const groupCallState = useAppSelector((state) => state.groupCall)
  const phoneCallFriend = useGetUserById(phoneCallState.friendUserId as EntityId)
  const groupCallInitiator = useGetUserById(groupCallState.initiatorId as EntityId)
  const getUserDisplayName = useGetUserDisplayName()

  return (
    <>
      {phoneCallState.showInvitationDialog &&
        typeof phoneCallState.mode === "number" &&
        phoneCallState.hash &&
        phoneCallFriend && (
          <CallInvitationDialog
            conversationType={CONVERSATION_TYPE.FRIEND}
            avatar={phoneCallFriend.avatar}
            mode={phoneCallState.mode}
            hash={phoneCallState.hash}
            nickname={getUserDisplayName(phoneCallFriend)}
            onClose={() => dispatch(phoneCallSlice.actions.setShowInvitationDialog(false))}
          />
        )}
      {phoneCallState.showCallDialog && (
        <LiveKitRoom
          audio
          video={phoneCallState.mode === CallMode.video}
          serverUrl={phoneCallState.connection?.endpoint}
          token={phoneCallState.connection?.token}
        >
          {phoneCallFriend &&
            phoneCallState.hash &&
            phoneCallState.role &&
            phoneCallState.callState &&
            phoneCallState.friendUserId &&
            (phoneCallState.mode === CallMode.audio ? (
              <VoiceCallDialog
                avatar={phoneCallFriend.avatar}
                nickname={getUserDisplayName(phoneCallFriend)}
                hash={phoneCallState.hash}
                role={phoneCallState.role}
                state={phoneCallState.callState}
                targetId={phoneCallState.friendUserId}
              />
            ) : (
              <VideoCallDialog
                avatar={phoneCallFriend.avatar}
                nickname={getUserDisplayName(phoneCallFriend)}
                hash={phoneCallState.hash}
                role={phoneCallState.role}
                state={phoneCallState.callState}
                targetId={phoneCallState.friendUserId}
              />
            ))}
        </LiveKitRoom>
      )}

      {groupCallState.showInvitationDialog &&
        typeof groupCallState.mode === "number" &&
        groupCallState.hash &&
        groupCallInitiator && (
          <CallInvitationDialog
            conversationType={CONVERSATION_TYPE.GROUP}
            mode={groupCallState.mode}
            hash={groupCallState.hash}
            avatar={groupCallInitiator.avatar}
            nickname={getUserDisplayName(phoneCallFriend)}
            onClose={() => {
              dispatch(groupCallSlice.actions.setShowInvitationDialog(false))
            }}
            onGroupCallAcceptResponse={({ hash, connection, participants }) => {
              dispatch(groupCallSlice.actions.setHash(hash))
              dispatch(groupCallSlice.actions.setConnection(connection))
              dispatch(groupCallSlice.actions.setParticipants(participants))
              dispatch(groupCallSlice.actions.setShowCallDialog(true))
            }}
          />
        )}

      {groupCallState.showCallDialog &&
        groupCallState.role &&
        typeof groupCallState.mode === "number" &&
        groupCallState.hash &&
        groupCallState.participants && (
          <LiveKitRoom
            audio
            video={groupCallState.mode === CallMode.video}
            serverUrl={groupCallState.connection?.endpoint}
            token={groupCallState.connection?.token}
          >
            <GroupCallDialog
              role={groupCallState.role}
              mode={groupCallState.mode}
              hash={groupCallState.hash}
              stage={groupCallState.stage}
              participants={groupCallState.participants}
              onClose={() => {
                dispatch(groupCallSlice.actions.setShowCallDialog(false))
                dispatch(groupCallSlice.actions.cleanup())
              }}
            />
          </LiveKitRoom>
        )}
    </>
  )
}
