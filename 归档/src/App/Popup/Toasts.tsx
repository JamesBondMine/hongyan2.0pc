import { Toast } from "~/components"
import { useAllToasts, useGeometry } from "~/hooks"

/**
 * Toast 容器
 *
 * @returns Toast 容器节点
 */
export const Toasts: React.FC = () => {
  const geometry = useGeometry(document.getElementById("layout-view"))
  const toasts = useAllToasts()

  // const viewKey = useSetting("viewKey")

  // if (viewKey === "ACCOUNT_SECURITY") {
  //   return (
  //     <>
  //       {Object.values(toasts).map((toast) => {
  //         if (!toast) {
  //           return null
  //         }

  //         return (
  //           <Toast
  //             key={toast.id}
  //             toast={toast}
  //             placementX="CENTER"
  //             placementY="MIDDLE"
  //             style={{ transform: "translateX(-50%) translateY(-50%) translateY(-10vh)" }}
  //           />
  //         )
  //       })}
  //     </>
  //   )
  // }

  if (!geometry) {
    return null
  }

  return (
    <>
      {Object.values(toasts).map((toast) => {
        if (!toast) {
          return null
        }

        return (
          <Toast
            key={toast.id}
            toast={toast}
            anchorX={geometry.center}
            anchorY={geometry.middle}
            placementX="CENTER"
            placementY="MIDDLE"
            offsetY="-40vh"
          />
        )
      })}
    </>
  )
}
