import ButtonUnstyled from "@mui/base/ButtonUnstyled"
import PopperUnstyled, { PopperPlacementType } from "@mui/base/PopperUnstyled"
import useAutocomplete, { UseAutocompleteProps } from "@mui/base/useAutocomplete"
import { styled } from "@mui/system"
import { unstable_useForkRef as useForkRef } from "@mui/utils"
import type { Instance } from "@popperjs/core"
import { t } from "i18next"
import * as React from "react"

import { ReactComponent as BackIcon } from "~/App/View/assets/icon-right-click.svg"
import { Grid } from "~/system"
import { nextTick } from "~/utils"

import { ReactComponent as SelectIcon } from "./assets/icon-select.svg"

export interface IOptionItemType {
  value: string | number
  label: string
}
type IProps = UseAutocompleteProps<IOptionItemType, false, false, false> & {
  style?: React.CSSProperties
  notFoundContent?: string
  placeholder?: string
}

const Autocomplete = React.forwardRef(function Autocomplete(props: IProps, ref: React.ForwardedRef<HTMLDivElement>) {
  const { disableClearable = false, disabled = false, readOnly = false, notFoundContent, placeholder, ...other } = props
  const {
    getRootProps,
    getInputProps,
    getPopupIndicatorProps,
    getClearProps,
    getListboxProps,
    getOptionProps,
    dirty,
    id,
    popupOpen,
    focused,
    anchorEl,
    setAnchorEl,
    groupedOptions,
  } = useAutocomplete({
    ...props,
    componentName: "BaseAutocompleteIntroduction",
  })
  const hasClearIcon = !disableClearable && !disabled && dirty && !readOnly
  const rootRef = useForkRef(ref, setAnchorEl)
  /** item列表引用 */
  const popperRef = React.useRef<Instance>(null)
  const [placement, setPlacement] = React.useState<PopperPlacementType>("bottom-end")

  // 阻止点击事件冒泡到其他地方
  function stopPropagation(event: React.MouseEvent<HTMLUListElement>) {
    event.stopPropagation()
  }
  // 监听选项窗体打开状态,
  // 当窗体打开时, 通过计算弹出的下拉菜单与窗口的相对定位, 切换弹窗向下或向上展示
  React.useEffect(() => {
    if (popupOpen) {
      nextTick(() => {
        const popoverEl: HTMLElement | undefined = popperRef.current?.state.elements.popper

        if (!popoverEl) return

        const rect = popoverEl.getBoundingClientRect()
        const windowHeight = window.innerHeight || document.documentElement.clientHeight
        const bottomVisible = rect.bottom >= 0 && rect.bottom <= windowHeight

        if (bottomVisible) {
          setPlacement("bottom-end")
        } else {
          setPlacement("top-end")
        }
      })
    }
  }, [popupOpen])

  // TODO 待优化
  const inputProps: any = getInputProps()

  return (
    <React.Fragment>
      <StyledAutocompleteRoot {...getRootProps(other)} ref={rootRef} className={focused ? "focused" : undefined}>
        <StyledInput id={id} disabled={disabled} readOnly={readOnly} placeholder={placeholder} {...inputProps} />
        {hasClearIcon && <StyledClearIndicator {...getClearProps()} />}
        <StyleIcon>
          <BackIcon
            style={{
              transform: popupOpen ? "rotate(-90deg)" : "rotate(90deg)",
            }}
          />
        </StyleIcon>
        <StyledPopupIndicator {...getPopupIndicatorProps()} className={popupOpen ? "popupOpen" : undefined} />
      </StyledAutocompleteRoot>
      {anchorEl ? (
        <PopperUnstyled
          open={popupOpen}
          anchorEl={anchorEl}
          placement={"bottom-end"}
          style={{ width: inputProps.ref?.current?.offsetWidth }}
          slots={{
            root: StyledPopper,
          }}
          modifiers={[
            { name: "flip", enabled: false },
            { name: "preventOverflow", enabled: false },
          ]}
        >
          <StyledListbox onClick={stopPropagation} {...getListboxProps()}>
            {(groupedOptions as IOptionItemType[]).map((option, index) => {
              const optionProps: any = getOptionProps({ option, index })

              return (
                <StyledOption key={index} {...optionProps}>
                  <Grid>{option.label}</Grid>
                  {optionProps["aria-selected"] && <SelectIcon width={16} style={{ marginRight: 7 }} />}
                </StyledOption>
              )
            })}

            {groupedOptions.length === 0 && (
              <StyledNoOptions>{notFoundContent || t("全局搜索结果为空提示语句")}</StyledNoOptions>
            )}
          </StyledListbox>
        </PopperUnstyled>
      ) : null}
    </React.Fragment>
  )
})

