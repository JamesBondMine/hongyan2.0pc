import React, { useEffect, useState } from "react"
import { useTranslation } from "react-i18next"

import { ReactComponent as ExpandIcon } from "~/App/View/assets/icon-expand.svg"
import { IconButton } from "~/components"
import { useStopPropagation } from "~/hooks"
import { bizClient } from "~/services/java/clients"
import { EntityId } from "~/utils/entity"
interface GroupRobotIconButtonProps {
  onGroupRobotMemberListClick: (e: React.MouseEvent<HTMLButtonElement>) => void
  groupId: EntityId
}
const GroupRobotIconButton: React.FC<GroupRobotIconButtonProps> = ({ onGroupRobotMemberListClick, groupId }) => {
  const { t } = useTranslation()
  const [groupRobotNum, setGroupRobotNum] = useState(0)
  const onGroupRobotMemberListClickWithoutPropagation = useStopPropagation(onGroupRobotMemberListClick)
  const getRobotNum = async () => {
    if (!groupId) return

    const res = await bizClient.system.getRobotNum(groupId)
    setGroupRobotNum(res)
  }
  useEffect(() => {
    getRobotNum()
  }, [])

  return (
    <IconButton
      iconNode={<ExpandIcon />}
      reverse={true}
      sx={{
        color: "text.foreground",
        typography: "smaller",
        cursor: "pointer",
      }}
      onClick={onGroupRobotMemberListClickWithoutPropagation}
    >
      {t(`成员人数格式化_${groupRobotNum === 1 ? "单数" : "复数"}`, {
        count: groupRobotNum,
      })}
    </IconButton>
  )
}

export default GroupRobotIconButton
