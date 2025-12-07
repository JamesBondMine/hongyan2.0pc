import { Conversation } from "~/entities"
import { session } from "~/session"

export const getConversationsDatabase = () => session.objectStore<Conversation>(session.userId, "conversations")
