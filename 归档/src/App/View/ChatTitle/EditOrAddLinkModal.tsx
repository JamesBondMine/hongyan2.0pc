import { useBoolean } from "ahooks"
import React, { useEffect, useMemo, useState } from "react"
import { useTranslation } from "react-i18next"

import { OperationType } from "~/App/View/ChatTitle/types"
import { useHandleError } from "~/App/View/ChatTitle/useHandleError"
import { Button, Checkbox, Modal } from "~/components"
import NewFormInput from "~/components/NewFormInput"
import { CustomSelect, StyledOption } from "~/components/Select"
import { URL_REG_EXP, URL_REG_EXP_PROTOCOL } from "~/constant"
import { useConversationByRouteParams, useFlashToast, useStopPropagation } from "~/hooks"
import { CONVERSATION_TYPE } from "~/proto"
import { Link } from "~/Provider/CustomLinkProvider"
import { TagType } from "~/services/java/biz-sdk/CustomUrlService"
import { addCustomUrl, updateCustomUrlList } from "~/services/java/customUrl"
import { Grid } from "~/system"

export type EditOrAddLinkProps = {
  onClose: () => void
  type?: OperationType
  saveAsLinkType: string
  currentLink?: Link
  successCb?: () => void
}

export type Links = {
  id: number
  value: string
  label: string
}

function urlProtocol(url: string) {
  if (!URL_REG_EXP_PROTOCOL.test(url)) return `http://${url}`

  return url
}

