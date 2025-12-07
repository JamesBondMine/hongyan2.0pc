import { CreateTextVerCodeType } from "../java/auth-sdk/VerificationCodeService"

/**
 * 获取验证码
 */
export type GetVerificationCodeFunction = () => Promise<string>

/**
 * 校验验证码
 *
 * @param verificationCode 验证码
 */
export type VerifyingVerificationCodeFunction = (verificationCode: string) => Promise<boolean>

// 验证码 - 安全相关
export type GetCreateTextVerCodeFunction = (loginName: string, type: CreateTextVerCodeType) => Promise<string>
