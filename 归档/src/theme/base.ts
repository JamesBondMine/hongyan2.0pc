import type { ThemeOptions } from "~/system"

/**
 * 基础风格选项
 */
export const baseThemeOptions: ThemeOptions = {
  shape: { borderRadius: 1 },
  palette: {
    text: {
      foreground: "#999999",
    },
    primary: {
      main: "#4791FF",
      buttonIcon: "#4791FF",
      contrastText: "#FFFFFF",
      foregroundTag: "#FFFFFF",
      backgroundTag: "#FF9327",
    },
    secondary: {
      buttonIcon: "#999999",
      foregroundTag: "#FFFFFF",
      backgroundTag: "#4791FF",
    },
    normal: {
      foregroundTag: "#FFFFFF",
      backgroundTag: "#FF9C9C",
    },
    error: {
      main: "#F93A2F",
    },
    tips: {
      foreground: "#999999",
      borderColor: "#EBEBEB",
    },
    badge: {
      background: "#F93A2F",
      doNotDisturbedBackground: "#CCC",
      foreground: "#FFFFFF",
    },
    formInput: {
      background: "#FFFFFF",
      foregroundPlaceholder: "#999999",
      borderColor: "#A3C8FF",
      focusBorderColor: "#4791FF",
    },
    panelControlButton: {
      background: undefined,
      backgroundSelected: "#4791FF1A",
    },

    messageContent: {
      incomingReferenceIndicatorForeground: "#4791FF",
      outgoingReferenceIndicatorForeground: "#FFFFFF",
      atFragmentForeground: "#4791FF",
      translateBorderColor: "#EAEAEA",
    },

    settingsHotkeyInput: {
      background: "#FFFFFF",
      foregroundPlaceholder: "#999999",
      borderColor: "#EEEEEE",
      focusBorderColor: "#4791FF",
    },
    disabled: {
      background: "grey",
    },
  },
  spacing: 1,
  typography: {
    common: {
      fontSize: 14,
      lineHeight: "16px",
    },
    smaller: {
      fontSize: 12,
      lineHeight: "14px",
    },
    larger: {
      fontSize: 16,
      lineHeight: "18px",
    },
    appSearchInput: {
      fontSize: 12,
    },
    badge: {
      fontSize: 20,
      lineHeight: "32px",
    },
    button: {
      fontSize: 14,
      lineHeight: "16px",
      textAlign: "center",
    },
    confirmationModalTitle: {
      fontSize: 16,
      lineHeight: "22px",
    },
    confirmationModalContent: {
      fontSize: 14,
      lineHeight: "20px",
    },
    confirmationModalContentSecondary: {
      fontSize: 12,
      lineHeight: "18px",
    },
    contextMenu: {
      fontSize: 14,
      lineHeight: "20px",
    },
    emojiPickerTitle: {
      fontSize: 12,
    },
    formInput: {
      fontSize: 16,
      lineHeight: "24px",
    },
    formInputLabel: {
      fontSize: 16,
      fontWeight: 400,
    },
    menuItem: {
      fontSize: 13,
    },
    messageCardContent: {
      fontSize: 14,
    },
    messageCardContentReference: {
      fontSize: 12,
      lineHeight: "16px",
    },
    searchInput: {
      fontSize: 13,
    },
    sendMessageTextArea: {
      fontSize: 14,
      lineHeight: "20px",
    },
    sendMessageTextAreaReference: {
      fontSize: 12,
      lineHeight: "18px",
    },
    tag: {
      fontSize: 20,
      lineHeight: "20px",
    },
    title: {
      fontSize: 16,
      fontWeight: 500,
      lineHeight: "18px",
    },
    toast: {
      fontSize: 14,
      lineHeight: "24px",
    },
    entityCardContent: {
      fontSize: 12,
      lineHeight: "14px",
    },
    entityCardTitle: {
      fontSize: 14,
      lineHeight: "16px",
    },
    userInfoCardContent: {
      fontSize: 12,
      lineHeight: "14px",
    },
    userInfoCardTitle: {
      fontSize: 16,
      fontWeight: 600,
      lineHeight: "18px",
    },
    friendChatViewTitle: {
      fontWeight: 500,
      fontSize: 16,
    },
    friendChatViewTime: {
      fontSize: 12,
    },
    groupAnnouncementContent: {
      fontSize: 12,
      fontWeight: 400,
    },
    announcementModalTitle: {
      fontSize: 16,
    },
    groupAnnouncementDetailsModalContent: {
      fontSize: 14,
      fontWeight: 400,
    },
    globalSearchTitle: {
      fontSize: 12,
      fontWeight: 400,
    },
    expandAll: {
      fontSize: 12,
      fontWeight: 400,
    },
    captchaInput: {
      fontWeight: 400,
      fontSize: 13,
      foregroundPlaceholder: "#999999",
      foreground: "#333333",
    },
    friendProfileDialog: {
      fontSize: 14,
      fontWeight: 400,
    },
    fileMessageFragment: {
      fontSize: 12,
      fontWeight: 400,
    },
    cardMessageFragment: {
      fontSize: 12,
    },
    fileMessageFragmentFileSize: {
      fontSize: 12,
    },
    groupSendingFragment: {
      content: {
        fontSize: 14,
      },
      sendAgainButton: {
        fontSize: 14,
        lineHeight: "28px",
      },
      checkList: {
        fontSize: 12,
        lineHeight: "42px",
      },
    },
    locationTitle: {
      fontSize: 16,
    },
    locationDescription: {
      fontSize: 10,
    },
    accountSecurityViewTitle: {
      fontSize: 14,
      fontWeight: 500,
    },
    favorites: {
      fontSize: 14,
      lineHeight: "16px",
    },
    corporateNumber: {
      title: {
        fontSize: 24,
        fontWeight: 600,
      },
      description: {
        fontSize: 16,
        fontWeight: 500,
      },
      help: {
        fontSize: 16,
        fontWeight: 400,
      },
    },
    helpModal: {
      title: {
        fontSize: 18,
        fontWeight: 600,
      },
      text: {
        fontSize: 16,
        fontWeight: 400,
      },
      descriptions: {
        fontSize: 14,
        fontWeight: 300,
      },
    },
    systemNotificationDateilModal: {
      title: {
        fontSize: 32,
        fontWeight: 500,
      },
      subtitle: {
        fontSize: 24,
        fontWeight: 500,
      },
      timestamp: {
        fontSize: 24,
        fontWeight: 400,
      },
      notice: {
        fontSize: 26,
        fontWeight: 300,
      },
    },
    voiceCallDialog: {
      bottom: {
        fontSize: 13,
      },
    },
    settingsCardTitle: {
      fontSize: 16,
      fontWeight: 500,
    },
    settingsCellDescription: {
      fontSize: 12,
      fontWeight: 400,
    },
    settingView: {
      currentVersion: {
        fontSize: 12,
      },
    },
    //自定义链接
    linkContainer: {
      addOrEditLinkModal: {
        title: {
          fontSize: 16,
        },
        form: {
          fontSize: 14,
        },
      },
    },
    agreement: {
      fontSize: 12,
    },
    quickApplicationDialog: {
      title: {
        fontSize: 16,
      },
      subtitle: {
        fontSize: 14,
      },
      addText: {
        fontSize: 12,
      },
    },
    shadows: {
      dialog: {
        light: "0px 3px 6px rgba(0, 0, 0, 0.08)",
        dark: "0px 3px 6px rgba(0, 0, 0, 0.30)",
      },
      contextMenu: {
        light: "0px 3px 6px rgba(0, 0, 0, 0.08)",
        dark: "0px 3px 6px rgba(0, 0, 0, 0.08)",
      },
      groupSending: {
        deleteButton: {
          light: "0px 3px 6px rgba(0, 0, 0, 0.08)",
          dark: "0px 3px 6px rgba(0, 0, 0, 0.08)",
        },
        sendButton: {
          light: "0px -3px 40px rgba(157, 148, 160, 0.12);",
          dark: "0px -3px 40px rgba(157, 148, 160, 0.12);",
        },
      },
    },
  },
}
