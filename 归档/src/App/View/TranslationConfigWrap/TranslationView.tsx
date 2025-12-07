import { useSearchParams } from "react-router-dom"

import { TranslationConfig } from "./TranslationConfig"

export interface AccountInfoType {
  username: string
  term: string
  term_used: string
  grade: number
}

export function TranslationView() {
  const [searchParams] = useSearchParams()

  const conversation: any = {
    targetId: searchParams.get("targetId") || "",
    id: searchParams.get("id") || "",
  }

  return <TranslationConfig conversation={conversation} />
}
