import { useState } from "react"

import { GroupSendingContext } from "~/App/View/GroupSendingAssistant/GroupSendingAssistant"
import { GroupSendingFragmentType } from "~/services/java/biz-sdk/type"

import { AddNewGroupSendingAssistant } from "./AddNewGroupSendingAssistant"

export default () => {
  const [currentRecord, setCurrentRecord] = useState<GroupSendingFragmentType>()

  const callback = () => {
    console.log("updateGroupSendingList")
  }

  return (
    <GroupSendingContext.Provider
      // @ts-ignore
      value={{
        currentRecord,
        setCurrentRecord,
        updateGroupSendingList: callback,
      }}
    >
      <AddNewGroupSendingAssistant show setIsScroll={callback} onClickAway={callback} />
    </GroupSendingContext.Provider>
  )
}
