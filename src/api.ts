import type { RepoScan } from './types'

export interface ServerInfo {
  cwd: string
  name: string
}

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url)
  const text = await res.text()
  let data: unknown
  try {
    data = text ? JSON.parse(text) : {}
  } catch {
    throw new Error(`Server returned a non-JSON response (status ${res.status}).`)
  }
  if (!res.ok) {
    const message =
      data && typeof data === 'object' && 'error' in data
        ? String((data as { error: unknown }).error)
        : `Request failed with status ${res.status}`
    throw new Error(message)
  }
  return data as T
}

export function fetchInfo(): Promise<ServerInfo> {
  return getJson<ServerInfo>('/api/info')
}

export function scanRepo(path: string): Promise<RepoScan> {
  return getJson<RepoScan>(`/api/scan?path=${encodeURIComponent(path)}`)
}