export default Autocomplete
export function AutocompleteIntroductionTest() {
  return <Autocomplete options={top100Films} />
}

const blue = {
  100: "#DAECFF",
  200: "#99CCF3",
  400: "#3399FF",
  500: "#007FFF",
  600: "#0072E5",
  700: "#0059B2",
  900: "#003A75",
}

const grey = {
  50: "#F3F6F9",
  100: "#E5EAF2",
  200: "#DAE2ED",
  300: "#C7D0DD",
  400: "#B0B8C4",
  500: "#9DA8B7",
  600: "#6B7A90",
  700: "#434D5B",
  800: "#303740",
  900: "#1C2025",
}
const StyleIcon = styled("span")(({ theme }) => ({
  position: "absolute",
  fontSize: "16px",
  right: "12px",
  top: "8px",
  color: theme.palette.mode === "dark" ? "#DBDBDB" : "#666666",
  transformOrigin: "center",
}))
const StyledAutocompleteRoot = styled("div")(
  ({ theme }) => `
  position:relative;
  font-family: 'IBM Plex Sans', sans-serif;
  font-weight: 400;
  border-radius: 8px;
  color: ${theme.palette.mode === "dark" ? grey[300] : grey[500]};
  background: ${theme.palette.mode === "dark" ? grey[900] : "#fff"};
  border: 1px solid ${theme.palette.mode === "dark" ? grey[700] : grey[200]};
  box-shadow: 0px 2px 4px ${theme.palette.mode === "dark" ? "rgba(0,0,0, 0.5)" : "rgba(0,0,0, 0.05)"};
  display: flex;
  // gap: 5px;
  // padding-right: 5px;
  overflow: hidden;
  margin-right: 5px;
  

  &.focused {
    border-color: ${blue[400]};
    box-shadow: 0 0 0 3px ${theme.palette.mode === "dark" ? blue[700] : blue[200]};
  }

  &:hover {
    background: ${theme.palette.mode === "dark" ? grey[800] : grey[50]};
    border-color: ${theme.palette.mode === "dark" ? grey[600] : grey[300]};
  }

  &:focus-visible {
    outline: 0;
  }
`,
)

const StyledInput = styled("input")(
  ({ theme }) => `
  font-size: 0.875rem;
  font-family: inherit;
  font-weight: 400;
  line-height: 1.5;
  color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
  background: inherit;
  border: none;
  border-radius: inherit;
  padding: 8px 12px;
  outline: 0;
  flex: 1 0 auto;
  &:disabled {
    color: ${theme.palette.mode === "dark" ? grey[600] : grey[400]};
    background: ${theme.palette.mode === "dark" ? grey[700] : grey[50]};
    cursor: not-allowed;
    }
`,
)

const StyledPopper = styled("div")`
  position: relative;
  z-index: 1001;
  width: 335px;
  @media (max-width: 620px) {
    width: 210px;
  }
`

const StyledListbox = styled("ul")(
  ({ theme }) => `
  position:absolute;
  left:0;
  right:0;
  width:100%;
  top:-10px;
  font-family: 'IBM Plex Sans', sans-serif;
  font-size: 0.875rem;
  box-sizing: border-box;
  padding: 10px;
  // margin: 12px 0;
  border-radius: 8px;
  overflow: auto;
  outline: 0px;
  max-height: 300px;
  z-index: 1;
  background: ${theme.palette.mode === "dark" ? grey[900] : "#fff"};
  border: 1px solid ${theme.palette.mode === "dark" ? grey[700] : grey[200]};
  color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
  box-shadow: 0px 4px 6px ${theme.palette.mode === "dark" ? "rgba(0,0,0, 0.3)" : "rgba(0,0,0, 0.05)"};
  &::-webkit-scrollbar {
    width: 6px;
  },
  &::-webkit-scrollbar-thumb {
    bgcolor: ${theme.palette.mode === "dark" ? "rgba(0,0,0, 0.3)" : "rgba(0,0,0, 0.05)"};
    borderRadius: 3px;
  }
  `,
)

