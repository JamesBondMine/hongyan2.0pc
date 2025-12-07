import { FC, ReactNode, useContext, useEffect, useMemo, useRef, useState } from "react"
import { useTranslation } from "react-i18next"

import { Button, Modal, SearchInput, Spin } from "~/components"
import { MobileActionTitle } from "~/components/MobileActionTitle"
import { buildConversationId, User } from "~/entities"
import { messageForwardPreCheckInfo, useFlashToast } from "~/hooks"
import { useMessageSendInterval } from "~/hooks/message"
import { CONVERSATION_TYPE } from "~/proto/consts"
import { ConversationContext } from "~/Provider"
import { MessageForPreCheckRes } from "~/services/java/biz-sdk/MessageService"
import { useAppSelector } from "~/store"
import { Box, Grid } from "~/system"
import { arrayToMap, asyncFilter } from "~/utils/common"
import "./style.css"

import { SearchUser } from "./SearchUser"
import { useGetUsersAndGroups } from "./useGetUsersAndGroups"
import { UserChecked } from "./UserChecked"
import { UserSelectItem } from "./UserSelectItem"
import WarnModal from "./WarnModal"

interface UserSelectModalProps {
  title?: string
  zIndex?: number
  type: "selectMember" | "deleteMember" | "selectMemberAndGroup"
  minCount?: number
  maxCount?: number
  maxCountToast?: string
  confirmLoading?: boolean
  defaultSelect?: User[]
  users?: User[]
  addonNode?: ReactNode
  // 是否显示默认选中用户
  isShowDefaultSelect?: boolean
  onCancel?: () => void
  onConfirm?: (selectedUsers: User[]) => void
  // 选择的对象是否受消息间隔限制过滤
  isLimitMessageInterval?: boolean
  isPreCheck?: boolean
  messageCount?: number // 消息条数
}

