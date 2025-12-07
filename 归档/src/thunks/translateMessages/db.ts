import { TranslateMessage } from "~/entities"
import { session } from "~/session"
import { Entity } from "~/utils"

export const getTranslateMessagesDatabase = () =>
  session.objectStore<Entity<TranslateMessage>>(session.userId, "translateMessages")