const StyledOption = styled("li")(
  ({ theme }) => `
  display:flex;
  width:calc(100% - 16px);
  justify-content:space-between;
  align-items:center;
  list-style: none;
  padding: 8px;
  cursor: default;
  text-align:left;
  &:last-of-type {
    border-bottom: none;
  }

  &:hover {
    cursor: pointer;
  }


  // &[aria-selected=true]{
  //   background-color: ${theme.palette.mode === "dark" ? grey[800] : grey[100]};
  //   color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
  // }

  &.Mui-focused,
  &.Mui-focusVisible {
    background-color: ${theme.palette.mode === "dark" ? grey[800] : grey[100]};
    color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
  }

  &.Mui-focusVisible {
    box-shadow: 0 0 0 3px ${theme.palette.mode === "dark" ? blue[500] : blue[200]};
  }

  // &[aria-selected=true].Mui-focused,
  &[aria-selected=true].Mui-focusVisible{
    background-color: ${theme.palette.mode === "dark" ? grey[800] : grey[100]};
    color: ${theme.palette.mode === "dark" ? grey[300] : grey[900]};
  }
  `,
)

const StyledPopupIndicator = styled(ButtonUnstyled)(
  ({ theme }) => `
    outline: 0;
    box-shadow: none;
    border: 0;
    border-radius: 4px;
    background-color: transparent;
    align-self: center;
    padding: 0 2px;

    &:hover {
      background-color: ${theme.palette.mode === "dark" ? grey[700] : blue[100]};
      cursor: pointer;
    }

    & > svg {
      transform: translateY(2px);
    }

    &.popupOpen > svg {
      transform: translateY(2px) rotate(180deg);
    }
  `,
)

const StyledClearIndicator = styled(ButtonUnstyled)(
  ({ theme }) => `
    outline: 0;
    box-shadow: none;
    border: 0;
    border-radius: 4px;
    background-color: transparent;
    align-self: center;
    padding: 0 2px;

    &:hover {
      background-color: ${theme.palette.mode === "dark" ? grey[700] : blue[100]};
      cursor: pointer;
    }

    & > svg {
      transform: translateY(2px) scale(0.9);
    }
  `,
)

const StyledNoOptions = styled("li")`
  list-style: none;
  padding: 8px;
  cursor: default;
  width: "100%";
`

