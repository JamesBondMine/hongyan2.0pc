import { createAsyncThunk } from "@reduxjs/toolkit"

import type { Invitation } from "~/entities"
import { session } from "~/session"

export const getInvitationsDatabase = () => session.objectStore<Invitation>(session.userId, "invitations")

/**
 * 加载好友邀请列表的 thunk
 */
export const loadInvitations = createAsyncThunk<Invitation[]>("invitations/loadInvitations", async (_never, api) => {
  const user = await getInvitationsDatabase()?.getAll()

  if (!user) {
    return api.rejectWithValue("")
  }

  return user
})
