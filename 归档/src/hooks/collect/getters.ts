import { collectAdapter, useAppSelector } from "~/store"
const { selectAll } = collectAdapter.getSelectors()

export const useCollectList = () => useAppSelector((state) => selectAll(state.collect))
