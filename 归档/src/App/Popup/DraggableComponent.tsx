import Draggable from "react-draggable"

import { Grid } from "~/system"

export const DraggableComponent = (props: any) => {
  return (
    <Draggable bounds={{ right: 500, bottom: 300 }}>
      <Grid position={"absolute"} left={0} top={0} zIndex={999}>
        {props.children}
      </Grid>
    </Draggable>
  )
}
