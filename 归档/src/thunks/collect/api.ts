import { createAsyncThunk } from "@reduxjs/toolkit"

import { collect } from "~/services"
/**
 * 更新收藏列表的 thunk
 */
export const fetchCollectList = createAsyncThunk<any>("collect/fetchCollectList", async () =>
  collect.queryCollectList(),
)
