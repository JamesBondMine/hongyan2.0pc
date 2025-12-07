import { userModule, updateUser } from "~/StateManager"

/**
 * 返回用于更新分组中用户更换分组的函数
 *
 * @returns 用于更新分组中用户更换分组
 */
export const useSetGroupingsUser = (): ((object: { uguUserUid: string; uguUgUuid: string }) => void) => {
  return (object: { uguUserUid: string; uguUgUuid: string }) => {
    userModule.dispatch(updateUser(object?.uguUserUid, { ugUuid: object?.uguUgUuid }))
  }
}
