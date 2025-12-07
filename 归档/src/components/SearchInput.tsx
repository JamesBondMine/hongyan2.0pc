import { forwardRef } from "react"

import { Grid, Input } from "~/system"

import { ReactComponent as SearchIcon } from "./assets/icon-search-emoji.svg"

/**
 * 搜索输入框属性，等同于 Input 的属性
 */
export type SearchInputProps = React.ComponentProps<typeof Input>

/**
 * 搜索输入框
 *
 * @param props 搜索输入框属性
 * @returns 搜索输入框节点
 */
export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>((inputProps, forwardedRef) => {
  return (
    <Grid
      container
      flexGrow={1}
      flexWrap="nowrap"
      alignItems="center"
      bgcolor="searchInput.background"
      height={32}
      px={17}
      borderRadius={15}
      gap={8}
      sx={{
        "& input": {
          display: "flex",
          width: "100%",
          typography: "searchInput",
          color: "common.foreground",
          "&::placeholder": {
            color: "searchInput.foregroundInputPlaceholder",
          },
        },
      }}
    >
      <Grid container alignItems="center">
        <SearchIcon />
      </Grid>
      <Grid alignItems="center" flexGrow={1} className="input">
        <Input ref={forwardedRef} {...inputProps} />
      </Grid>
    </Grid>
  )
})
