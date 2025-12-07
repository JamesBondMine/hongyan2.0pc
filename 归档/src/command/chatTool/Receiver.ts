import Command from "../Command"
import { ICommandReceiver } from "../CommandReceiver"

/**
 * 聊天工具中的命令接收器
 */
export default class Receiver implements ICommandReceiver {
  /**
   * 命令队列
   */
  private commands: Command[] = []

  /**
   * 添加一条命令
   */
  public addCommand(command: Command): void {
    this.commands.push(command)
  }

  /**
   * 逐个执行所有命令
   */
  public executeAll(): void {
    let cmd = this.commands.shift()
    while (cmd) {
      cmd.execute()
      cmd = this.commands.shift()
    }
  }
}
