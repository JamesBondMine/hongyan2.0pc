import { FULL_RENEWAL, LOCAL_DB_VERSION, LOCAL_LOGIN_USER_DB_VERSION, LOCAL_QUEUE_TASK_DB_VERSION } from "~/constant"
import { initSQLiteDB } from "~/database/sqlite"
import type {
  AccountSendVerificationCodeFunction,
  CheckUserExistsFunction,
  LoginFunction,
  TAccountClose,
  TLogin,
  TRegister,
  TResetPassword,
  TSendVerificationCode,
  TVerificationCode,
  TVerificationCodeFunction,
  UsernameSignInFunction,
  UsernameSignUpFunction,
} from "~/services/api"
import { ApplyUnbanType, EUsernameType } from "~/services/api"
import { session } from "~/session"
import { updateUser, userModule } from "~/StateManager"
import {
  clearLocalDBCache,
  dropLoginAndUserConfigDB,
  getLoginConfigDBLatest,
  getOneSyncTime,
  openLoginAndUserConfigDB,
  resetSyncTime,
  setLoginConfigDB,
  upsertOneSyncTime,
} from "~/utils"
import weakPasswordManager from "~/utils/checkWeakPassword"
import { encrypt } from "~/utils/encrypt"
import { resetDBQueueTask } from "~/utils/queueTask"
import { getRoleConfig } from "~/utils/userRoleConfig"

import { authClient } from "./clients"

/**
 * 返回用于刷新 token 的函数
 *
 * @returns 用于刷新 token 的函数
 */
export const refreshToken = async () => {
  return authClient.login.autoToken()
}

/**
 * 返回用于加密密码的函数
 *
 * @returns 用于加密密码的函数
 */
export const encryptPassword = (salt: string, password: string) => {
  return encrypt(salt + password)
}

/**
 * 检查用户是否存在
 *
 * @param account 用户名参数
 * @param loginType 登录方式
 * @param areaCode 国家区号
 * @returns 用户是否存在
 */
export const checkUserExist: CheckUserExistsFunction = async (
  account: string,
  loginType: EUsernameType,
  areaCode?: string,
) => {
  return authClient.login.checkUserExistV2(account, loginType, areaCode)
}

/**
 * 用户名登录
 *
 * @param username 用户名
 * @param password 密码
 * @returns 获取到的用户令牌
 */
export const usernameSignIn: UsernameSignInFunction = async (username: string, password: string) => {
  const salt = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = await encryptPassword(salt, password)

  const { token } = await authClient.login.userName(salt, username, encryptedPassword)

  return token
}

/**
 * 用户名注册
 *
 * @param username 用户名
 * @param password 密码
 * @param nickname 昵称
 * @returns 获取到的用户令牌
 */
export const usernameSignUp: UsernameSignUpFunction = async (username: string, password: string, nickname: string) => {
  const salt = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = await encryptPassword(salt, password)

  const { token } = await authClient.login.registerUserName(salt, username, encryptedPassword, nickname)

  return token
}

export const accountSendVerificationCode: AccountSendVerificationCodeFunction = async ({
  loginType,
  loginInfo,
  areaCode,
  verificationCodeType,
  code,
  ticket,
  randstr,
  captchaVerifyParam,
}: TSendVerificationCode) => {
  if (!code) {
    return await authClient.account.sendVerificationCodeV3({
      loginType,
      loginInfo,
      areaCode,
      verificationCodeType,
      ticket,
      randstr,
      captchaVerifyParam,
    })
  }

  return await authClient.account.sendVerificationCodeV2({
    loginType,
    loginInfo,
    areaCode,
    verificationCodeType,
    code,
  })
}

export const verificationCode: TVerificationCodeFunction = async ({
  loginType,
  loginInfo,
  code,
  type,
}: TVerificationCode) => {
  return await authClient.account.verificationCodeV2({
    loginType,
    loginInfo,
    code,
    type,
  })
}

// 记录用户登录账号
export const addLoginAndUser = async ({
  password,
  loginType,
  loginAccount,
}: {
  password?: string
  loginType: number
  loginAccount: string
}) => {
  const res = await getLoginConfigDBLatest()

  // 删除数据表
  if (res?.deleteTableUnique !== LOCAL_LOGIN_USER_DB_VERSION) {
    await dropLoginAndUserConfigDB()
    await openLoginAndUserConfigDB()
  }

  setTimeout(() => {
    // 记录账号对应的密码登录，将用户存入库中
    setLoginConfigDB({
      loginType,
      loginAccount,
      password: loginType === EUsernameType.ACCOUNT ? password : undefined,
      deleteTableUnique: LOCAL_LOGIN_USER_DB_VERSION,
    })
  }, 10)
}

