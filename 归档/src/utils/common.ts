import pkg from "../../package.json"

export const matchConversationId = (conversationId = "") => {
  if (/^(FRIEND|GROUP)-.*/.test(conversationId)) {
    const [type, id] = conversationId.split("-")

    return {
      type: type.toLowerCase(),
      id,
    }
  }

  return {}
}

// react-router provider环境外获取页面路径
export const getRoutePathname = () => {
  if (import.meta.env.DEV) {
    return window.location.pathname
  }

  // 生产环境为hash路由，需获取hash路径
  return window.location.hash.replace(/#|\?.*/g, "")
}

export const createRouteLink = (path: string) => {
  if (import.meta.env.DEV) {
    return window.location.origin + path
  }

  // 生产环境为hash路由，需获取hash路径
  return window.location.href.replace(window.location.hash, "#" + path)
}

export const jsonParse = (obj: any) => {
  try {
    return JSON.parse(obj)
  } catch (err) {
    return obj
  }
}

// 验证邮箱格式
export function isValidEmail(email: string) {
  const regex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/

  return regex.test(email)
}

// 手机号验证格式
export function isValidPhone(phone: string) {
  const regex = /^\d+$/

  return regex.test(phone)
}

// 特殊符号过滤为字符实体
export function htmlEscape(text: string) {
  return (text || "").replace(/[&<>"]/g, (match: string) => {
    switch (match) {
      case "&":
        return "&amp;"
      case "<":
        return "&lt;"
      case ">":
        return "&gt;"
      case '"':
        // 如果双引号出现在属性值中，也需要转义
        // 或者使用 "\"" 转为 &#34;，但注意这通常不是必需的，除非在特定的上下文中
        return "&#34;"
      default:
        return match
    }
  })
}

export const getUserAgentParams = (name: string, separator = "/") => {
  const findParams = navigator.userAgent.split(" ").find((item) => item.indexOf(name) > -1) || ""

  return findParams.split(separator)?.[1] || ""
}

// 数组去重并保持顺序
export const arrayUnRepeatEnsureSort = (data: any[] = [], primaryKey = "id") => {
  const uniqueData = data.reduce((acc, current) => {
    const id = current[primaryKey]

    if (acc.has(id)) {
      acc.delete(id)
    }

    acc.set(id, current)

    return acc
  }, new Map())

  return [...uniqueData.values()]
}

// 应用版本号，eg: 1.4.3
export const getAppVersion = (name = "AppVersion") => {
  return getUserAgentParams(name).split("_")[0] || pkg.version
}

// 应用版本号，包含版本号和构建日期，eg: 1.4.3 20240921
export const getFullAppVersion = (name = "AppVersion") => {
  return getUserAgentParams(name).replace("_", " ") || pkg.version
}

export const arrayToMap = (arr: any[], key: string) => {
  return new Map(arr.map((item) => [item[key], item]))
}

export const delay = (time = 100) => {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      resolve(true)
      clearTimeout(timer)
    }, time)
  })
}

export const asyncFilter = <T>(array: T[], callback: (element: T, index: number) => Promise<boolean>): Promise<T[]> => {
  return new Promise((resolve, reject) => {
    const filteredArray: T[] = []
    let count = 0

    if (!array.length) {
      resolve(filteredArray)
    }

    array.forEach((element, index) => {
      callback(element, index)
        .then((result) => {
          if (result) {
            filteredArray.push(element)
          }

          count++

          if (count === array.length) {
            resolve(filteredArray)
          }
        })
        .catch(reject)
    })
  })
}
