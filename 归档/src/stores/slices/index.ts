import { create } from "zustand"

import { createConverSationSlice, ConversationStore } from "./conversation-slice"

export * from "./conversation-slice"

export type TAppStore = ConversationStore

export const useAppStore = create<TAppStore>()((...a) => ({
  ...createConverSationSlice(...a),
}))
