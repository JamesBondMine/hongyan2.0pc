import type { LanguageKey } from "~/i18n"
import type { ThemeMode } from "~/theme"
import type { Entity } from "~/utils"

/**
 * 面板键
 */
export type PanelKey = "CONVERSATIONS" | "CONTACTS" | "DISCOVER" | "SETTINGS" | "FAVORITES" | "GROUPING"

/**
 * 会话视图键
 */
export type ConversationsViewKey = "EMPTY_CHAT" | "FRIEND_CHAT" | "GROUP_CHAT" | "BLOCKLIST" | "EMPTY_GROUPING"

/**
 * 通讯录视图键
 */
export type ContactsViewKey = "FRIEND_REQUESTS" | "GROUPS" | "FRIENDS" | "GROUPS_NOTIFICATIONS" | "GROUPING"

/**
 * 设置视图键
 */
export type SettingsViewKey = "SETTINGS"
// | "ACCOUNT_SECURITY" | "MESSAGE_NOTIFICATIONS"

/**
 * 设置收藏键
 */
export type FavoritesKey = "FAVORITES"

/**
 * 视图键
 */
export type ViewKey = ConversationsViewKey | ContactsViewKey | SettingsViewKey | FavoritesKey

/**
 * 设置项类型
 */
export type Settings = {
  token?: string
  panelKey?: PanelKey
  contactsViewKey?: ContactsViewKey
  settingsViewKey?: SettingsViewKey
  viewKey?: ViewKey
  languageKey?: LanguageKey
  themeMode?: ThemeMode
}

/**
 * 设置项默认值
 */
export const DEFAULT_SETTINGS = {
  panelKey: "CONVERSATIONS" as PanelKey,
  contactsViewKey: "FRIEND_REQUESTS" as ContactsViewKey,
  languageKey: "en" as LanguageKey,
  settingsViewKey: "ACCOUNT_SECURITY" as SettingsViewKey,
  themeMode: "LIGHT" as ThemeMode,
  viewKey: "EMPTY_CHAT" as ViewKey,
}

/**
 * 设置项 ID 类型
 */
export type SettingId = keyof Settings

/**
 * 设置项默认值 ID 列表
 */
export const DEFAULT_SETTING_IDS = Object.keys(DEFAULT_SETTINGS) as SettingId[]

/**
 * 设置 entity
 */
export type Setting<T = unknown> = Entity<{
  value: T
}>
