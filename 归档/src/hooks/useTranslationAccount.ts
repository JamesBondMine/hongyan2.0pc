import { popupModule, setTranslationAccountModal, setBindAccountModal } from "~/StateManager"

export function closeTranslationAccountModal() {
  popupModule.dispatch(setTranslationAccountModal(undefined))
}
export function bindAccountModal(flag: boolean) {
  popupModule.dispatch(setBindAccountModal(flag))
}
