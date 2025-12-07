import { createTheme, deepmerge, ThemeOptions } from "~/system"

import { baseThemeOptions } from "./base"

/**
 * 黑夜风格选项
 */
const darkThemeOptions: ThemeOptions = deepmerge(
  {
    palette: {
      mode: "dark",
      common: {
        foreground: "#FFFFFF",
        background: "#262626",
        backgroundSelected: "#464646",
      },
      secondary: {
        main: "#373737",
        contrastText: "#FFFFFF",
      },
      error: {
        main: "#FF3333",
        contrastText: "#FFFFFF",
      },
      disabled: {
        background: "#373737",
      },
      appBackground: "linear-gradient(222.27deg, #363C47 20.7%, #2B2F3B 59.83%, #464A53 78.7%, #13151B 93.21%);",
      appSearchInput: {
        background: "#9B9EA3",
        foregroundIcon: "#4C576A",
        foregroundInput: "#4C576A",
        foregroundInputPlaceholder: "#6F7887",
        foregroundClearIcon: "#FFFFFF7F",
      },
      panelControlButton: {
        foreground: "#FFFFFF",
        foregroundSelected: "#4791FF",
      },
      avatar: {
        background: "#4791FF",
      },
      card: {
        backgroundSelected: "#363D4E",
        backgroundHover: "#6B748B",
      },
      confirmationModal: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#DBDBDB",
        btnActive: "#02A7F0",
      },
      contextMenu: {
        foreground: "#FFFFFF",
        background: "#373737",
        border: "#4D4D4C",
      },
      conversationView: {
        background: "#1A1A1A",
      },
      dialog: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
        border: "#545454",
      },
      divider: {
        border: "#545454",
      },
      emojiPicker: {
        foregroundTitle: "#999999",
        background: "#262626",
        borderColor: "#5F5F5F",
      },
      friendChatView: {
        background: "#1A1A1A",
        foreground: "#FFFFFF",
        border: "#353535",
      },
      friendsListDivider: {
        border: "#303235",
      },
      outgoingMessageContent: {
        foreground: "#FFFFFF",
        background: "#4791FF",
        border: "#ADADAD",
      },
      incomingMessageContent: {
        foreground: "#FFFFFF",
        background: "#373737",
        border: "#4D4C4C",
      },
      messageForwardDialog: {
        background: "#373737",
        cancelButtonBackground: "#4F4E4E",
        foregroundInputPlaceholder: "#999999",
      },
      modal: {
        backgroundBackdrop: "#0000007F",
      },
      scrollbar: {
        backgroundThumb: "#646464",
      },
      searchInput: {
        background: "#373737",
        foregroundInputPlaceholder: "#999999",
      },
      sendMessageTextArea: {
        border: "#5F5F5F",
        referenceForeground: "#999999",
        referenceBackground: "#373737",
        referenceIndicatorForeground: "#4791FF",
        iconForegroundActivated: "#FFFFFF",
        iconBackgroundActivated: "#4791FF",
      },
      toast: {
        foreground: "#333333",
        background: "#9B9EA3",
      },
      entityCard: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
      },
      userInfoCard: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
      },
      usersSelectionModal: {
        background: "#373737",
        border: "#4D4C4C",
      },
      viewDivider: {
        border: "#393C42",
      },
      settings: {
        foreground: "#FFFFFF",
      },
      groupAnnouncement: {
        background: "#373737",
        border: "#4D4C4C",
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
      },
      groupAnnouncementDetailsModal: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
        skeletonButtonColor: "#4791FF",
        cancelButtonBackground: "#373737",
        cancelButtonForeground: "#FFFFFF",
      },
      groupMemberActionBtn: {
        hoveredBgColor: "#585858",
      },
      groupDisbanded: {
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
      },
      formInput: {
        foreground: "#333333",
      },

      globalSearchTitle: {
        foregroundTitle: "#FFFFFF",
        backgroundColorDivider: "#FFFFFF",
      },
      expandAll: {
        foreground: "#999999",
      },
      friendProfileDialog: {
        backgroundColorBlockStatusTips: "#545454",
      },
      fileMessageFragment: {
        borderColor: "#4D4C4C",
        bgcolor: "#373737",
        mainFontColor: "#FFF",
      },
      cardMessageFragment: {
        bgcolor: "#373737",
        foregroundTitle: "#999",
      },
      locationMessageFragment: {
        bgColor: "#F6F6F6",
        titleColor: "#333",
        descriptionColor: "#999",
      },
      progress: {
        bgcolor: "#FFFFFF0C",
        color: "#FFF",
      },
      sendFilePicker: {
        foregroundTitle: "#999999",
        background: "#262626",
        borderColor: "#373737",
      },
      atMemberMenu: {
        foregroundTitle: "#999999",
        background: "#262626",
        borderColor: "#373737",
      },
      shareUsersSelectionModal: {
        cardBg: "#373737",
        background: "#262626",
        border: "#4D4C4C",
      },
      onlineStatus: {
        background: "#01BC46",
        borderColor: "#FFFFFF",
      },
      chatSideBar: {
        secondColor: "#999",
      },
      voiceMessageFragment: {
        borderColor: "#EDEDEE;",
        background: "#FFF",
        mainFontColor: "#181C2F",
      },
      outgoingVoiceMessageFragment: {
        foreground: "#FFFFFF",
        background: "#4791FF",
        border: "#EDEDEE",
        audioPlayIcon: "#FFFFFF",
        musicalFirrBackground: "#FFFFFF",
      },
      incomingVoiceMessageFragment: {
        foreground: "#FFFFFF",
        background: "#373737",
        border: "#4D4C4C",
        audioPlayIcon: "#FFFFFF",
        musicalFirrBackground: "#FFFFFF",
      },
      groupSending: {
        addTextColor: "#FFF",
        border: "#EAEAEA",
        reupload: {
          color: "#FFF",
          bgcolor: "#000000B2",
        },
        fragment: {
          addButton: {
            color: "#FFF",
          },
          deleteButton: {
            color: "#FFF",
            bgcolor: "#FFF",
            outerBgcolor: "#FFF",
          },
          bgcolor: "#262626",
          secondColor: "#999",
          borderColor: "#E8E8E8",
          deleteColor: "#666",
        },
        addSideBar: {
          bgcolor: "#262626",
        },
        userListSideBar: {
          bgcolor: "#262626",
        },
        reSendButton: {
          color: "#FFF",
        },
        sendButton: {
          bgcolor: "#262626",
          boxShadow: "0px -3px 40px rgba(157, 148, 160, 0.12);",
        },
      },
      multipleSelect: {
        selectBgColor: "#E7EAEF",
        bottomBar: {
          //  TODO 颜色未定义
          bgcolor: "#FFF",
        },
      },
      forwardMessage: {
        bgcolor: "#FFF",
        messageListItem: {
          color: "#999999",
        },
      },
      forwardMessageRecordModal: {
        bgcolor: "#373737",
        title: {
          color: "#FFF",
        },
        messageRecordItem: {
          borderColor: "#F6F6F6",
        },
      },
      favorites: {
        color: "#fff",
        divider: "#e6e6e6",
        contentColor: "#999",
        corporateNumber: {
          helpColor: "#666666",
          titleColor: "#333333",
          descriptionColor: "#999999",
        },
      },
      helpModal: {
        titleColor: "#333333",
        textColor: "#000000",
        descriptionsColor: "#666666",
      },
      systemNotificationsFragment: {
        backgroundColor: "#373737",
        noticeColor: "#999999",
        timestampColor: "#999999",
      },
      systemNotificationDateilModal: {
        titleColor: "#000000",
        subtitleColor: "#4791FF",
        timestampColor: "#9F9F9F",
        noticeColor: "#000000",
      },
      voiceCallDialog: {
        mainBgcolor: "#4D5662",
        headerBgcolor: "#454F5C",
        mainColor: "#FFF",
      },
      settingsCell: {
        foreground: "#FFFFFF",
        foregroundTitle: "#FFFFFF",
        foregroundContent: "#999999",
        foregroundPassword: "#FFFFFF",
      },
      quickApplicationDialog: {
        foregroundTitle: "#FFFFFF",
        background: "#262626",
        boxShadow: "0px 0px 12px 0px #4791FF26",
        addBackground: "#F5F5F5",
        foregroundSubTitle: "#FFFFFF",
        foregroundItemText: "#FFFFFF",
      },
      linkContainer: {
        icon: {
          color: "#999",
          activeColor: "#4791FF",
          bgcolor: "transparent",
          activeBgcolor: "#4791FF33",
        },
        linkItem: {
          color: "#999",
          activeColor: "#4791FF",
          bgcolor: "transparent",
          activeBgcolor: "#4791FF33",
        },
        addOrEditLinkModal: {
          title: {
            color: "#999",
          },
          form: {
            bg: "#f3f5f8",
          },
        },
        settings: {
          bgcolor: "#262626",
          borderColor: "#F6F6F6",
          editColor: "#CCC",
          deleteColor: "#FF504E",
          disabledColor: "#CCC",
        },
      },
    },
  },
  baseThemeOptions,
)
export const darkTheme = createTheme(darkThemeOptions)
