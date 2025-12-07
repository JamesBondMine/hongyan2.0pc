import { Toast } from "~/components"
import { useAllToasts } from "~/hooks"

/**
 * Toast 容器
 *
 * @returns Toast 容器节点
 */
export const Toasts: React.FC = () => {
  const toasts = useAllToasts()

  return (
    <>
      {Object.values(toasts).map((toast) => {
        if (!toast) {
          return null
        }

        return <Toast key={toast.id} toast={toast} placementX="CENTER" placementY="MIDDLE" />
      })}
    </>
  )
}
