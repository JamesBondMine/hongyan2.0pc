import { PayloadAction, createEntityAdapter, createSlice } from "@reduxjs/toolkit"

import { EntityIdPopup, RawQuickApplication } from "~/entities"
import { addQuickApplication, deletedQuickApplication, fetchQuickApplications, updateQuickApplication } from "~/thunks"
import { entityIdComparer } from "~/utils"

export const quickApplicationsAdapter = createEntityAdapter<RawQuickApplication>({ sortComparer: entityIdComparer })

export const quickApplicationsSlice = createSlice({
  name: " quickApplications",

  initialState: quickApplicationsAdapter.getInitialState<{
    setAccessPasswordConfirmationModal?: EntityIdPopup & { isManagerial?: boolean }
    setEditQuickApplicationConfirmationModal?: EntityIdPopup & { password?: string }
  }>({}),
  reducers: {
    setAccessPasswordConfirmationModal(
      state,
      action: PayloadAction<(EntityIdPopup & { isManagerial?: boolean }) | undefined>,
    ) {
      state.setAccessPasswordConfirmationModal = action.payload
    },
    setEditQuickApplicationConfirmationModal(
      state,
      action: PayloadAction<(EntityIdPopup & { password?: string }) | undefined>,
    ) {
      state.setEditQuickApplicationConfirmationModal = action.payload
    },
  },
  extraReducers: (builder) => {
    builder.addCase(fetchQuickApplications.fulfilled, (state, action) => {
      quickApplicationsAdapter.upsertMany(state, action.payload)
    })
    builder.addCase(addQuickApplication.fulfilled, (state, action) => {
      quickApplicationsAdapter.addOne(state, action.payload)
    })
    builder.addCase(deletedQuickApplication.fulfilled, (state, action) => {
      quickApplicationsAdapter.removeOne(state, action.payload.id)
    })
    builder.addCase(updateQuickApplication.fulfilled, (state, action) => {
      quickApplicationsAdapter.upsertOne(state, action.payload)
    })
  },
})
