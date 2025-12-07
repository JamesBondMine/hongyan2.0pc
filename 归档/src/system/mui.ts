import { ButtonUnstyled, InputUnstyled } from "@mui/base"
import {
  Box,
  Unstable_Grid as Grid,
  Theme,
  ThemeOptions,
  ThemeProvider,
  createTheme,
  styled,
  experimental_sx as sx,
} from "@mui/system"
import { deepmerge } from "@mui/utils"

export { Box, Grid, ThemeProvider, createTheme, deepmerge, styled, sx }
export type { Theme, ThemeOptions }

export const Input = styled(InputUnstyled)({})
export const Button = styled(ButtonUnstyled)({})
