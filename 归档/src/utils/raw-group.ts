/**************************************************************
 * 0) 你项目里已有的类型/函数（占位）
 **************************************************************/
type EntityId = string | number

interface IGroup {
  loadingGroupMember?: boolean
}

interface ResponseClientTime<T> {
  data: T
  clientTime: string
  // headers?: Record<string, string>; // 若可读限流头，打开此行
}

interface QueryListByGroupIdResponse {
  items: any[]
}
type TaskFuntion<T> = () => Promise<T>

declare const session: { userId: string }
declare const bizClient: {
  groupMember: {
    queryListByGroupId(args: {
      groupId: string | number
      pageNumber: number
      pageSize: number
    }): Promise<ResponseClientTime<QueryListByGroupIdResponse>>
  }
}
declare const groupModule: {
  dispatch: (...args: any[]) => void
  getState?: () => { groups?: Record<EntityId, IGroup> }
}
declare function setGroupChatMemberLatestSyncTime(groupId: string | number, time: string): void
declare function getAllGroupChatMembers(groupId: string | number): Promise<any[] | undefined>
declare function updateGroup(groupId: string | number, patch: any): any
declare function setMembers(groupId: string | number, membersMap: Record<string, any>, replaceAll?: boolean): any
declare function disposeGroupMemberRes(
  groupId: string | number,
  memberList: any[],
  mutedMemberIds: string[],
): { membersMap: Record<string, any> }
declare function updateGroupChatMembers(groupId: string | number, arr: any[]): void
declare function syncGroupMembersActivityScore(groupId: string): Promise<void>
declare function delayLogReport(title: string, detail: string, type: any): void
declare const LOG_TYPE: { SHORT_CONNECT: any }
declare function taskQueueLimit<T>(opts: {
  requestList: Array<() => Promise<T>>
  successFn?: (res: T) => void
  errorFn?: (err: any) => void
  callback?: () => Promise<void> | void
  limits: number
}): () => void // 返回 abort

declare function getCurrentConversationId(): string | undefined
declare function parseConversationId(cId: string): [string, string]

/**************************************************************
 * 1) 全局配额器（60 分钟 / 100 次，同 IP 共享）
 **************************************************************/
type RateBudgetState = {
  windowLimit: number // 100
  windowMs: number // 60 * 60 * 1000
  resetAt: number // 当前窗口重置时间戳
  used: number
  safetyMargin: number // 0.8
}

const __GlobalRateBudget: RateBudgetState = {
  windowLimit: 100,
  windowMs: 60 * 60 * 1000,
  resetAt: Date.now() + 60 * 60 * 1000,
  used: 0,
  safetyMargin: 0.8,
}

function __refillIfNeeded() {
  const now = Date.now()

  if (now >= __GlobalRateBudget.resetAt) {
    __GlobalRateBudget.used = 0
    __GlobalRateBudget.resetAt = now + __GlobalRateBudget.windowMs
  }
}

function getRemaining(): number {
  __refillIfNeeded()
  const raw = Math.max(__GlobalRateBudget.windowLimit - __GlobalRateBudget.used, 0)

  return Math.floor(raw * __GlobalRateBudget.safetyMargin)
}

function tryConsumeTokens(n = 1): boolean {
  __refillIfNeeded()

  if (n <= 0) return true

  if (__GlobalRateBudget.used + n <= __GlobalRateBudget.windowLimit) {
    __GlobalRateBudget.used += n

    return true
  }

  return false
}

function refundTokens(n = 1) {
  __refillIfNeeded()
  __GlobalRateBudget.used = Math.max(__GlobalRateBudget.used - Math.max(n, 0), 0)
}

/**************************************************************
 * 2) 统计后台同步群个数（Record<EntityId, IGroup>）
 **************************************************************/
function getOpenGroupsCount(currentGroupId: EntityId): number {
  const groups: Record<EntityId, IGroup> = groupModule.getState?.()?.groups ?? {}
  let count = 0
  for (const [id, g] of Object.entries(groups)) {
    if (String(id) !== String(currentGroupId) && g?.loadingGroupMember === true) count++
  }

  return count
}

/**************************************************************
 * 3) 动态分页：按“时间窗”固定 pageSize，跨窗可调整
 *    —— 关键：跨窗改变 pageSize 时要从正确页码接续
 **************************************************************/
type WindowPlanInput = {
  memberCount: number
  fetchedCount: number // 已经拿到的条数（跨窗累计）
  minPageSize: number // 如 100
  maxPageSize: number // 如 1000
  isForeground: boolean // 当前是否前台群
  backgroundGroups: number // 后台群数量
}

type WindowPlan = {
  pageSize: number // 本窗固定的 pageSize
  startPage: number // 本窗起始页（关键：用 fetchedCount 推导）
  pagesThisWindow: number // 本窗最多请求多少页
  remainingMembers: number // 还剩多少条
}

function planWindow(input: WindowPlanInput): WindowPlan {
  const remainingTokens = getRemaining() // 已含 safetyMargin
  const remainingMembers = Math.max(input.memberCount - input.fetchedCount, 0)

  if (remainingMembers === 0 || remainingTokens <= 0) {
    return { pageSize: input.maxPageSize, startPage: 1, pagesThisWindow: 0, remainingMembers }
  }

  // 预算切分：前台 80%，后台总 20%
  const fgW = 0.8,
    bgW = 0.2
  let budgetForGroup = 0

  if (input.isForeground) {
    budgetForGroup = Math.max(1, Math.floor(remainingTokens * fgW))
  } else {
    const denom = Math.max(1, input.backgroundGroups)
    budgetForGroup = Math.max(1, Math.floor((remainingTokens * bgW) / denom))
  }

  // 反推本窗 pageSize（保证“当窗总页数 ≤ 预算”）
  let pageSize = Math.ceil(remainingMembers / budgetForGroup)
  pageSize = Math.min(Math.max(pageSize, input.minPageSize), input.maxPageSize)

  // —— 关键接续：已取 fetchedCount 条后，用新的 pageSize 计算起始页
  //    startPage = floor(fetchedCount / pageSize) + 1
  const startPage = Math.floor(input.fetchedCount / pageSize) + 1

  // 本窗最多页数（预算与剩余条数共同限制）
  const totalPagesLeft = Math.ceil(remainingMembers / pageSize)
  const pagesThisWindow = Math.min(totalPagesLeft, budgetForGroup)

  return { pageSize, startPage, pagesThisWindow, remainingMembers }
}