export const EditOrAddLinkModal: React.FC<EditOrAddLinkProps> = ({
  onClose,
  type = OperationType.ADD,
  saveAsLinkType,
  currentLink,
  successCb,
}) => {
  const { t } = useTranslation()
  const title = useMemo(() => (type === OperationType.ADD ? t("添加链接") : t("编辑链接")), [type])
  const [value, setValue] = useState(currentLink?.tagUrl ?? "")
  const [name, setName] = useState<string>(currentLink?.tagName ?? "")
  const [links, setLinks] = useState<Links[]>([])
  const [submitLoading, setSubmitLoading] = useState(false)
  // 默认为true
  const [isInnerApp, { setTrue: setIsInnerAppTrue, setFalse: setIsInnerAppFalse }] = useBoolean(
    currentLink?.isInnerApp !== 0,
  )
  const flashToast = useFlashToast()
  const currentConversation = useConversationByRouteParams()
  const { generateErrorHandler } = useHandleError()

  const handleChangeName = (val: string) => setName(val)

  const handleChangeLink = (val: string) => setValue(val)

  const addRequest = async () => {
    if (!currentConversation) return

    try {
      setSubmitLoading(true)
      await addCustomUrl({
        dialog: currentConversation?.targetId,
        tagName: name,
        tagUrl: urlProtocol(value),
        tagType: currentConversation?.type === CONVERSATION_TYPE.FRIEND ? TagType.SINGLE : TagType.GROUP,
        isInnerApp: +isInnerApp,
      })
      flashToast(t("创建成功"))
      successCb?.()
      onClose()
    } catch (e: any) {
      generateErrorHandler(e?.code as number)
    } finally {
      setSubmitLoading(false)
    }
  }
  const updateRequest = async () => {
    if (!currentConversation || !currentLink?.tagId) return

    try {
      setSubmitLoading(true)
      await updateCustomUrlList({
        tagId: currentLink.tagId,
        dialog: currentConversation?.targetId,
        tagName: name,
        tagUrl: urlProtocol(value),
        tagType: currentConversation?.type === CONVERSATION_TYPE.FRIEND ? TagType.SINGLE : TagType.GROUP,
        isInnerApp: +isInnerApp,
      })

      flashToast(t("操作成功"))
      successCb?.()
      onClose()
    } catch (e: any) {
      generateErrorHandler(e?.code as number)
    } finally {
      setSubmitLoading(false)
    }
  }
  const handleConfirm = () => {
    if (!currentConversation || submitLoading) return

    if (!name) {
      flashToast(t("名称不可为空"))

      return
    }

    if (!value) {
      flashToast(t("链接地址不可为空"))

      return
    } else if (!URL_REG_EXP.test(value)) {
      flashToast(t("链接地址无效"))

      return
    }

    if (type === OperationType.ADD) {
      addRequest()
    } else {
      updateRequest()
    }
  }

  const handleCancel = () => {
    onClose()
  }

  // 判断Links
  useEffect(() => {
    const regex = /(https?:\/\/\S+?)(?=https?:\/\/|\s|$)/g
    const matches = currentLink?.tagUrl?.match(regex)?.map((item, idx) => {
      return {
        id: idx,
        value: item,
        label: item,
      }
    })
    setLinks(matches ?? [])
  }, [currentLink?.tagUrl])

  const handleChange = useStopPropagation((e, newValue) => {
    if (!newValue) return

    setValue(newValue)
  })

  return (
    <Modal
      placementX="CENTER"
      stopPropagation={false}
      placementY="MIDDLE"
      p={50}
      boxSizing={"border-box"}
      width={320}
      maxWidth={"90%"}
    >
      {/*title*/}
      <Grid
        typography={"linkContainer.addOrEditLinkModal.title"}
        sx={{ color: "linkContainer.addOrEditLinkModal.title.color" }}
        mb={20}
      >
        {title}
      </Grid>
      <Grid>
        <Grid mb={20}>
          <Grid
            mb={10}
            fontSize={14}
            typography={"linkContainer.addOrEditLinkModal.form"}
            sx={{ color: "linkContainer.addOrEditLinkModal.title.color" }}
          >
            {t("名称")}
          </Grid>
          <NewFormInput
            onChange={handleChangeName}
            placeholder={t("请输入名称")}
            value={name}
            minLength={1}
            maxLength={8}
            autoFocus
          />
        </Grid>
        <Grid>
          <Grid
            mb={10}
            fontSize={14}
            typography={"linkContainer.addOrEditLinkModal.form"}
            sx={{ color: "linkContainer.addOrEditLinkModal.title.color" }}
          >
            {t("链接地址")}
          </Grid>
          {saveAsLinkType === "0" ? (
            <NewFormInput
              onChange={handleChangeLink}
              placeholder={t("请输入链接地址")}
              value={value}
              onEnter={handleConfirm}
            />
          ) : (
            <CustomSelect
              value={value}
              onChange={(e, newValue) => handleChange(e, newValue)}
              style={{
                width: "100%",
                minWidth: "unset",
                height: 38,
                lineHeight: "38px",
                borderRadius: 8,
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
                backgroundColor: "groupSending.addSideBar.bgcolor",
              }}
            >
              {links?.map((item: Links) => {
                return (
                  <StyledOption
                    key={item.id}
                    value={item.value}
                    style={{
                      listStyleType: "none",
                      width: "100%",
                    }}
                  >
                    {item.label}
                  </StyledOption>
                )
              })}
            </CustomSelect>
          )}
        </Grid>
      </Grid>

      <Grid container gap={12} mt={20}>
        <Grid
          fontSize={14}
          typography={"linkContainer.addOrEditLinkModal.form"}
          sx={{ color: "linkContainer.addOrEditLinkModal.title.color" }}
        >
          {t("是否应用内打开")}
        </Grid>
        <Grid gap={9} container>
          <Grid container alignItems="center" gap={4}>
            <Grid color="linkContainer.addOrEditLinkModal.title.color">{t("是")}</Grid>
            <Checkbox checked={isInnerApp} onClick={setIsInnerAppTrue} />
          </Grid>
          <Grid container alignItems="center" gap={4}>
            <Grid color="linkContainer.addOrEditLinkModal.title.color">{t("否")}</Grid>
            <Checkbox checked={!isInnerApp} onClick={setIsInnerAppFalse} />
          </Grid>
        </Grid>
      </Grid>
      <Grid container justifyContent="flex-end" mt={40} gap={20}>
        <Button color="SECONDARY" onClick={handleCancel}>
          {t("取消")}
        </Button>
        <Button color={"PRIMARY"} disabled={submitLoading} onClick={handleConfirm}>
          {t("确定")}
        </Button>
      </Grid>
    </Modal>
  )
}
