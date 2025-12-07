import type { EntityId } from "~/utils"

type SeenEntry = { ids: Set<EntityId>; q: EntityId[] }
const countedMap = new Map<EntityId, SeenEntry>()
const MAX_PER_CONV = 1000

function getCountedEntry(key: EntityId): SeenEntry {
  let e = countedMap.get(key)

  if (!e) {
    e = { ids: new Set<EntityId>(), q: [] }
    countedMap.set(key, e)
  }

  return e
}

function markCounted(key: EntityId, messageId?: EntityId | null): boolean {
  if (!messageId) return false

  const e = getCountedEntry(key)

  if (e.ids.has(messageId)) return false

  e.ids.add(messageId)
  e.q.push(messageId)

  if (e.q.length > MAX_PER_CONV) {
    const old = e.q.shift()!
    e.ids.delete(old)
  }

  return true
}

function uncountIfPresent(key: EntityId, messageId?: EntityId | null): boolean {
  if (!messageId) return false

  const e = getCountedEntry(key)

  if (!e.ids.has(messageId)) return false

  e.ids.delete(messageId)

  const idx = e.q.indexOf(messageId)

  if (idx >= 0) e.q.splice(idx, 1)

  return true
}

export { getCountedEntry, markCounted, uncountIfPresent }
