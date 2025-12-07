import { ConversationTranslate } from "~/entities"
import { session } from "~/session"
import { Entity } from "~/utils"

export const getConversationTranslateDatabase = () =>
  session.objectStore<Entity<ConversationTranslate>>(session.userId, "translateConversationSendMessage")
