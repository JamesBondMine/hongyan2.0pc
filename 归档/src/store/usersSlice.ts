import { createEntityAdapter, createSlice, PayloadAction } from "@reduxjs/toolkit"

import type { EntityIdPopup, Group, Message, User } from "~/entities"
import { fetchUser, getUsersDatabase, loadFriends, loadUser } from "~/thunks"
import { createCRUDReducersHelper, EntityId, entityIdComparer } from "~/utils"

/**
 * 用户 entity adapter
 */
export const usersAdapter = createEntityAdapter<User>({ sortComparer: entityIdComparer })

export type GlobalSearchResults = {
  friends?: User[]
  groups?: Group[]
  chatRecords?: { targetInfo?: User | Group; message?: Message }[]
  keyword?: string
}

/**
 * 用户 slice
 */
export const usersSlice = createSlice({
  name: "users",
  initialState: usersAdapter.getInitialState<{
    globalSearchResults?: GlobalSearchResults
    sendInvitationDialog?: EntityIdPopup
    acceptInvitationDialog?: EntityIdPopup
    blockListFriend: EntityId[]
    friends: User[]
  }>({ blockListFriend: [], friends: [] }),
  reducers: {
    ...createCRUDReducersHelper(usersAdapter, getUsersDatabase),

    unsetGlobalSearchResults(state) {
      state.globalSearchResults = undefined
    },
    setGlobalSearchResults(state, action: PayloadAction<GlobalSearchResults | undefined>) {
      state.globalSearchResults = action.payload
    },
    setSendInvitationDialog(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.sendInvitationDialog = action.payload
    },
    setAcceptInvitationDialog(state, action: PayloadAction<EntityIdPopup | undefined>) {
      state.acceptInvitationDialog = action.payload
    },
    unsetAllDialogs(state) {
      state.sendInvitationDialog = undefined
      state.acceptInvitationDialog = undefined
    },
    setFriend(state, action: PayloadAction<{ id: EntityId; data: Partial<User> }>) {
      const { id, data } = action.payload
      const indexInFriends = state.friends.findIndex((item) => item.id === id)

      if (indexInFriends !== -1) {
        state.friends[indexInFriends] = {
          ...state.friends[indexInFriends],
          ...data,
        }
      }
    },
  },
  extraReducers: (builder) => {
    builder.addCase(loadUser.fulfilled, (state, action) => {
      usersAdapter.upsertOne(state, action.payload)
    })
    builder.addCase(fetchUser.fulfilled, (state, action) => {
      void getUsersDatabase()?.upsertOne(action.payload)
      usersAdapter.upsertOne(state, action.payload)

      //  更新 friend中的对应成员信息
      setFriend({ id: action.payload.id, data: action.payload })
    })
    builder.addCase(loadFriends.fulfilled, (state, action) => {
      state.friends = action.payload
    })
  },
})

export const { setFriend } = usersSlice.actions
