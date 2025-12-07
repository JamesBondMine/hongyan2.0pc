import type { Group } from "~/entities"
import { session } from "~/session"

export const getGroupsDatabase = () => session.objectStore<Group>(session.userId, "groups")
