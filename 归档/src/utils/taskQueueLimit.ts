export type TaskFuntion<T> = {
  (): Promise<T>
}

type TaskQueueLimitType<T> = {
  // 任务队列
  requestList: TaskFuntion<T>[]
  // 单个任务成功回调
  successFn: (value: T) => void
  // 单个任务失败回调
  errorFn: (reason?: any) => void
  // 队列执行完毕回调
  callback: (results: PromiseSettledResult<T>[]) => void
  // 并发限制，默认为 3
  limits?: number
  // 重试次数，默认为 5
  retryTimes?: number
}

type TaskType<T> = {
  requestFn: TaskFuntion<T>
  resolve: (value: T | PromiseLike<T>) => void
  reject: (reason?: any) => void
  remainRetryTime: number
  successFn: (value: T) => void
  errorFn: (reason?: any) => void
}

// 任务队列并发控制
export const taskQueueLimit = <T>({
  requestList,
  successFn,
  errorFn,
  callback,
  limits = 3,
  retryTimes = 5,
}: TaskQueueLimitType<T>) => {
  // 定义执行队列，表示所有待执行的任务
  const requestListWrapperedQueue: TaskType<T>[] = []
  // 定义开始时能执行的并发数
  const concurrentNum: number = Math.min(limits, requestList.length)
  // 定义放在allSettled的所有promise
  const returnPromises: Promise<T>[] = []
  // 当前并发数
  let concurrentCount = 0
  // 控制标志，表示是否需要中断任务执行
  let shouldAbort = false

  // 包裹 promise,并且将相关信息重新包装放入请求队列
  const wrapePromise = (requestItem: TaskFuntion<T>): Promise<T> => {
    return new Promise((resolve, reject) => {
      // 构建执行队列
      requestListWrapperedQueue.push({
        requestFn: requestItem,
        resolve,
        reject,
        remainRetryTime: retryTimes, // 剩余重试次数
        successFn,
        errorFn,
      })
    })
  }

  // 启动初次能执行的任务
  const runTaskNeeded = () => {
    let i = 0
    // 启动当前的任务
    while (i < concurrentNum) {
      i++
      runTask()
    }
  }

  // 取出任务并推送到执行器
  const runTask = () => {
    const task = requestListWrapperedQueue.shift()

    // 如果任务为空或需要中断，则不再执行任务
    if (!task || shouldAbort) return

    runner(task)
  }

  // 执行器，这里去执行任务
  const runner = async (task: TaskType<T>): Promise<void> => {
    const { requestFn, resolve, reject, successFn, errorFn, remainRetryTime } = task
    try {
      // 并发数 +1
      concurrentCount++
      // 执行任务
      const res = await requestFn()
      // 拿到结果，直接结束
      successFn && successFn(res)
      resolve(res)
    } catch (error) {
      // 判断还有无重试次数
      if (remainRetryTime > 0) {
        // 重新放回队列，注意这样并不会影响allSettled结果的顺序
        requestListWrapperedQueue.push(task)
        // 剩余重试次数-1
        task.remainRetryTime--
      } else {
        // 没有剩余次数则直接结束
        errorFn && errorFn(error)
        reject(error)
      }
    } finally {
      // 并发数-1
      concurrentCount--
      // 捞起下一个任务
      picker()
    }
  }

  // 捞起下一个任务
  const picker = () => {
    if (concurrentCount < limits && requestListWrapperedQueue.length > 0) {
      // 继续执行任务
      runTask()
    }
  }

  // 初始化，构建执行队列以及包裹promise
  const init = () => {
    for (const requestItem of requestList) {
      const wrapperedPromise = wrapePromise(requestItem)
      // 构建包裹promise的数组，用于allSettled
      returnPromises.push(wrapperedPromise)
    }
  }

  // 执行函数
  const start = () => {
    init()
    runTaskNeeded()
  }

  // 开始
  start()

  // 强制打断任务执行
  const abort = () => {
    shouldAbort = true
  }

  // allSettled 用来获取结果
  Promise.allSettled(returnPromises).then(callback, callback)

  // 返回一个函数，用于强制打断任务执行
  return abort
}

