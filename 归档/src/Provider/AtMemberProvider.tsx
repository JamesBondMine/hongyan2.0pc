import { createContext, useState } from "react"

import { ALL_MEMBERS_ID } from "~/components/MessageTextArea/util"

export type ATMemberContextType = {
  activeId: number | string
  setActiveId?: (activeId: string | number) => void
}
export const AtMemberContext = createContext<ATMemberContextType>({
  activeId: ALL_MEMBERS_ID,
})

export const AtMemberProvider = (props: any) => {
  const [activeId, setActiveId] = useState<string | number>(ALL_MEMBERS_ID)

  return (
    <AtMemberContext.Provider
      value={{
        activeId,
        setActiveId,
      }}
    >
      {props.children}
    </AtMemberContext.Provider>
  )
}
