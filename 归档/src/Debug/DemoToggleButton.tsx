import { Button } from "~/components"

export const DemoToggleButton: React.FC<{
  state: boolean
  truthyValue: string
  falsyValue: string
  onClick: React.MouseEventHandler<HTMLButtonElement>
}> = ({ state, truthyValue, falsyValue, onClick }) => (
  <Button color={state ? "PRIMARY" : "SECONDARY"} onClick={onClick}>
    {state ? truthyValue : falsyValue}
  </Button>
)
