import { TranslationKey } from "~/i18n"
import { Box } from "~/system"

import emptyChatImageDark from "./assets/image-empty-contacts-dark.svg?url"
import emptyChatImageLight from "./assets/image-empty-contacts-light.svg?url"
import { EmptyImage } from "./EmptyImage"

/**
 * 空分组视图
 *
 * @returns 空分组视图节点
 */
type EmptyGroupingViewProps = {
  translationKey?: TranslationKey
} & React.ComponentProps<typeof Box>
export const EmptyGroupingView: React.FC<EmptyGroupingViewProps> = ({
  translationKey = "空分组提示语句",
  ...gridProps
}) => (
  <Box p={20} width="100%" height="100%" bgcolor="conversationView.background" {...gridProps}>
    <EmptyImage lightSrc={emptyChatImageLight} darkSrc={emptyChatImageDark} translationKey={translationKey} />
  </Box>
)
