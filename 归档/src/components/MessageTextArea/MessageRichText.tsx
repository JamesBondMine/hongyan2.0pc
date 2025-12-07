import { styled } from "@mui/system"
import { useKeyPress } from "ahooks"
import { isNil } from "lodash"
import type { FormEvent, KeyboardEvent, MouseEvent, PropsWithoutRef, RefObject } from "react"
import React, { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useTransition } from "react"

import { emojiToIcon } from "~/data"
import { useSmartPaste } from "~/hooks/useSmartPaste"
import { popupModule, setNewSendFileConfirmationModal } from "~/StateManager"

// 富文本框 props
export type IMessageRichTextProps = PropsWithoutRef<{
  id: string
  placeholder: string
  onKeyDown: (event: KeyboardEvent<HTMLElement>) => void
  onChange: (event: RefObject<HTMLElement>) => void
  onContextMenu: (event: MouseEvent<HTMLElement>) => void
  onBlur?: () => void
  onPaste: (s?: string) => void
  maxLength: number
}>

// 富文本框暴露方法
export type IMessageRichTextRef = {
  focus: () => void
  insertContent: (insertData: InsertContentType) => void
  insertMember: (name: string) => void
  insertEmoji: (key: string) => void
  getInnerHTML: () => string
  setInnerHTML: (content: string) => void
  getRichTextValue: () => string
}

// 插入内容类型
type InsertContentType = {
  content: string
  type?: string
  isFocus?: boolean
}

/**
 * 富文本输入框
 */

