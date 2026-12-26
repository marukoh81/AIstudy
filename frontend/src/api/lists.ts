import type { TaskList } from '../types'

/** すべてのリストとタスクを取得する。通信の失敗やHTTPエラーのときは例外になる */
export async function fetchLists(signal?: AbortSignal): Promise<TaskList[]> {
  const response = await fetch('/api/lists', { signal })
  if (!response.ok) throw new Error(`一覧の取得に失敗しました（HTTP ${response.status}）`)
  return response.json()
}
