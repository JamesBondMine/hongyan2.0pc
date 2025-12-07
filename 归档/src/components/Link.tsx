import { Link as SystemLink } from "~/system"

/**
 * 链接属性，等同于系统链接属性
 */
export type LinkProps = React.ComponentProps<typeof SystemLink>

/**
 * 链接
 *
 * @param props 链接属性
 * @returns 链接节点
 */
export const Link: React.FC<LinkProps> = ({ children, ...linkBaseProps }) => {
  return (
    <SystemLink sx={{ cursor: "pointer", color: "primary.main" }} {...linkBaseProps}>
      {children}
    </SystemLink>
  )
}
