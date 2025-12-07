import Command from "./Command"

/**
 * 定义命令接收者的接口
 */
export interface ICommandReceiver {
  addCommand(command: Command): void
  executeAll(): void
}
