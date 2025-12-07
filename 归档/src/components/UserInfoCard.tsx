import { useToggle } from "ahooks"
import React, { Key, useCallback, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { User, UserDisableStatus } from "~/entities"
import { useFlashToast, useGetUserDisplayName, useIsMobile, useStopPropagation } from "~/hooks"
import { session } from "~/session"
import { Box, Grid, Input, Label } from "~/system"
import { convertHEICtoPNG } from "~/utils"

import { ReactComponent as UpdateNicknameIcon } from "./assets/icon-update-nickname.svg"
import lightCameraPng from "./assets/light-camera.png"
import { AvatarCropping } from "./AvatarCropping"
import { AvatarModal } from "./AvatarModal"
import { Card } from "./Card"
import { EntityAvatar } from "./EntityAvatar"

/**
 * 用户信息卡片属性
 */
export type UserInfoCardProps = {
  // 用户 entity
  user: User
  // 卡片附加节点
  cardAddonNode?: React.ReactNode
  // 是否是用户菜单
  isUserMenu?: boolean
  // 更新用户昵称回调
  onUpdateNickname?: (nickname: string) => Promise<boolean>
  // 更新用户头像回调
  onUpdateAvatar?: (avatar: File) => Promise<boolean>
  // 头像图片弹窗是否可以展示
  isShowAvatarModal?: boolean
}

/**
 * 用户信息卡片
 *
 * @param props 用户信息卡片属性
 * @returns 用户信息卡片节点
 */
export const UserInfoCard: React.FC<UserInfoCardProps> = ({
  user,
  isUserMenu,
  cardAddonNode,
  onUpdateNickname,
  onUpdateAvatar,
  isShowAvatarModal = false,
}) => {
  const { t } = useTranslation()
  const flashToast = useFlashToast()
  const isMobile = useIsMobile()
  const inputRef = useRef<HTMLInputElement>(null)
  // 控制图片裁剪的显示隐藏
  const [avatarCroppModel, setAvatarCroppModel] = useState<File>()
  const [showUpdateNicknameInput, { setLeft: closeUpdateNicknameInput, setRight: openUpdateNicknameInput }] =
    useToggle(false)
  const onUpdateNicknameIconClick = useStopPropagation(openUpdateNicknameInput)
  // 控制头像图片的弹窗
  const [avatarOpen, setAvatarOpen] = useState(false)

  // 输入框按下回车时提交
  const onUpdateNicknameInputKeyDown = useCallback(
    (e: React.KeyboardEvent<HTMLInputElement>) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault()

        if (inputRef.current) {
          // 过滤单引号
          const filteredValue = inputRef.current.value.replace(/'/g, "")

          if (filteredValue && onUpdateNickname) {
            void onUpdateNickname(filteredValue)
          }
        }

        closeUpdateNicknameInput()
      }
    },
    [onUpdateNickname, closeUpdateNicknameInput],
  )

  // 输入框失焦时提交
  const onUpdateNicknameInputBlur = useCallback(() => {
    if (inputRef.current) {
      // 过滤单引号
      const filteredValue = inputRef.current.value.replace(/'/g, "")

      if (filteredValue && onUpdateNickname) {
        onUpdateNickname(filteredValue)
      }
    }

    closeUpdateNicknameInput()
  }, [onUpdateNickname, closeUpdateNicknameInput])

  // 上传群头像
  const [selectedFile, setSelectedFile] = useState<Key | null>(null)
  const onUpdateAvatarInputChange = useCallback(
    async (e: React.ChangeEvent<HTMLInputElement>) => {
      setSelectedFile(null)
      const newFile = e.target.files?.item(0)

      if (!newFile) return

      // 检查上传的图片后缀是否为heic
      const outputNewFile = await convertHEICtoPNG(newFile)

      setSelectedFile(new Date() as unknown as Key)
      outputNewFile && onUpdateAvatar && setAvatarCroppModel(outputNewFile)
    },
    [onUpdateAvatar],
  )
  // 控制AvatarCroppModel的隐藏
  const closeUpdateisShowavatar = () => {
    setAvatarCroppModel(undefined)
    setSelectedFile(null)
  }
  const getUserDisplayName = useGetUserDisplayName()

  const userName = useMemo(() => {
    return getUserDisplayName(user)
  }, [user])

  async function copyText(text: string) {
    try {
      await navigator.clipboard.writeText(text)
      flashToast(t("复制成功"))
    } catch (e: any) {
      console.log(e)
    }
  }

  const onCloseModal = useCallback(() => {
    setAvatarOpen(false)
  }, [])

  if (!user) return null

  return (
    <Card
      width={isMobile ? "100%" : "auto"}
      flexDirection={`${isUserMenu ? "row-reverse" : "row"}`}
      avatarNode={
        <Grid
          container
          sx={
            onUpdateAvatar && {
              position: "relative",
              ".upload-avatar-icon": {
                display: "flex",
              },
            }
          }
        >
          {avatarCroppModel && (
            <AvatarCropping file={avatarCroppModel} onUpdateAvatar={onUpdateAvatar} onClose={closeUpdateisShowavatar} />
          )}
          {avatarOpen && <AvatarModal user={user} onCloseModal={onCloseModal} />}
          <EntityAvatar
            entity={user}
            size={40}
            onClick={() => {
              if (isShowAvatarModal) {
                setAvatarOpen(true)
              }
            }}
          />
          <Label
            className="upload-avatar-icon"
            sx={{
              cursor: "pointer",
              display: "none",
              position: "absolute",
              zIndex: 10,
              top: -7,
              right: 0,
            }}
          >
            <img alt="" src={lightCameraPng} style={{ width: 16 }} />

            <Input
              sx={{ display: "none" }}
              slotProps={{ input: { accept: "image/*", multiple: false } }}
              type="file"
              onChange={onUpdateAvatarInputChange}
              key={selectedFile} // 添加一个key属性以便重置文件输入框
            />
          </Label>
        </Grid>
      }
      titleNode={
        <Grid
          container
          alignItems="center"
          justifyContent="center"
          whiteSpace="nowrap"
          color="userInfoCard.foregroundTitle"
          typography="userInfoCardTitle"
          gap={4}
        >
          {showUpdateNicknameInput ? (
            <Input
              slotProps={{ input: { ref: inputRef, minLength: 0, maxLength: 30 } }}
              sx={{
                "& input": {
                  height: "18px",
                  mb: "8px",
                  width: "100%",
                  color: "userInfoCard.foregroundTitle",
                  typography: "userInfoCardTitle",
                },
              }}
              defaultValue={getUserDisplayName(user)}
              onKeyDown={onUpdateNicknameInputKeyDown}
              onBlur={onUpdateNicknameInputBlur}
              autoFocus={true}
            />
          ) : (
            <Box
              mb={8}
              sx={{
                wordBreak: "break-all",
                whiteSpace: "normal",
                display: "flex",
                cursor: `${user.id === session.userId ? "pointer" : "auto"}`,
                "&:hover .update-nickname-icon": {
                  display: `${user.id === session.userId ? "inline-block" : "none"}`,
                },
              }}
            >
              <Grid
                sx={{
                  display: "-webkit-box",
                  overflow: "hidden",
                  textOverflow: "ellipsis",
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: "vertical",
                }}
                onClick={() => copyText(userName)}
              >
                {userName === "文件助手" ? t("文件助手") : userName}
              </Grid>

              {!showUpdateNicknameInput && (
                <Grid
                  className="update-nickname-icon"
                  sx={{ display: "none" }}
                  onClick={onUpdateNicknameIconClick}
                  pl={8}
                >
                  <UpdateNicknameIcon />
                </Grid>
              )}
            </Box>
          )}
        </Grid>
      }
      contentNode={
        <Grid container={true} flexDirection="column" gap={8}>
          {getUserDisplayName(user) !== "文件助手" && user.id !== session.userId && (
            <Grid
              color="userInfoCard.foregroundContent"
              typography="userInfoCardContent"
              overflow="hidden"
              whiteSpace="nowrap"
              textOverflow="ellipsis"
              onClick={() => copyText(user.nickname)}
              sx={{
                cursor: "pointer",
                width: "133px",
              }}
            >
              {t("昵称")}: {user.nickname}
            </Grid>
          )}
          <Grid
            color="userInfoCard.foregroundContent"
            typography="userInfoCardContent"
            overflow="hidden"
            whiteSpace="nowrap"
            textOverflow="ellipsis"
            onClick={() => user.disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS && copyText(user.username)}
            sx={{
              cursor: "pointer",
            }}
          >
            {t("账号")}: {user.disableStatus !== UserDisableStatus.ACCOUNT_CANCELLATIONS && user.username}
          </Grid>
        </Grid>
      }
      cardAddonNode={cardAddonNode}
    />
  )
}
