import Command from "../Command"

/**
 * 语音通话命令
 */
export default class VoiceCallCommand extends Command {
  constructor() {
    super()
  }

  public execute(): void {
    console.log("invoke voice call")
  }
}
