import { CSSProperties, useEffect } from "react"
import { FallbackProps } from "react-error-boundary"

import { instantLogReport, LOG_TYPE } from "~/utils/logUpload"

/**
 * 错误提示组件
 *
 * @param {FallbackProps} props - 组件的属性
 * @param {Error} props.error - 发生的错误对象
 * @param {() => void} props.resetErrorBoundary - 重置错误边界的函数
 * @returns {JSX.Element} 错误提示组件的 JSX 元素
 */
export function ErrorFallbackComponent({ error, resetErrorBoundary }: FallbackProps) {
  /**
   * 错误提示组件的样式
   *
   * @type {CSSProperties}
   */
  const errorFallbackStyle: CSSProperties = {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    height: "100%",
    padding: 50,
    background: "#f8f8f8",
  }

  /**
   * 错误文本的样式
   *
   * @type {CSSProperties}
   */
  const errorTextStyle: CSSProperties = {
    color: "red",
    fontFamily: "monospace",
    fontSize: "16px",
    whiteSpace: "pre-wrap",
    marginBottom: "20px",
  }

  /**
   * 重新加载按钮的样式
   *
   * @type {CSSProperties}
   */
  const buttonStyle: CSSProperties = {
    padding: "10px 20px",
    background: "#007bff",
    color: "#fff",
    border: "none",
    borderRadius: "5px",
    cursor: "pointer",
    fontSize: "16px",
  }

  useEffect(() => {
    instantLogReport("应用崩溃了", { error, resetErrorBoundary }, LOG_TYPE.CRASH)
  }, [])

  return (
    <div style={errorFallbackStyle}>
      <p style={{ fontSize: "24px" }}>程序发生了错误:</p>
      <pre style={errorTextStyle}>{error.stack}</pre>
      <button style={buttonStyle} onClick={resetErrorBoundary}>
        重新加载
      </button>
    </div>
  )
}
