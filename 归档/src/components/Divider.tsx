import { Box } from "@mui/system"

/**
 * 分隔符属性，可传入 Box 的属性
 */
export type DividerProps = React.ComponentProps<typeof Box>

/**
 * 分隔符
 *
 * @param props 分隔符属性
 * @returns 分隔符节点
 */
export const Divider: React.FC<DividerProps> = ({ ...boxProps }) => (
  <Box className="zero-divider" display="block" my={20} borderBottom={0.5} borderColor="divider.border" {...boxProps} />
)
