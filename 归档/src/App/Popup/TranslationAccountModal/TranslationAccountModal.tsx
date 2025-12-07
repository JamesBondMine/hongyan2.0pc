import { useTranslation } from "react-i18next"

import { BindingTranslationAccountModal } from "~/App/Popup/TranslationAccountModal/BindingTranslationAccountModal"
import { RegisterTranslationAccountModal } from "~/App/Popup/TranslationAccountModal/RegisterTranslationAccountModal"
import { ConfirmationModal } from "~/components"
import { closeTranslationAccountModal as onCancelModal } from "~/hooks/useTranslationAccount"
import { popupModule, setTranslationAccountModal, TranslationAccountEnum, usePopupModel } from "~/StateManager"

export function TranslationAccountModal() {
  const { t } = useTranslation()
  const translationAccountModal = usePopupModel("translationAccountModal")

  function openTranslationAccountModal(type: TranslationAccountEnum) {
    popupModule.dispatch(setTranslationAccountModal(type))
  }
  function onLogIn() {
    openTranslationAccountModal(TranslationAccountEnum.LogIn)
  }

  if (translationAccountModal === TranslationAccountEnum.Tips) {
    return (
      <ConfirmationModal title={""} confirmText={t("绑定账户")} onCancel={onCancelModal} onConfirm={onLogIn}>
        {t("提示翻译账户绑定")}
      </ConfirmationModal>
    )
  }

  if (translationAccountModal === TranslationAccountEnum.LogIn) {
    return <BindingTranslationAccountModal />
  }

  if (translationAccountModal === TranslationAccountEnum.Register) {
    return <RegisterTranslationAccountModal />
  }

  return null
}
