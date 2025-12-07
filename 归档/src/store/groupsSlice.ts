import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"

import type { EntityIdPopup, Group } from "~/entities"
import { getGroupsDatabase } from "~/thunks"
import { createCRUDReducersHelper, entityIdComparer } from "~/utils"

/**
 * 群组 entity adapter
 */
export const groupsAdapter = createEntityAdapter<Group>({ sortComparer: entityIdComparer })

/**
 * 群组 slice
 */
export const groupsSlice = createSlice({
  name: "groups",
  initialState: groupsAdapter.getInitialState<{
    groups: Group[]
    groupAnnouncementDetailsModal?: EntityIdPopup
  }>({ groups: [] }),
  reducers: {
    ...createCRUDReducersHelper<Group>(groupsAdapter, getGroupsDatabase),
    setGroupAnnouncementDetailsModal(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.groupAnnouncementDetailsModal = action.payload
    },
  },
  extraReducers: (builder) => {},
})