const top100Films = [
  { label: "The Shawshank Redemption", value: 1994 },
  { label: "The Godfather", value: 1972 },
  { label: "The Godfather: Part II", value: 1974 },
  { label: "The Dark Knight", value: 2008 },
  { label: "12 Angry Men", value: 1957 },
  { label: "Schindler's List", value: 1993 },
  { label: "Pulp Fiction", value: 1994 },
  {
    label: "The Lord of the Rings: The Return of the King",
    value: 2003,
  },
  { label: "The Good, the Bad and the Ugly", value: 1966 },
  { label: "Fight Club", value: 1999 },
  {
    label: "The Lord of the Rings: The Fellowship of the Ring",
    value: 2001,
  },
  {
    label: "Star Wars: Episode V - The Empire Strikes Back",
    value: 1980,
  },
  { label: "Forrest Gump", value: 1994 },
  { label: "Inception", value: 2010 },
  {
    label: "The Lord of the Rings: The Two Towers",
    value: 2002,
  },
  { label: "One Flew Over the Cuckoo's Nest", value: 1975 },
  { label: "Goodfellas", value: 1990 },
  { label: "The Matrix", value: 1999 },
  { label: "Seven Samurai", value: 1954 },
  {
    label: "Star Wars: Episode IV - A New Hope",
    value: 1977,
  },
  { label: "City of God", value: 2002 },
  { label: "Se7en", value: 1995 },
  { label: "The Silence of the Lambs", value: 1991 },
  { label: "It's a Wonderful Life", value: 1946 },
  { label: "Life Is Beautiful", value: 1997 },
  { label: "The Usual Suspects", value: 1995 },
  { label: "Léon: The Professional", value: 1994 },
  { label: "Spirited Away", value: 2001 },
  { label: "Saving Private Ryan", value: 1998 },
  { label: "Once Upon a Time in the West", value: 1968 },
  { label: "American History X", value: 1998 },
  { label: "Interstellar", value: 2014 },
  { label: "Casablanca", value: 1942 },
  { label: "City Lights", value: 1931 },
  { label: "Psycho", value: 1960 },
  { label: "The Green Mile", value: 1999 },
  { label: "The Intouchables", value: 2011 },
  { label: "Modern Times", value: 1936 },
  { label: "Raiders of the Lost Ark", value: 1981 },
  { label: "Rear Window", value: 1954 },
  { label: "The Pianist", value: 2002 },
  { label: "The Departed", value: 2006 },
  { label: "Terminator 2: Judgment Day", value: 1991 },
  { label: "Back to the Future", value: 1985 },
  { label: "Whiplash", value: 2014 },
  { label: "Gladiator", value: 2000 },
  { label: "Memento", value: 2000 },
  { label: "The Prestige", value: 2006 },
  { label: "The Lion King", value: 1994 },
  { label: "Apocalypse Now", value: 1979 },
  { label: "Alien", value: 1979 },
  { label: "Sunset Boulevard", value: 1950 },
  {
    label: "Dr. Strangelove or: How I Learned to Stop Worrying and Love the Bomb",
    value: 1964,
  },
  { label: "The Great Dictator", value: 1940 },
  { label: "Cinema Paradiso", value: 1988 },
  { label: "The Lives of Others", value: 2006 },
  { label: "Grave of the Fireflies", value: 1988 },
  { label: "Paths of Glory", value: 1957 },
  { label: "Django Unchained", value: 2012 },
  { label: "The Shining", value: 1980 },
  { label: "WALL·E", value: 2008 },
  { label: "American Beauty", value: 1999 },
  { label: "The Dark Knight Rises", value: 2012 },
  { label: "Princess Mononoke", value: 1997 },
  { label: "Aliens", value: 1986 },
  { label: "Oldboy", value: 2003 },
  { label: "Once Upon a Time in America", value: 1984 },
  { label: "Witness for the Prosecution", value: 1957 },
  { label: "Das Boot", value: 1981 },
  { label: "Citizen Kane", value: 1941 },
  { label: "North by Northwest", value: 1959 },
  { label: "Vertigo", value: 1958 },
  {
    label: "Star Wars: Episode VI - Return of the Jedi",
    value: 1983,
  },
  { label: "Reservoir Dogs", value: 1992 },
  { label: "Braveheart", value: 1995 },
  { label: "M", value: 1931 },
  { label: "Requiem for a Dream", value: 2000 },
  { label: "Amélie", value: 2001 },
  { label: "A Clockwork Orange", value: 1971 },
  { label: "Like Stars on Earth", value: 2007 },
  { label: "Taxi Driver", value: 1976 },
  { label: "Lawrence of Arabia", value: 1962 },
  { label: "Double Indemnity", value: 1944 },
  {
    label: "Eternal Sunshine of the Spotless Mind",
    value: 2004,
  },
  { label: "Amadeus", value: 1984 },
  { label: "To Kill a Mockingbird", value: 1962 },
  { label: "Toy Story 3", value: 2010 },
  { label: "Logan", value: 2017 },
  { label: "Full Metal Jacket", value: 1987 },
  { label: "Dangal", value: 2016 },
  { label: "The Sting", value: 1973 },
  { label: "2001: A Space Odyssey", value: 1968 },
  { label: "Singin' in the Rain", value: 1952 },
  { label: "Toy Story", value: 1995 },
  { label: "Bicycle Thieves", value: 1948 },
  { label: "The Kid", value: 1921 },
  { label: "Inglourious Basterds", value: 2009 },
  { label: "Snatch", value: 2000 },
  { label: "3 Idiots", value: 2009 },
  { label: "Monty Python and the Holy Grail", value: 1975 },
]
