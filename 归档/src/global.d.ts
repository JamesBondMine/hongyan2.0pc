export {}

interface TencentCaptcha {
  new (appid: string, callback?: (ret) => void, params?: Record<string, T>): {
    show: Function
    destroy: Function
  }
}

declare global {
  // 定义全局验证码对象，避免ts报错
  const TencentCaptcha: TencentCaptcha

  interface Window {
    // 阿里云无感验证
    initAliyunCaptcha: any
    // 择优模块定时器
    optimalNodeTimer: number

    // 是否开启开发者工具
    openDevTools?: boolean
    // 是否消息全部触发3次重试
    isMessageFailure?: boolean
    // 是否忽略 ack 消息
    isIgnoreAckMessage?: boolean
    // 是否忽略 清空会话未读
    isIgnoreClearUnRead?: boolean
    // 是否忽略批量执行队列任务
    isIgnoreBatchQueueTask?: boolean
    // 定时任务时间
    timeoutInterval?: number
  }
}
