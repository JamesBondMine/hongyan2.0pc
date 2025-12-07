import Storage from "store"

import { PUBLIC_NETWORK_URL } from "~/constant"

type FetchIpOptions = {
  perRequestTimeoutMs?: number // 单个请求超时
  overallTimeoutMs?: number // 整体兜底超时
  cacheTtlMs?: number // 缓存 TTL
  force?: boolean // 是否跳过缓存强制请求
}

const DEFAULTS: Required<FetchIpOptions> = {
  perRequestTimeoutMs: 3000,
  overallTimeoutMs: 6000,
  cacheTtlMs: 10 * 60 * 1000, // 10 分钟
  force: false,
}

const CACHE_KEY = "PUBLIC_IP_CACHE" as const

const ipv4 = /^(25[0-5]|2[0-4]\d|[01]?\d?\d)(\.(25[0-5]|2[0-4]\d|[01]?\d?\d)){3}$/
const ipv6 = /^(([0-9a-f]{1,4}:){7}[0-9a-f]{1,4}|(([0-9a-f]{1,4}:){1,7}:)|(::1)|(::))$/i

function isValidIp(s: string): boolean {
  const v = s.trim()

  return ipv4.test(v) || ipv6.test(v)
}

function readCache(): { ip: string; ts: number } | null {
  try {
    const raw = Storage.get(CACHE_KEY)

    if (!raw) return null

    const { ip, ts } = raw

    if (typeof ip === "string" && typeof ts === "number") return { ip, ts }

    return null
  } catch {
    return null
  }
}

function writeCache(ip: string) {
  try {
    Storage.set(CACHE_KEY, { ip, ts: Date.now() })
  } catch {
    /* empty */
  }
}

function withTimeout<T>(p: Promise<T>, ms: number, tag = "request"): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = setTimeout(() => reject(new Error(`Timeout(${tag}): ${ms}ms`)), ms)
    p.then((v) => {
      clearTimeout(t)
      resolve(v)
    }).catch((e) => {
      clearTimeout(t)
      reject(e)
    })
  })
}

async function fetchOne(url: string, ms: number, signal?: AbortSignal): Promise<string> {
  const res = await withTimeout(
    fetch(url, {
      signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (compatible; IP-Checker/1.0)",
      },
    })
      .then((r) => {
        if (!r.ok) {
          throw new Error(`HTTP ${r.status}: ${r.statusText}`)
        }

        return r.text()
      })
      .then((text) => text.trim()),
    ms,
    url,
  )

  if (!isValidIp(res)) throw new Error(`Invalid IP from ${url}: "${res.slice(0, 120)}"`)

  return res
}

export async function fetchPublicNetwork(opts: FetchIpOptions = {}): Promise<string> {
  const { perRequestTimeoutMs, overallTimeoutMs, cacheTtlMs, force } = { ...DEFAULTS, ...opts }

  // 缓存命中
  if (!force) {
    const cached = readCache()

    if (cached && Date.now() - cached.ts < cacheTtlMs) {
      return cached.ip
    }
  }

  const controllers = PUBLIC_NETWORK_URL.map(() => new AbortController())

  const racers = PUBLIC_NETWORK_URL.map((url, i) => fetchOne(url, perRequestTimeoutMs, controllers[i].signal))

  try {
    const ip = await Promise.any(racers)
    writeCache(ip)

    return ip
  } catch (err) {
    controllers.forEach((c) => c.abort())

    return ""
  }
}
