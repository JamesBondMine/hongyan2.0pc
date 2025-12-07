import { useNavigate } from "react-router"
import { Navigate, Outlet } from "react-router-dom"

import Layout from "~/App/Layout/Layout"
import { Popup } from "~/App/Popup"
import { session } from "~/session"
import { resizeElectronMinWindow } from "~/utils"

import { useInitApp } from "./useInitApp"

export const App = () => {
  const initialized = useInitApp()

  // 因react-router v6版本废弃createBrowserHistory，因此router-context外使用navigate需挂载至全局
  window.globalNavigate = useNavigate()

  if (!initialized) {
    return null
  }

  if (!session.token) {
    resizeElectronMinWindow()

    return <Navigate to="/login/network" />
  }

  return (
    <Layout>
      <Outlet />
      <Popup />
    </Layout>
  )
}
