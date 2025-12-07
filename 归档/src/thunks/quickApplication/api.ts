import { EntityId, createAsyncThunk } from "@reduxjs/toolkit"

import { RawQuickApplication } from "~/entities"
import { uploadAvatar } from "~/hooks"
import { users } from "~/services"
import { PaginationType } from "~/services/api"
import { CreateParams, UpdateParams } from "~/services/java/user-sdk/QuickApplicationsService"

export const fetchQuickApplications = createAsyncThunk<RawQuickApplication[], PaginationType>(
  "users/fetchQuickApplications",
  users.quickApplicationsList,
)

export const addQuickApplication = createAsyncThunk<RawQuickApplication & { isCreateSuccess: boolean }, CreateParams>(
  "users/createQuickApplications",
  async ({ avatar: uploadedAvatarUrl, url, name, password, isOpenPassword }, thunkAPI) => {
    try {
      const result = await users.createQuickApplications({
        avatar: uploadedAvatarUrl,
        url,
        name,
        password,
        isOpenPassword,
      })

      return result
    } catch (error: any) {
      const errorMessage = error.message || "添加失败."

      return thunkAPI.rejectWithValue({ message: errorMessage })
    }
  },
)

export const deletedQuickApplication = createAsyncThunk<{ id: EntityId; isDeletedSuccess: boolean }, EntityId>(
  "users/deletedQuickApplications",
  async (id, thunkAPI) => {
    try {
      const { isDeletedSuccess } = await users.deletedQuickApplications(id)

      return { id, isDeletedSuccess }
    } catch (error: any) {
      const errorMessage = error.message || "删除失败."

      return thunkAPI.rejectWithValue({ message: errorMessage })
    }
  },
)

export const updateQuickApplication = createAsyncThunk<RawQuickApplication, UpdateParams & { selectedFile?: File }>(
  "users/updateQuickApplications",
  async ({ id, avatar, url, name, password, selectedFile, oldPassword, isOpenPassword }, thunkAPI) => {
    try {
      const uploadedAvatarUrl = selectedFile && (await uploadAvatar(selectedFile))

      return await users.updateQuickApplication({
        id,
        avatar: uploadedAvatarUrl ?? avatar,
        url,
        name,
        password,
        oldPassword,
        isOpenPassword,
      })
    } catch (error: any) {
      const errorMessage = error.message || "更新失败."

      return thunkAPI.rejectWithValue({ message: errorMessage })
    }
  },
)