export const UserSelectModal: FC<UserSelectModalProps> = ({
  type,
  zIndex,
  users,
  title,
  messageCount,
  minCount = 1,
  maxCount,
  maxCountToast,
  confirmLoading,
  isShowDefaultSelect = true,
  defaultSelect = [],
  addonNode,
  onCancel,
  onConfirm,
  // 是否受消息发送间隔限制
  isLimitMessageInterval = false,
  // 是否需要预检请求
  isPreCheck = false,
}) => {
  const toast = useFlashToast()
  const { t } = useTranslation()
  const { isPlatformMobile } = useAppSelector((state) => state.app)
  const messageSendIntervalFun = useMessageSendInterval()
  const { dispatchGroupConversationsLastTime } = useContext(ConversationContext)

  const { groupings, members, allUserLoading, loading, setMembers } = useGetUsersAndGroups({ type })

  const [searchValue, setSearchValue] = useState("")
  const [mapDefaultSelectList, setMapDefaultSelectList] = useState<Map<string | number, User>>(new Map())
  const [selectList, setSelectList] = useState<Map<string | number, User>>(new Map())
  const [preCheckOpen, setPreCheckOpen] = useState(false)
  const limitTimeUsersRef = useRef<User[]>([])
  const checkPassUsersRef = useRef<User[]>([])
  const preCheckInfoRef = useRef<MessageForPreCheckRes[]>([])
  const [innerLoading, setInnerLoading] = useState(false)
  const goSendBtnDisabledRef = useRef(false)

  // 允许选择最大数量
  const currentMaxCount = useMemo(() => {
    if (!maxCount || !isShowDefaultSelect) return maxCount

    return maxCount + defaultSelect.length
  }, [defaultSelect.length, isShowDefaultSelect, maxCount])

  useEffect(() => {
    if (!isShowDefaultSelect) {
      setSelectList(arrayToMap([], "id"))
    } else {
      setSelectList(arrayToMap(defaultSelect || [], "id"))
    }

    setMapDefaultSelectList(arrayToMap(defaultSelect || [], "id"))
  }, [defaultSelect.length])

  useEffect(() => {
    if (type === "deleteMember") {
      setMembers(users || [])
    }
  }, [users?.length])

  const onChangeSelect = (addSelectList: User[], deleteList: User[]) => {
    if (addSelectList.length > 0) {
      if (currentMaxCount && selectList.size >= currentMaxCount) {
        if (maxCountToast) {
          toast(maxCountToast)
        } else {
          toast(`${t("最多可拉取")} ${maxCount} ${t("人")}`)
        }

        return
      }

      if (currentMaxCount) {
        addSelectList.slice(0, currentMaxCount - selectList.size).forEach((i) => {
          selectList.set(i.id, i)
        })
      } else {
        addSelectList.forEach((i) => {
          selectList.set(i.id, i)
        })
      }
    }

    if (deleteList.length > 0) {
      deleteList.forEach((i) => {
        selectList.delete(i.id)
      })
    }

    setSelectList(new Map([...selectList]))
  }

  const onDelete = (user: User) => {
    selectList.delete(user.id)
    setSelectList(new Map([...selectList]))
  }

  const onCancelWarnModal = () => {
    setPreCheckOpen(false)
    checkPassUsersRef.current = []
    limitTimeUsersRef.current = []
    preCheckInfoRef.current = []
  }

  const onSelectConfirm = async ({ isSendAgain }: { isSendAgain: boolean }) => {
    try {
      setInnerLoading(true)

      const selectUsers = isSendAgain ? checkPassUsersRef.current : [...selectList.values()]
      // 异常信息Id
      const preCheckNoPassIds: Set<string> = new Set()
      let preCheckInfo: MessageForPreCheckRes[] = []

      if (isLimitMessageInterval && !isSendAgain) {
        // 判断发送时间间隔是否超出限制
        limitTimeUsersRef.current = await asyncFilter(selectUsers, async (element) => {
          const isCanSend = await messageSendIntervalFun({ type: element.type!, targetId: element.id as string })

          return !isCanSend
        })
        limitTimeUsersRef.current.forEach((x) => preCheckNoPassIds.add(x.id as string))
      }

      if (isPreCheck) {
        preCheckInfo = await messageForwardPreCheckInfo(selectUsers, messageCount)
        preCheckInfo.forEach((x) => preCheckNoPassIds.add(x.dialogInfo.dialogId as string))
        preCheckInfoRef.current = preCheckInfoRef.current.concat(preCheckInfo)
      }

      const confirmUsers = selectUsers.filter((x) => !preCheckNoPassIds.has(x.id as string))

      checkPassUsersRef.current = confirmUsers

      if (!confirmUsers.length) {
        goSendBtnDisabledRef.current = true
      } else {
        goSendBtnDisabledRef.current = false
      }

      if ((!isSendAgain && limitTimeUsersRef.current.length) || preCheckInfo.length) {
        setPreCheckOpen(true)
        setInnerLoading(false)

        return
      }

      // 发送的时候记录发送时间
      if (isLimitMessageInterval) {
        confirmUsers.forEach((x) => {
          dispatchGroupConversationsLastTime({
            id: buildConversationId(x.type as CONVERSATION_TYPE, x.id!),
            time: new Date().getTime() + Number(localStorage.getItem("DifferenceTime") || "0"),
          })
        })
      }

      onConfirm?.(confirmUsers)
    } catch (error) {
      console.log("onSelectConfirm ~ error:", error)
    } finally {
      setInnerLoading(false)
    }
  }

  // 继续发送
  const goSend = () => {
    setPreCheckOpen(false)
    onSelectConfirm({ isSendAgain: true })
  }

  if (isPlatformMobile) {
    return (
      <>
        <Modal
          width="100%"
          maxWidth={"100%"}
          height="calc(100% - 40px)"
          anchorX={0}
          anchorY={0}
          offsetY={40}
          display="flex"
          zIndex={zIndex}
        >
          <Grid container flex={1} flexDirection="column" flexWrap="nowrap">
            <MobileActionTitle
              title={title}
              isShowBack={true}
              onBack={onCancel}
              style={{ margin: 0, padding: "0 10px" }}
            >
              <Button
                color="PRIMARY"
                disabled={selectList.size < minCount || confirmLoading || innerLoading}
                loading={confirmLoading || innerLoading}
                onClick={(e) => {
                  e.stopPropagation()
                  onSelectConfirm({ isSendAgain: false })
                }}
              >
                {t("确定")}
              </Button>
            </MobileActionTitle>
            <div style={{ padding: "10px 15px" }}>
              <SearchInput placeholder={t("搜索占位符")} onChange={(e) => setSearchValue(e.target.value || "")} />
            </div>
            {selectList.size > 0 && (
              <Box display="flex" justifyContent="space-between" px={15} color="common.foreground">
                <span className="user-select-modal-title__label">{t("用户选择对话框已选择标题")}</span>
                <Box component="span" className="user-select-modal-title__name" color="text.foreground">
                  {t(`选择人数格式化_${selectList.size === 1 ? "单数" : "复数"}`, {
                    count: selectList.size,
                  })}
                </Box>
              </Box>
            )}
            <div style={{ height: selectList.size > 0 ? (selectList.size > 5 ? 146 : 73) : 0 }}>
              <UserChecked
                isPlatformMobile
                defaultSelect={mapDefaultSelectList}
                selectAllList={selectList}
                onDelete={onDelete}
              />
            </div>
            <SearchUser
              title={title}
              searchValue={searchValue}
              users={members}
              loading={allUserLoading}
              selectAllList={selectList}
              defaultSelect={mapDefaultSelectList}
              isShowDefaultSelect={isShowDefaultSelect}
              onChange={onChangeSelect}
              style={{ display: searchValue ? "flex" : "none" }}
            />
            {type === "deleteMember" ? (
              <SearchUser
                type="deleteMember"
                title={title}
                users={members}
                defaultSelect={mapDefaultSelectList}
                loading={allUserLoading}
                selectAllList={selectList}
                onChange={onChangeSelect}
                style={{ display: searchValue ? "none" : "flex" }}
              />
            ) : (
              <div style={{ display: searchValue ? "none" : "block", flex: 1, overflow: "auto" }}>
                {groupings.map((item, index) => (
                  <UserSelectItem
                    key={item.id}
                    index={index}
                    item={item}
                    loading={allUserLoading}
                    selectAllList={selectList}
                    defaultSelect={mapDefaultSelectList}
                    isShowDefaultSelect={isShowDefaultSelect}
                    onChange={onChangeSelect}
                  />
                ))}
              </div>
            )}
          </Grid>
        </Modal>
        <WarnModal
          open={preCheckOpen}
          onCancel={onCancelWarnModal}
          goSend={goSend}
          preCheckInfoRef={preCheckInfoRef}
          limitTimeUsersRef={limitTimeUsersRef}
          isBtnDisabled={goSendBtnDisabledRef.current}
        />
      </>
    )
  }

  return (
    <>
      <Modal zIndex={zIndex} width={560} height={420} placementX="CENTER" placementY="MIDDLE" display="flex">
        <div className="user-select-modal">
          <div className="user-select-modal-list">
            <Spin
              loading={loading}
              style={{ height: "100%" }}
              contentStyle={{ height: "100%", display: "flex", flexDirection: "column" }}
            >
              <div style={{ padding: "10px 15px" }}>
                <SearchInput placeholder={t("搜索占位符")} onChange={(e) => setSearchValue(e.target.value || "")} />
              </div>
              <SearchUser
                title={title}
                searchValue={searchValue}
                users={members}
                selectAllList={selectList}
                loading={allUserLoading}
                defaultSelect={mapDefaultSelectList}
                onChange={onChangeSelect}
                isShowDefaultSelect={isShowDefaultSelect}
                style={{ display: searchValue ? "flex" : "none" }}
              />
              {type === "deleteMember" ? (
                <SearchUser
                  type="deleteMember"
                  title={title}
                  users={members}
                  defaultSelect={mapDefaultSelectList}
                  loading={allUserLoading}
                  selectAllList={selectList}
                  onChange={onChangeSelect}
                  style={{ display: searchValue ? "none" : "flex" }}
                />
              ) : (
                <div style={{ display: searchValue ? "none" : "block", flex: 1, overflow: "auto" }}>
                  {groupings.map((item, index) => (
                    <UserSelectItem
                      key={item.id}
                      index={index}
                      item={item}
                      loading={allUserLoading}
                      selectAllList={selectList}
                      defaultSelect={mapDefaultSelectList}
                      isShowDefaultSelect={isShowDefaultSelect}
                      onChange={onChangeSelect}
                    />
                  ))}
                </div>
              )}
            </Spin>
          </div>
          <div className="user-select-modal-list" style={{ display: "flex", flexDirection: "column" }}>
            <Box className="user-select-modal-title" color="common.foreground" bgcolor="usersSelectionModal.background">
              <span className="user-select-modal-title__label">{t("用户选择对话框已选择标题")}</span>
              <Box component="span" className="user-select-modal-title__name" color="text.foreground">
                {t(`选择人数格式化_${selectList.size === 1 ? "单数" : "复数"}`, {
                  count: selectList.size,
                })}
              </Box>
            </Box>
            <div style={{ flex: 1 }}>
              <UserChecked defaultSelect={mapDefaultSelectList} selectAllList={selectList} onDelete={onDelete} />
            </div>
            {addonNode}
            <Grid container justifyContent="flex-end" p={20} gap={20}>
              <Button
                color="SECONDARY"
                onClick={(e: any) => {
                  e.stopPropagation()
                  onCancel?.()
                }}
              >
                {t("取消")}
              </Button>
              <Button
                color="PRIMARY"
                disabled={selectList.size < minCount || confirmLoading || innerLoading}
                loading={confirmLoading || innerLoading}
                onClick={() => onSelectConfirm({ isSendAgain: false })}
              >
                {t("确定")}
              </Button>
            </Grid>
          </div>
        </div>
      </Modal>
      <WarnModal
        open={preCheckOpen}
        onCancel={onCancelWarnModal}
        goSend={goSend}
        preCheckInfoRef={preCheckInfoRef}
        limitTimeUsersRef={limitTimeUsersRef}
        isBtnDisabled={goSendBtnDisabledRef.current}
      />
    </>
  )
}
