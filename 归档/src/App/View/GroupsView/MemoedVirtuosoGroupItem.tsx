import React from "react"

import { GroupsViewCard, GroupsViewCardProps } from "~/App/View/GroupsView/GroupsViewCard"
import { Box } from "~/system"

export const MemoedVirtuosoGroupItem = React.memo((props: GroupsViewCardProps) => {
  return (
    <Box py={10}>
      <GroupsViewCard {...props} />
    </Box>
  )
})