// 登录成功，初始化用户表
export const initUserSqlite = async () => {
  if (!session.userId) return

  // 初始化数SQLite据库
  await initSQLiteDB()
  // 获取用户角色配置
  getRoleConfig()
  // sqlite 数据库版本号
  const sqliteDBVersion = await getOneSyncTime("sqliteDBVersion")
  // 初始化插入增量时间
  const initSyncTime = () => {
    // 插入版本号记录
    upsertOneSyncTime("sqliteDBVersion", LOCAL_DB_VERSION)
    // 清空数据库后不再重置增量时间
    upsertOneSyncTime("isFullRenewal", FULL_RENEWAL)
    // 插入版本号记录
    upsertOneSyncTime("queueTaskDB", LOCAL_QUEUE_TASK_DB_VERSION)
  }

  // 首次登录
  if (!sqliteDBVersion) {
    initSyncTime()

    return
  }

  // 根据版本号确认是否重置数据库
  if (sqliteDBVersion !== LOCAL_DB_VERSION) {
    // 清空数据库
    await clearLocalDBCache()
    // 重新初始化数据库
    await initSQLiteDB()
    // 延迟插入
    requestAnimationFrame(() => {
      initSyncTime()
    })

    return
  }

  // 获取用户任务队列表
  const queueTaskDBVersion = await getOneSyncTime("queueTaskDB")

  // console.log(queueTaskDBVersion, "queueTaskDBVersion")

  if (queueTaskDBVersion !== LOCAL_QUEUE_TASK_DB_VERSION) {
    // 重置任务队列表
    await resetDBQueueTask()
    // 插入版本号记录
    upsertOneSyncTime("queueTaskDB", LOCAL_QUEUE_TASK_DB_VERSION)
  }

  // 设置一次全量更新
  const isFullRenewal = await getOneSyncTime("isFullRenewal")

  if (isFullRenewal !== FULL_RENEWAL) {
    // 重置增量时间表
    await resetSyncTime()
    initSyncTime()

    return
  }
}

export const login: LoginFunction = async ({
  loginType,
  loginInfo,
  areaCode,
  code,
  password,
  verificationCodeType,
  loginFailVerifyCode,
  randstr,
  ticket,
  captchaVerifyParam,
}: TLogin) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = password && (await encryptPassword(encryptKey, password))
  let result

  if (!loginFailVerifyCode) {
    result = await authClient.account.loginV5({
      areaCode,
      captchaVerifyParam,
      code,
      encryptKey,
      loginInfo,
      loginType,
      randstr,
      ticket,
      verificationCodeType,
      password: encryptedPassword,
    })
  } else {
    result = await authClient.account.loginV4({
      areaCode,
      code,
      encryptKey,
      loginInfo,
      loginType,
      verificationCodeType,
      password: encryptedPassword,
      loginFailVerifyCode,
    })
  }

  if (result) {
    const { token, userUID, nickname, userName, avatar } = result

    session.signIn(token, result)

    await initUserSqlite()
    // 记录用户登录账号
    await addLoginAndUser({
      password,
      loginType,
      loginAccount: loginInfo,
    })

    userModule.dispatch(
      updateUser(userUID, {
        id: userUID,
        nickname,
        username: userName,
        avatar,
        roleName: result?.roleName,
        roleNameEn: result?.roleNameEn,
      }),
    )
  }

  return result
}

export const register = async ({
  loginType,
  loginInfo,
  areaCode,
  code,
  password,
  inviteCode,
}: Omit<TRegister, "encryptKey">) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = password && (await encryptPassword(encryptKey, password))

  const result = await authClient.account.register({
    loginType,
    loginInfo,
    areaCode,
    code,
    encryptKey,
    inviteCode,
    password: encryptedPassword,
  })

  if (result) {
    const { token, userUID, nickname, userName, avatar } = result

    weakPasswordManager.setPassword(password, userUID as string)

    session.signIn(token, result)

    await initUserSqlite()
    // 记录用户登录账号
    await addLoginAndUser({
      password,
      loginType,
      loginAccount: loginInfo,
    })

    userModule.dispatch(
      updateUser(userUID, {
        id: userUID,
        nickname,
        username: userName,
        avatar,
      }),
    )
  }

  return result
}

export const accountClose = async ({ loginType, loginInfo, password }: Omit<TAccountClose, "encryptKey">) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = password && (await encryptPassword(encryptKey, password))

  return await authClient.account.accountClose({
    loginType,
    loginInfo,
    encryptKey,
    password: encryptedPassword,
  })
}

export const applyUnban = async ({ banType, code }: Omit<ApplyUnbanType, "encryptKey">) => {
  return await authClient.account.applyUnban({
    banType,
    code,
  })
}

export const resetPassword = async ({
  password,
  type,
  areaCode,
  loginType,
  loginInfo,
  code,
}: Omit<TResetPassword, "encryptKey">) => {
  const encryptKey = await authClient.login.generateEncryptKeyV2()
  const encryptedPassword = password && (await encryptPassword(encryptKey, password))

  return await authClient.account.resetPassword({
    loginType,
    loginInfo,
    encryptKey,
    password: encryptedPassword,
    type,
    areaCode,
    code,
  })
}

// 安全码登录
export const securityCodeLogin = async ({ scKey, securityCode }: { scKey?: string; securityCode?: string }) => {
  if (!scKey || !securityCode) return

  try {
    const encryptKey = await authClient.login.generateEncryptKeyV2()
    const encryptedSecurityCode = encryptPassword(encryptKey, securityCode)

    const result = await authClient.account.securityCodeLogin({
      scKey,
      encryptKey,
      securityCode: encryptedSecurityCode,
    })

    return result
  } catch (error: any) {
    console.log(error.message)
    throw error
  }
}