/**************************************************************
 * 4) 主函数：动态分页 + 多群配额 + 可中断
 *    - 单窗固定 pageSize；跨窗可重新计算 pageSize
 *    - 通过 fetchedCount 保障跨窗接续正确
 **************************************************************/
export async function syncGroupMembersDynamically(
  groupId: string | number,
  memberCount: number,
  mutedMemberIds: string[],
  opts?: {
    minPageSize?: number
    maxPageSize?: number
    concurrency?: number
  },
) {
  const minPageSize = opts?.minPageSize ?? 100
  const maxPageSize = opts?.maxPageSize ?? 1000
  const concurrency = Math.max(1, opts?.concurrency ?? 5)

  // 是否前台群
  const isForeground = (() => {
    const cID = getCurrentConversationId()

    if (!cID) return false

    const [_, targetId] = parseConversationId(cID)

    return String(targetId) === String(groupId)
  })()
  const backgroundGroups = Math.max(0, getOpenGroupsCount(groupId))

  // —— 跨窗累计：已抓取条数（非常关键）
  let fetchedCount = 0
  let localSyncTime: string | undefined

  // === 计划“当前窗”
  const { pageSize, startPage, pagesThisWindow, remainingMembers } = planWindow({
    memberCount,
    fetchedCount,
    minPageSize,
    maxPageSize,
    isForeground,
    backgroundGroups,
  })

  if (pagesThisWindow <= 0 || remainingMembers <= 0) {
    groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))

    return
  }

  const endPage = startPage + pagesThisWindow - 1

  // 构建“当窗”的任务（注意：不预构造全部页，以免配额被并发抢空）
  const requestList: TaskFuntion<ResponseClientTime<QueryListByGroupIdResponse> | undefined>[] = []
  for (let page = startPage; page <= endPage; page++) {
    const curPage = page
    requestList.push(async () => {
      if (!tryConsumeTokens(1)) {
        // 本窗额度被并发抢完：不发请求，交给下一窗
        return undefined
      }

      const res = await bizClient.groupMember.queryListByGroupId({
        groupId,
        pageNumber: curPage,
        pageSize, // 本窗内固定
      })

      return res
    })
  }

  // 执行当窗
  const abort = taskQueueLimit<ResponseClientTime<QueryListByGroupIdResponse> | undefined>({
    requestList,
    limits: concurrency,
    successFn: (memberRes) => {
      if (memberRes) {
        const {
          data: { items: memberList },
          clientTime,
        } = memberRes

        if (!localSyncTime) localSyncTime = clientTime

        if (memberList?.length) {
          // 累计“已抓取条数”，跨窗接续要靠它
          fetchedCount += memberList.length

          const { membersMap } = disposeGroupMemberRes(groupId, memberList, mutedMemberIds)
          updateGroupChatMembers(groupId, Object.values(membersMap))
          groupModule.dispatch(setMembers(groupId, membersMap))
        }
      }

      // 切到其他群：中断避免浪费配额
      const cID = getCurrentConversationId()

      if (cID) {
        const [_, targetId] = parseConversationId(cID)

        if (String(targetId) !== String(groupId)) {
          abort()
          groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))
        }
      } else {
        abort()
        groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))
      }
    },
    errorFn: (error) => {
      delayLogReport(
        "【群成员加载中】",
        `用户ID：${session.userId}，群ID：${groupId}，错误信息：${JSON.stringify(error)}`,
        LOG_TYPE.SHORT_CONNECT,
      )
      // 如遇 429，可降并发并在上层调度“下一窗”时延迟触发
    },
    callback: async () => {
      const groupMembersRes = await getAllGroupChatMembers(groupId)

      const allFetched = groupMembersRes?.length ?? fetchedCount
      const finishedAll = allFetched >= memberCount

      // 只有“全部完成”才写 latestSyncTime
      if (finishedAll && localSyncTime) {
        setGroupChatMemberLatestSyncTime(groupId, String(localSyncTime))
        // 重新聚合状态
        const allMembers = getMembersArrToObj(groupMembersRes ?? [])
        groupModule.dispatch(setMembers(groupId, allMembers, true))
        await syncGroupMembersActivityScore(String(groupId))
      }

      groupModule.dispatch(updateGroup(groupId, { loadingGroupMember: false }))

      // 若未完成（fetchedCount < memberCount），请在上层调度器里
      // —— 等到下一个时间窗（或 reset 时间）再次调用本函数，
      // 它会用“新的 pageSize”并从“正确的 startPage”接着拉。
    },
  })
}

/**************************************************************
 * 5) 小工具：数组 → 对象（你项目里已有就删除）
 **************************************************************/
function getMembersArrToObj(arr: any[]): Record<string, any> {
  const obj: Record<string, any> = {}
  for (const m of arr) {
    const id = String(m?.id ?? m?.userId ?? m?.uid ?? Math.random())
    obj[id] = m
  }

  return obj
}
