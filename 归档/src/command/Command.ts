/**
 * 定义命令抽象类，继承它的具象类都要满足接口类型要求
 */
export default abstract class Command {
  /**
   * 执行命令
   */
  abstract execute(): void
}
