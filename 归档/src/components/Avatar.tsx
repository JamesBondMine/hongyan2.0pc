import { forwardRef, useCallback, useMemo, useState } from "react"
import { ReactSVG } from "react-svg"

import { DEFAULT_FRIEND_ID, getSystemDefaultAvatars } from "~/constant"
import { useSettingState } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { useAppSelector } from "~/store"
import { Box, Grid, Image } from "~/system"
import { delayLogReport, LOG_TYPE } from "~/utils/logUpload"
import { findUserRole } from "~/utils/userRoleConfig"

import defaultFriendImage from "./assets/default-friend-avatar.png"
import defaultGroupImage from "./assets/default-group-avatar.png"
import defaultSystemImage from "./assets/default-system-avatar.png"
import type { IEntityWithAvatar } from "./EntityAvatar"

/**
 * 头像属性，可传入 Box 的属性
 */
export type AvatarProps = {
  // 头像 URL
  src?: string
  // 头像数据信息
  entity?: IEntityWithAvatar
  // 头像尺寸
  size?: number
  // 头像类别
  type?: CONVERSATION_TYPE
  // 默认头像
  default?: string
} & React.ComponentProps<typeof Box>

/**
 * 头像
 *
 * @param props 头像属性
 * @returns 头像节点
 */
export const Avatar = forwardRef<HTMLDivElement, AvatarProps>(
  ({ src, size, type, entity, ...boxProps }, forwardedRef) => {
    const [translateKey] = useSettingState("languageKey")

    const loadDefaultImage = useCallback((type?: CONVERSATION_TYPE) => {
      return (type === CONVERSATION_TYPE.GROUP ? defaultGroupImage : defaultFriendImage) ?? defaultFriendImage
    }, [])

    const onImageError = (e: React.SyntheticEvent<HTMLImageElement, Event>) => {
      // 头像加载失败，记录日志
      delayLogReport("头像加载失败", { url: transformedSrc, message: "请求图片失败" }, LOG_TYPE.SHORT_CONNECT)

      if (entity) {
        e.currentTarget.src =
          entity.id != DEFAULT_FRIEND_ID.SYSTEM_ANOUNCEMENT ? loadDefaultImage(type) : defaultSystemImage
      } else {
        e.currentTarget.src = loadDefaultImage(type)
      }
    }

    const [imageLoaded, setImageLoaded] = useState(false)
    const transformedSrc = useMemo(() => {
      if (entity && (entity.id || entity.targetId)) {
        const systemSvg = getSystemDefaultAvatars(entity.targetId ? entity.targetId : entity.id)

        if (systemSvg) return systemSvg
      }

      if (src) return src

      if (type === CONVERSATION_TYPE.GROUP) return defaultGroupImage

      return defaultFriendImage
    }, [src, type, entity?.id])

    const isSvg = useMemo(() => {
      if (!transformedSrc) return false

      return transformedSrc.endsWith(".svg")
    }, [transformedSrc])

    const { roleListObj } = useAppSelector((state) => state.roleList)

    const currentUserRole = !entity?.hiddenRoleLabel && findUserRole(roleListObj, entity?.roleId as number)

    return (
      <Box position="relative">
        <Box
          ref={forwardedRef}
          className="zero-avatar"
          display="flex"
          alignItems="center"
          justifyContent="center"
          overflow="hidden"
          width={size}
          height={size}
          borderRadius="50%"
          {...boxProps}
          position="relative"
          data-webkit-app-region-drag={false}
        >
          {isSvg ? (
            <Grid
              className={"svg-avatar-container"}
              container
              justifyContent={"center"}
              alignItems={"center"}
              sx={{
                "&.svg-avatar-container div": {
                  display: "flex",
                  justifyContent: "center",
                  alignItems: "center",
                },
              }}
            >
              <ReactSVG
                src={transformedSrc}
                beforeInjection={(svg) => {
                  svg.setAttribute("style", "width: 100%;height:100%;")
                }}
              />
            </Grid>
          ) : (
            <Image
              src={transformedSrc}
              sx={{ width: "100%", height: "100%", objectFit: "fill", position: "absolute", zIndex: 2 }}
              onLoad={() => {
                setImageLoaded(true)
              }}
              onError={onImageError}
            />
          )}
        </Box>
        {currentUserRole && currentUserRole.showRoleName && (
          <Grid
            sx={{
              position: "absolute",
              left: "50%",
              bottom: 0,
              zIndex: 1,
              marginLeft: -21,
              backgroundColor: "#EAB243",
              fontSize: 8,
              lineHeight: "14px",
              width: 42,
              height: 14,
              wordBreak: "keep-all",
              color: "#fff",
              textAlign: "center",
              borderRadius: 10,
            }}
          >
            {translateKey === "zh-Hans" ? currentUserRole.roleName : currentUserRole.enName}
          </Grid>
        )}
      </Box>
    )
  },
)
