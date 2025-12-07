import type { EntityAdapter, EntityId, EntityState, PayloadAction } from "@reduxjs/toolkit"

import type { IDatabaseStore } from "~/database"

import type { IEntity } from "./entity"

export const createCRUDReducersHelper = <T extends IEntity>(
  adapter: EntityAdapter<T>,
  getDB: () => IDatabaseStore<T> | null,
) => ({
  upsert(
    state: EntityState<T>,
    action: PayloadAction<RequireField<Partial<T>, "id"> | RequireField<Partial<T>, "id">[]>,
  ) {
    const records = action.payload

    if (Array.isArray(records)) {
      adapter.upsertMany(state, records as T[])
      void getDB()?.upsertMany(records as T[])
    } else {
      adapter.upsertOne(state, records as T)
      void getDB()?.upsertOne(records as T)
    }
  },
  replace(state: EntityState<T>, action: PayloadAction<T>) {
    const records = action.payload
    adapter.setOne(state, records)
  },
  delete(state: EntityState<T>, action: PayloadAction<EntityId | EntityId[]>) {
    const ids = action.payload

    if (Array.isArray(ids)) {
      adapter.removeMany(state, ids)
      void getDB()?.removeMany(ids)
    } else {
      void getDB()?.removeOne(ids)
      adapter.removeOne(state, ids)
    }
  },
  clear(state: EntityState<T>) {
    adapter.removeAll(state)
    void getDB()?.removeAll()
  },
})
