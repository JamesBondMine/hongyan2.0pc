const { TranslateConfigService } = require("./translateConfigService.cjs")

// 翻译配置控制器，若需根据业务处理，在此处处理

class TranslateConfigController {
  #translateConfigService
  constructor(localDB) {
    this.#translateConfigService = new TranslateConfigService(localDB)
  }

  async setTranslateConfig(data) {
    try {
      return await this.#translateConfigService.addOne(data)
    } catch (e) {
      return undefined
    }
  }

  async getTranslateConfig(dialogId) {
    try {
      return await this.#translateConfigService.getOne(dialogId)
    } catch (e) {
      return undefined
    }
  }
}

module.exports = { TranslateConfigController }
