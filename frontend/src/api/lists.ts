import type { SortKey, TaskList } from '../types'

/** すべてのリストとタスクを取得する。通信の失敗やHTTPエラーのときは例外になる */
export async function fetchLists(signal?: AbortSignal): Promise<TaskList[]> {
  const response = await fetch('/api/lists', { signal })
  if (!response.ok) throw new Error(`一覧の取得に失敗しました（HTTP ${response.status}）`)
  return response.json()
}

/** リストを1回だけ並べ替えて保存し、並べ替えたリストを返す。通信の失敗やHTTPエラーのときは例外になる */
export async function sortList(id: number, key: SortKey): Promise<TaskList> {
  const response = await fetch(`/api/lists/${id}/sort`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ key }),
  })
  if (!response.ok) throw new Error(`リストの並べ替えに失敗しました（HTTP ${response.status}）`)
  return response.json()
}
