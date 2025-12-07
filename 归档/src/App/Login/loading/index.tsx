import React, { useEffect } from "react"
import { useNavigate } from "react-router"
import Storage from "store"

import { useGetUserById } from "~/hooks"
import { session } from "~/session"
import { Image, Box } from "~/system"
import { encrypt, resizeElectronMaxWindow, getOneUserById, makeFileUrl } from "~/utils"

export default () => {
  const navigate = useNavigate()
  const user = useGetUserById(session.userId)

  useEffect(() => {
    resizeElectronMaxWindow().then(() => {
      navigate("/conversation")
    })
  }, [])

  if (window.__ELECTRON_CONTEXT_BRIDGE__) {
    window.__ELECTRON_CONTEXT_BRIDGE__.readFileById({
      userId: encrypt(session.userId),
      corporateNumber: Storage.get("CORPORATE_NUMBER"),
    })
  }

  return (
    <Box fontSize={14}>
      {user?.avatar && (
        <>
          <Box textAlign="center">
            <Image width={56} height={56} src={makeFileUrl(user?.avatar)} />
          </Box>
          <Box textAlign="center" mt={5} mb={10} color="#4791FF">
            {user?.nickname}
          </Box>
        </>
      )}
      <Box>登录中...</Box>
    </Box>
  )
}
