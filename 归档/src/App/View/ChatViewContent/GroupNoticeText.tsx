import { styled } from "@mui/system"

import { Grid } from "~/system"
import { useTheme } from "~/theme"
interface GroupNoticeTextProps {
  message: string
}
/**
 * 群公告消息文本
 * @constructor
 */
export const GroupNoticeText: React.FC<GroupNoticeTextProps> = ({ message }) => {
  const { theme } = useTheme()

  const EllipsisContainer = styled(Grid)`
    max-width: 450px;
    color: ${theme.palette.favorites.color};
    text-overflow: ellipsis;
    line-height: 20px;
    font-size: 14px;
    cursor: text;
    user-select: text;
    overflow: hidden;
    display: -webkit-box;
    -webkit-line-clamp: 4;
    -webkit-box-orient: vertical;
    overflow-wrap: anywhere;
    word-break: break-all;
  `

  return <EllipsisContainer>{message}</EllipsisContainer>
}
