import { createEntityAdapter, createSlice } from "@reduxjs/toolkit"

import type { Invitation } from "~/entities"
import { getInvitationsDatabase, loadInvitations } from "~/thunks"
import { entityIdComparer } from "~/utils"

/**
 * 好友邀请 entity adapter
 */
export const invitationsAdapter = createEntityAdapter<Invitation>({ sortComparer: entityIdComparer })

/**
 * 好友邀请 slice
 */
export const invitationsSlice = createSlice({
  name: "invitations",
  initialState: invitationsAdapter.getInitialState(),
  reducers: {},
  extraReducers: (builder) => {
    // builder.addCase(fetchInvitations.fulfilled, (state, action) => {
    //   void getInvitationsDatabase()?.setAll(action.payload)
    //   invitationsAdapter.setAll(state, action.payload)
    // })
    builder.addCase(loadInvitations.fulfilled, (state, action) => {
      invitationsAdapter.setAll(state, action.payload)
    })
  },
})