type AsyncTaskQueueLimitType<T> = {
  // 任务队列
  requestList: TaskFuntion<T>[]
  // 并发限制，默认为 3
  limits?: number
  // 重试次数，默认为 5
  retryTimes?: number
}

type AsyncTaskType<T> = {
  requestFn: TaskFuntion<T>
  resolve: (value: T | PromiseLike<T>) => void
  reject: (reason?: any) => void
  remainRetryTime: number
}

// 异步并发
export const asyncTaskQueueLimit = <T>({ requestList, limits = 5, retryTimes = 3 }: AsyncTaskQueueLimitType<T>) => {
  return new Promise((queueResolve, queueReject) => {
    // 定义执行队列，表示所有待执行的任务
    const requestListWrapperedQueue: AsyncTaskType<T>[] = []
    // 用于跟踪每个任务的 Promise
    const taskResults: Promise<T>[] = []
    // 当前并发数
    let concurrentCount = 0
    // 中断控制标志
    let shouldAbort = false

    // 包裹 promise，并将相关信息重新包装放入请求队列
    const wrapPromise = (requestItem: TaskFuntion<T>): Promise<T> => {
      return new Promise((resolve, reject) => {
        // 构建执行队列
        requestListWrapperedQueue.push({
          requestFn: requestItem,
          resolve,
          reject,
          remainRetryTime: retryTimes,
        })
      })
    }

    // 初始化任务队列
    const init = () => {
      for (const requestItem of requestList) {
        taskResults.push(wrapPromise(requestItem))
      }
    }

    // 启动初始并发任务数的任务
    const runInitialTasks = () => {
      for (let i = 0; i < Math.min(limits, requestList.length); i++) {
        runTask()
      }
    }

    // 取出任务并推送到执行器
    const runTask = () => {
      const task = requestListWrapperedQueue.shift()

      // 如果任务为空或需要中断，则不再执行任务
      if (!task) return

      runner(task)
    }

    // 执行器，负责执行任务
    const runner = (task: AsyncTaskType<T>) => {
      const { requestFn, resolve, reject, remainRetryTime } = task
      // 并发数 +1
      concurrentCount++
      // 执行任务
      requestFn()
        .then((res) => {
          // console.log("success")
          // 成功回调
          resolve(res)
        })
        .catch((error) => {
          // 判断是否还有重试次数
          if (remainRetryTime > 0) {
            // console.log("retry", JSON.stringify(error.message))
            // 重新放回队列并减少重试次数
            task.remainRetryTime--
            requestListWrapperedQueue.push(task)
          } else {
            // console.log("error", JSON.stringify(error.message))
            // 没有剩余次数则调用失败回调
            reject(error)
          }
        })
        .finally(() => {
          // 并发数 -1
          concurrentCount--
          // 执行下一个任务
          picker()
        })
    }

    // 调度下一个任务
    const picker = () => {
      if (concurrentCount < limits && requestListWrapperedQueue.length > 0) {
        runTask()
      }
    }

    // 强制中断任务执行
    const abort = () => {
      shouldAbort = true
      // 遍历所有未完成任务并 reject
      while (requestListWrapperedQueue.length > 0) {
        const task = requestListWrapperedQueue.shift()

        if (task) task.reject(new Error("Task aborted"))
      }
    }

    // 初始化和开始任务
    init()
    runInitialTasks()

    // 等待所有任务完成
    Promise.allSettled(taskResults)
      .then((results) => {
        if (!shouldAbort) {
          queueResolve(results) // 全部完成后 resolve
        } else {
          queueReject(new Error("Queue aborted")) // 队列被中断
        }
      })
      .catch((error) => queueReject(error))
  })
}
