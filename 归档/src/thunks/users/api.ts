import { createAsyncThunk } from "@reduxjs/toolkit"

import type { User } from "~/entities"
import { users } from "~/services"
import type { EntityId } from "~/utils"

/**
 * 更新特定用户的 thunk
 */
export const fetchUser = createAsyncThunk<User, { id: EntityId; withFriend?: boolean }>(
  "users/fetchUser",
  async ({ id, withFriend }) => users.fetchUser(id, withFriend),
)