const MessageRichText = forwardRef(
  ({ id, placeholder, onKeyDown, onChange, onContextMenu, onBlur, onPaste, maxLength }: IMessageRichTextProps, ref) => {
    // 输入区域 Ref
    const editorRef = useRef<HTMLPreElement>(null)
    // 当前输入
    const isComposition = useRef(false)
    const contentHtml = useRef("")
    // 备份光标位置
    const lastEditRangeRef = useRef<Range | undefined>(undefined)

    useKeyPress("ESC", () => {
      editorRef.current?.blur()
    })

    // 是否输入区域
    const checkIsEditorArea = (range: Range) => {
      const startNode = range.startContainer

      if (startNode instanceof Text) {
        // 若选区起始位置为文本节点，则需要进一步判断其父节点类型
        return startNode.parentNode === editorRef.current
      } else {
        // 若选区起始位置不是文本节点（比如是元素节点），直接输出其父节点
        return startNode === editorRef.current
      }
    }

    // 获取当前输入框选区
    const getEditorAreaRange = () => {
      // 获取当前选中的范围
      const selection = window.getSelection()

      if (isNil(selection) || !selection.getRangeAt || selection.rangeCount <= 0) return

      // 获取选区
      const range = selection.getRangeAt(0)

      // 非输入选区不使用
      if (!checkIsEditorArea(range)) return

      return { range, selection }
    }

    // 滚动到光标区域
    const scrollToRange = (range: Range) => {
      if (isNil(editorRef.current)) return

      // 创建一个临时的span元素
      const tempSpan = document.createElement("span")
      // 由于span元素的高度可能为0，因此需要给它一个最小的宽度和高度
      tempSpan.appendChild(document.createTextNode("\u200b")) // 使用零宽度空白字符
      // 插入这个span到当前的光标位置
      range.insertNode(tempSpan)

      // 获取span的bounding box
      const spanRect = tempSpan.getBoundingClientRect()
      const containerRect = editorRef.current.getBoundingClientRect()

      // 计算光标相对于容器顶部的位置
      const positionTop = spanRect.top - containerRect.top
      // 移除临时的span元素
      tempSpan.parentNode?.removeChild(tempSpan)

      const parendElement = editorRef.current.parentElement

      if (isNil(parendElement)) return

      // 滚动到光标位置
      parendElement.scrollTo(0, positionTop)
    }

    // 设置光标
    const focus = () => {
      if (isNil(editorRef.current)) return

      // 输入区域焦点
      editorRef.current.focus()

      // 存在上一次光标位置，则还原光标位置
      if (lastEditRangeRef.current) {
        const selection = window.getSelection()

        if (!selection) return

        selection.removeAllRanges()
        selection.addRange(lastEditRangeRef.current)
      }
    }

    // 备份光标
    const backupFocus = () => {
      const editorAreaRange = getEditorAreaRange()

      if (!editorAreaRange) return

      const { range } = editorAreaRange
      // 设置最后光标对象
      lastEditRangeRef.current = range
    }

    // 输入区域焦点
    const onFocus = () => {
      if (editorRef.current !== document.activeElement) {
        focus()
      }
    }

    // 获取输入框 InnerHTML
    const getInnerHTML = () => {
      if (isNil(editorRef.current)) return ""

      return editorRef.current.innerHTML
    }

    // 获取目标节点纯文本内容
    const getNodeTextContent = useCallback((ele: HTMLElement) => {
      let res = ""
      let nodeArr = Array.from(ele.childNodes) as Node[]

      if (nodeArr[nodeArr.length - 1] && nodeArr[nodeArr.length - 1].nodeName === "BR" && nodeArr.length > 1) {
        nodeArr = nodeArr.splice(0, nodeArr.length - 1)
      }

      nodeArr.forEach((child) => {
        if (child.nodeName === "#text") {
          res += child.nodeValue
        } else if (child.nodeName === "BR") {
          res += "\n"
        } else if (child.nodeName === "P") {
          res += "\n" + getNodeTextContent(child as HTMLElement)
        } else if (child.nodeName === "SPAN") {
          res += getNodeTextContent(child as HTMLElement)
        } else if (child.nodeName === "BUTTON") {
          res += getNodeTextContent(child as HTMLElement)
        } else if (child.nodeName === "IMG") {
          res += (child as HTMLImageElement).alt
        } else if (child.nodeName === "DIV") {
          const childNodes = Array.from(child.childNodes)

          if (
            (childNodes.length === 1 && childNodes[0].nodeName === "BR") ||
            (child.previousSibling && child.previousSibling.nodeName === "BR")
          ) {
            // 处理复制粘贴内容多换行问题
            res += getNodeTextContent(child as HTMLElement)
          } else {
            res += "\n" + getNodeTextContent(child as HTMLElement)
          }
        }
      })

      return res
    }, [])

    // 插入内容到当前位置
    const rangeInsert = useCallback((content: string, type: string) => {
      // 当前选区
      const editorAreaRange = getEditorAreaRange()

      if (!editorAreaRange) return

      const { range, selection } = editorAreaRange
      range.deleteContents()

      // 创建一个新的DocumentFragment，并使用innerHTML将HTML字符串转换为节点
      const fragment = range.createContextualFragment(content)

      // 插入DocumentFragment到选中的范围
      range.insertNode(fragment)

      // 移动光标到插入内容的末尾
      range.collapse(false)
      selection.removeAllRanges()
      selection.addRange(range)

      // 滚动到光标位置
      scrollToRange(range)

      // 触发输入区域 onInput
      if (type !== "member") {
        editorRef.current?.dispatchEvent(
          new Event("input", {
            bubbles: true,
            cancelable: true,
          }),
        )
      } else {
        isOutOfLength()
      }
    }, [])

    // 插入内容方法
    const insertContent = useCallback(
      ({ content, type = "content", isFocus = true }: InsertContentType) => {
        if (isNil(editorRef.current)) return

        // 输入区域焦点
        isFocus && focus()
        // 插入内容
        rangeInsert(content, type)
      },
      [rangeInsert],
    )

    // 插入表情
    const insertEmoji = useCallback(
      (key: string) =>
        insertContent({
          content: `<img height="20" style="vertical-align: middle;" src="${emojiToIcon(key)}" alt="${key}" />`,
          type: "emoji",
        }),
      [insertContent],
    )

    // 插入群成员
    const insertMember = useCallback(
      (name: string) => insertContent({ content: `${name} `, type: "member" }),
      [insertContent],
    )

    // 设置输入框 InnerHTML
    const setInnerHTML = useCallback(
      (content: string) => {
        if (isNil(editorRef.current)) return

        editorRef.current.innerHTML = ""
        insertContent({ content })
      },
      [insertContent],
    )

    // 获取当前富文本框纯文本内容
    const getRichTextValue = useCallback(() => {
      if (isNil(editorRef.current)) return ""

      return getNodeTextContent(editorRef.current)
    }, [getNodeTextContent])

    // 记录内容变化，超出长度不允许输入
    const isOutOfLength = () => {
      if (isNil(editorRef.current)) return

      const contentVal = getNodeTextContent(editorRef.current).replace(/^\n/, "").replace(/\n$/, "")

      if (contentVal) {
        if (contentVal.length > maxLength) {
          setInnerHTML(contentHtml.current)
        } else {
          contentHtml.current = getInnerHTML()
        }
      }
    }

    // 拼音输入开始
    const handleCompositionStart = () => {
      isComposition.current = true
    }

    // 拼音输入结束
    const handleCompositionEnd = () => {
      isComposition.current = false
      isOutOfLength()
    }

    // 输入框
    const handleInput = async (event: FormEvent<HTMLPreElement>) => {
      const { data, inputType } = event.nativeEvent as InputEvent

      if (inputType !== "insertCompositionText") {
        isOutOfLength()
      }

      if (editorRef.current) {
        onChange(editorRef)
      }

      backupFocus()
    }

    // 触发粘贴
    // const handlePaste = async (event: ClipboardEvent<HTMLPreElement>) => {
    //   event.preventDefault()
    //   event.stopPropagation()
    //   const clipboard = event.clipboardData

    //   const types = [...clipboard.types]
    //   const itemList = Array.from(clipboard.items)
    //   const fileList = Array.from(clipboard.files)

    //   console.log("粘贴快照信息", {
    //     types,
    //     items: itemList.map((it) => ({ kind: it.kind, type: it.type })),
    //     files: fileList.map((f) => ({ name: f.name, type: f.type, size: f.size })),
    //   })

    //   // 因为在clipboard.items拿不到heic的标识，通过files提前处理heic图片
    //   if (clipboard.files.length > 0 && onJudgeImageIsHeic(clipboard.files[0])) {
    //     const pastedFile = await convertHEICtoPNG(clipboard.files[0])
    //     pastedFile && popupModule.dispatch(setNewSendFileConfirmationModal(pastedFile))

    //     return
    //   }

    //   const clipboardItems = Array.from(clipboard.items)

    //   for (const item of clipboardItems) {
    //     if (!item) return

    //     if (item.type.match("text")) {
    //       const text = await navigator.clipboard.readText()
    //       onPaste(text)
    //     }

    //     if (item.type.match("image")) {
    //       console.log("粘贴图片", item)
    //       event.preventDefault()
    //       const pastedFile = item.getAsFile()
    //       pastedFile && popupModule.dispatch(setNewSendFileConfirmationModal(pastedFile))
    //     }
    //   }
    // }

    const { items, onPaste: handleWorkerPaste } = useSmartPaste({
      batchSize: 2,
      thumbMax: 640,
      workerUrl: new URL("/src/worker/image.worker.ts", import.meta.url),
    })

    const dispatchedIdsRef = useRef<Set<string>>(new Set())

    useEffect(() => {
      ;(async () => {
        for (const it of items) {
          if (dispatchedIdsRef.current.has(it.id)) continue

          if (!it.url || !it.type?.startsWith("image/")) continue

          try {
            const res = await fetch(it.url)
            const blob = await res.blob()
            const file = new File([blob], it.name || "image", { type: it.type })
            popupModule.dispatch(setNewSendFileConfirmationModal(file))

            dispatchedIdsRef.current.add(it.id)
          } catch (err) {
            console.error("回灌 File 失败：", err)
          }
        }
      })()
    }, [items])

    const handlePaste = (event: React.ClipboardEvent<HTMLPreElement>) => {
      const cd = event.clipboardData

      if (!cd) return

      const itemsArr = Array.from(cd.items || [])
      const filesArr = Array.from(cd.files || [])
      const fromItems = itemsArr
        .filter((it) => it?.kind === "file")
        .map((it) => it.getAsFile())
        .filter((f): f is File => !!f)
      const allFiles = [...fromItems, ...filesArr]

      const hasImages = allFiles.some((f) => {
        const nameIsImg = /\.(png|jpe?g|gif|webp|bmp|tiff?|ico|heic|heif)$/i.test(f?.name || "")

        return f?.type?.startsWith("image/") || nameIsImg
      })

      if (hasImages) {
        event.preventDefault()
        event.stopPropagation()
        handleWorkerPaste(event as any)

        return
      }

      const plain = cd.getData?.("text/plain")

      if (plain) {
        event.preventDefault()
        onPaste(plain)
      }
    }

    // const handlePaste = async (event: React.ClipboardEvent<HTMLPreElement>) => {
    //   const cd = event.clipboardData
    //   const items = Array.from(cd.items || [])
    //   const files = Array.from(cd.files || [])
    //   const types = Array.from(cd.types || [])

    //   console.log("items", items)
    //   const filesFromItems = items
    //     .filter((it) => it?.kind === "file")
    //     .map((it) => it.getAsFile())
    //     .filter((f): f is File => !!f)

    //   const allFiles: File[] = [...filesFromItems, ...files]

    //   const hasImages = allFiles.some((f) => {
    //     const nameIsImg = /\.(png|jpe?g|gif|webp|bmp|tiff?|ico|heic|heif)$/i.test(f.name || "")

    //     return f.type.startsWith("image/") || nameIsImg
    //   })

    //   if (hasImages) {
    //     event.preventDefault()
    //     event.stopPropagation()

    //     for (const f0 of allFiles) {
    //       if (!f0) continue

    //       const isImg = f0.type.startsWith("image/") || /\.(png|jpe?g|gif|webp|bmp|tiff?|ico|heic|heif)$/i.test(f0.name)

    //       if (!isImg) continue

    //       const heic = /image\/hei[cf]/i.test(f0.type) || /\.(heic|heif)$/i.test(f0.name)

    //       if (heic) {
    //         const converted = await convertHEICtoPNG(f0)

    //         if (converted) popupModule.dispatch(setNewSendFileConfirmationModal(converted))
    //       } else {
    //         popupModule.dispatch(setNewSendFileConfirmationModal(f0))
    //       }
    //     }

    //     return
    //   }

    //   const plain = cd.getData?.("text/plain")

    //   if (plain) {
    //     event.preventDefault()
    //     onPaste(plain)
    //   }
    // }

    // 把常用方法暴露给父组件
    useImperativeHandle<unknown, IMessageRichTextRef>(
      ref,
      () => {
        return {
          focus,
          insertContent,
          insertMember,
          insertEmoji,
          getInnerHTML,
          setInnerHTML,
          getRichTextValue,
        }
      },
      [insertContent, insertMember, insertEmoji, setInnerHTML, getRichTextValue],
    )

    return (
      <StyledRichText id={id} onFocus={onFocus}>
        <div className="message-richtext-wrapper">
          <pre
            className="message-richtext-editor"
            data-placeholder={placeholder}
            ref={editorRef}
            contentEditable="true"
            onFocus={() => {}}
            onBlur={() => {
              backupFocus()
              onBlur?.()
            }}
            onKeyDown={onKeyDown}
            onContextMenu={onContextMenu}
            onPaste={handlePaste}
            onInput={handleInput}
            onCompositionStart={handleCompositionStart}
            onCompositionEnd={handleCompositionEnd}
            role="richtext-box"
            aria-hidden
          />
        </div>
      </StyledRichText>
    )
  },
)

export const MemoMessageRichText = React.memo(MessageRichText)

// 富文本编辑器样式
const StyledRichText = styled("div")({
  display: "inline-flex",
  flexGrow: 1,
  minWidth: "calc(100% - 150px)",
  maxWidth: "100%",
  outline: "none",
  fontSize: "14px",
  lineHeight: "20px",

  ".message-richtext-wrapper": {
    flexGrow: 1,
    maxHeight: "100px",
    overflowY: "auto",

    ".message-richtext-editor": {
      position: "relative",
      padding: 0,
      margin: 0,
      whiteSpace: "pre-wrap",
      wordBreak: "break-word",
      border: "none",
      outline: "none",
      cursor: "text",
      backgroundColor: "unset",
      minHeight: "20px",
      overflowX: "hidden",

      "&:empty::before": {
        position: "absolute",
        width: "100%",
        content: "attr(data-placeholder)",
        color: "#888",
        cursor: "text",
        overflow: "hidden",
        whiteSpace: "nowrap",
        textOverflow: "ellipsis",
      },
    },
  },
})
