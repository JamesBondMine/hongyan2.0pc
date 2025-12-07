import { throttle } from "lodash"
import { useState, useEffect } from "react"
import { useLocation, useMatch, useMatches, useOutlet, useParams } from "react-router"

export const useIsCurRoute = (props: { path: string }) => {
  // const params = useParams()
  const location = useLocation()
  // const matchData = useMatch(props.path)
  //  :type/:userId/conversation
  // const matchData = useMatch("/grouping/:type/:userId/conversation")
  // const matchData1 = useMatches()
  // const outlet = useOutlet()

  // console.log("matchData::", matchData, props.path)
  // console.log("matchData1::", matchData1, props.path)
  // console.log("outlet::", outlet, props.path)

  const isCurPath = props.path && location.pathname.endsWith(props.path)

  return isCurPath
}
