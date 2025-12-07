import React, { useCallback } from "react"

import Command from "~/command/Command"
import { IconButton } from "~/components"

type ToolButtonProps = {
  iconNode: React.ReactNode
  command: Command
  onCommand: (command: Command) => void
}

const ToolButton: React.FC<ToolButtonProps> = ({ iconNode, command, onCommand }) => {
  const handleClick = useCallback(() => {
    onCommand(command)
  }, [command, onCommand])

  return <IconButton iconNode={iconNode} onClick={handleClick} />
}

export default ToolButton
