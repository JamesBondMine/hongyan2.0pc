import { ReactNode } from "react"
import Storage from "store"

import { ApplyUpdate } from "~/StateManager"
import { getFullAppVersion } from "~/utils/common"

export const UpdateDot = (props: { children: ReactNode }) => {
  const { children } = props
  const applyUpdate: ApplyUpdate | undefined = Storage.get("ApplyUpdate")
  const isShow = !!applyUpdate && applyUpdate.versionNumber !== getFullAppVersion()

  return (
    <div style={{ position: "relative" }}>
      {isShow && (
        <div
          style={{
            position: "absolute",
            height: 6,
            width: 6,
            background: "#FF3B30",
            borderRadius: "50%",
            left: "calc(100% + 1px)",
          }}
        />
      )}
      {children}
    </div>
  )
}
