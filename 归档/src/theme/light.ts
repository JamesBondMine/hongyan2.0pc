import { createTheme, deepmerge, ThemeOptions } from "~/system"

import { baseThemeOptions } from "./base"

/**
 * 白天风格选项
 */
const lightThemeOptions: ThemeOptions = deepmerge(
  {
    palette: {
      mode: "light",
      common: {
        foreground: "#333333",
        background: "#FFFFFF",
        backgroundSelected: "#F2F4F5",
      },
      secondary: {
        main: "#F4F5F6",
        contrastText: "#333333",
      },
      error: {
        main: "#ff333319",
        contrastText: "#FFFFFF",
      },
      disabled: {
        background: "#EEF0F1",
      },
      appBackground:
        "linear-gradient(194.22deg, #e7effc -2.73%, rgba(255, 255, 255, 0) 81.31%), linear-gradient(203.44deg, #f3d3d3 21.66%, #f1ead8 41.43%, #f7f7ff 66.38%, #f9f4ff 109.38%), black",
      appSearchInput: {
        background: "#F2F5FB",
        foregroundIcon: "#93ACD1",
        foregroundInput: "#666666",
        foregroundInputPlaceholder: "#999999",
        foregroundClearIcon: "#B1B1B1",
      },
      panelControlButton: {
        foreground: "#666666",
        foregroundSelected: "#4791FF",
      },
      avatar: {
        background: "#4791FF",
      },
      card: {
        backgroundSelected: "#F2F4F5",
        backgroundHover: "#F9FAFC",
      },
      confirmationModal: {
        foregroundTitle: "#333333",
        foregroundContent: "#666666",
        btnActive: "#02A7F0",
      },
      contextMenu: {
        foreground: "#666666",
        background: "#FFFFFF",
        border: "#E8E8E8",
      },
      conversationView: {
        background: "#F6F7F8",
      },
      dialog: {
        foregroundTitle: "#333333",
        foregroundContent: "#666666",
        border: "#E8E8E8",
      },
      divider: {
        border: "#F0F0F0",
      },
      emojiPicker: {
        foregroundTitle: "#999999",
        background: "#FFFFFF",
        borderColor: "#CDCDCD",
      },
      friendChatView: {
        background: "#f6f7f8",
        foreground: "#333333",
        border: "#E6E6E6",
      },
      friendsListDivider: {
        border: "#F6F6F6",
      },
      outgoingMessageContent: {
        foreground: "#FFFFFF",
        background: "#4791FF",
        border: "#EDEDEE",
      },
      incomingMessageContent: {
        foreground: "#333333",
        background: "#FFFFFF",
        border: "#EDEDEE",
      },
      messageForwardDialog: {
        background: "#F6F7F8",
        cancelButtonBackground: "#FFFFFF",
        foregroundInputPlaceholder: "#999999",
      },
      modal: {
        backgroundBackdrop: "#00000066",
      },
      scrollbar: {
        backgroundThumb: "#D0D2D4",
      },
      searchInput: {
        background: "#F6F7F8",
        foregroundInputPlaceholder: "#999999",
      },
      sendMessageTextArea: {
        border: "#CDCDCD",
        referenceForeground: "#999999",
        referenceBackground: "#F6F7F8",
        referenceIndicatorForeground: "#4791FF",
        iconForegroundActivated: "#FFFFFF",
        iconBackgroundActivated: "#4791FF",
      },
      toast: {
        foreground: "#FFFFFF",
        background: "#000000A3",
      },
      entityCard: {
        foregroundTitle: "#333333",
        foregroundContent: "#999999",
      },
      userInfoCard: {
        foregroundTitle: "#333333",
        foregroundContent: "#666666",
      },
      usersSelectionModal: {
        background: "#F6F7F8",
        border: "#EDEDEE",
      },
      viewDivider: {
        border: "#E6E6E6",
      },
      settings: {
        foreground: "#000000",
      },
      groupAnnouncement: {
        background: "#EBEEF7",
        border: "#E0E8F9",
        foregroundTitle: "#4791FF",
        foregroundContent: "#666666",
      },
      groupAnnouncementDetailsModal: {
        foregroundTitle: "#333333",
        foregroundContent: "#666666",
        skeletonButtonColor: "#4791FF",
        cancelButtonBackground: "#F4F5F6",
        cancelButtonForeground: "#333333",
      },
      groupMemberActionBtn: {
        hoveredBgColor: "#E2E2E2",
      },
      groupDisbanded: {
        foregroundTitle: "#333333",
        foregroundContent: "#999999",
      },
      formInput: {
        foreground: "#333333",
      },
      globalSearchTitle: {
        foregroundTitle: "#000000",
        backgroundColorDivider: "#ECECEC",
      },
      expandAll: {
        foreground: "#999999",
      },
      friendProfileDialog: {
        backgroundColorBlockStatusTips: "#F2F4F5",
      },
      fileMessageFragment: {
        borderColor: "#EDEDEE;",
        bgcolor: "#FFF",
        mainFontColor: "#181C2F",
      },
      locationMessageFragment: {
        bgColor: "#FFF",
        titleColor: "#333",
        descriptionColor: "#999",
      },
      cardMessageFragment: {
        bgcolor: "#FFF",
        foregroundTitle: "#999",
      },
      progress: {
        bgcolor: "#0000007F",
        color: "#FFF",
      },
      sendFilePicker: {
        foregroundTitle: "#999999",
        background: "#FFFFFF",
        borderColor: "#CDCDCD",
      },
      atMemberMenu: {
        foregroundTitle: "#999999",
        background: "#FFFFFF",
        borderColor: "#CDCDCD",
      },
      shareUsersSelectionModal: {
        cardBg: "#F6F7F8",
        background: "#F6F7F8",
        border: "#EDEDEE",
      },
      onlineStatus: {
        background: "#01BC46",
        borderColor: "#FFFFFF",
      },
      chatSideBar: {
        secondColor: "#999",
      },
      outgoingVoiceMessageFragment: {
        foreground: "#FFFFFF",
        background: "#4791FF",
        border: "#EDEDEE",
        audioPlayIcon: "#FFFFFF",
        musicalFirrBackground: "#FFFFFF",
      },
      incomingVoiceMessageFragment: {
        foreground: "#4791FF",
        background: "#FFFFFF",
        border: "#EDEDEE",
        audioPlayIcon: "#4791FF",
        musicalFirrBackground: "#4791FF",
      },
      groupSending: {
        addTextColor: "#333",
        border: "#EAEAEA",
        reupload: {
          color: "#FFF",
          bgcolor: "#000000B2",
        },
        fragment: {
          bgcolor: "#FFF",
          secondColor: "#999",
          borderColor: "#E8E8E8",
          deleteColor: "#666",
          addButton: {
            color: "#FFF",
          },
          deleteButton: {
            color: "#FFF",
            bgcolor: "#F2F4F5",
            outerBgcolor: "#FFF",
          },
        },
        addSideBar: {
          bgcolor: "#FFF",
        },
        userListSideBar: {
          bgcolor: "#FFF",
        },
        reSendButton: {
          color: "#FFF",
        },
        sendButton: {
          bgcolor: "#FFF",
          boxShadow: "0px -3px 40px rgba(157, 148, 160, 0.12);",
        },
      },
      multipleSelect: {
        selectBgColor: "#E7EAEF",
        bottomBar: {
          bgcolor: "#FFF",
        },
      },
      forwardMessage: {
        bgcolor: "#FFF",
        messageListItem: {
          color: "#999",
        },
      },
      forwardMessageRecordModal: {
        bgcolor: "#f6f7f8",
        title: {
          color: "#333",
        },
        messageRecordItem: {
          borderColor: "#F6F6F6",
        },
      },
      favorites: {
        color: "#333",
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
        backgroundColor: "#FFFFFF",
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
        colorFF60: "#FFFFFF99",
        bottomBgcolor: "#414851",
        bottomColor: "#CFD2D7",
      },
      //自定义链接
      linkContainer: {
        icon: {
          color: "#999",
          activeColor: "#4791FF",
          bgcolor: "transparent",
          activeBgcolor: "#4791FF33",
        },
        linkItem: {
          color: "#333",
          activeColor: "#4791FF",
          bgcolor: "transparent",
          activeBgcolor: "#4791FF33",
        },
        addOrEditLinkModal: {
          title: {
            color: "#333",
          },
          form: {
            bg: "#f3f5f8",
          },
        },
        settings: {
          bgcolor: "#FFF",
          borderColor: "#F6F6F6",
          editColor: "#CCC",
          deleteColor: "#FF504E",
          disabledColor: "#CCC",
        },
      },
      settingsCell: {
        foreground: "#000000",
        foregroundTitle: "#333333",
        foregroundContent: "#999999",
        foregroundPassword: "#333333",
      },
      quickApplicationDialog: {
        foregroundTitle: "#333333",
        background: "#FFFFFF",
        boxShadow: "0px 0px 12px 0px #4791FF26",
        addBackground: "#F5F5F5",
        foregroundSubTitle: "#333333",
        foregroundItemText: "#333333",
      },
    },
  },
  baseThemeOptions,
)
export const lightTheme = createTheme(lightThemeOptions)
