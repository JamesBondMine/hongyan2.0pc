import { createAsyncThunk } from "@reduxjs/toolkit"

import type { User } from "~/entities"
import { session } from "~/session"
import { IEntity, getOneUserById } from "~/utils"

import { fetchUser } from "./api"

export const getUsersDatabase = () => session.objectStore<User>(session.userId, "users")

/**
 * 加载特定用户的 thunk
 */
export const loadUser = createAsyncThunk<User, IEntity & { withFriend?: boolean }>(
  "users/loadUser",
  async ({ id, withFriend }, api) => {
    const user = window.__ELECTRON_CONTEXT_DB_BRIDGE__
      ? await getOneUserById(String(id))
      : await getUsersDatabase()?.getById(id)

    if (!user) {
      void api.dispatch(fetchUser({ id, withFriend }))

      return api.rejectWithValue(id)
    }

    return user
  },
)
