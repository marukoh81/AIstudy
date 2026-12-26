import { useEffect, useState } from 'react'
import { fetchLists } from './api/lists'
import { Board } from './components/Board'
import type { TaskList } from './types'

export default function App() {
  // 読み込みが終わるまではnull
  const [lists, setLists] = useState<TaskList[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const controller = new AbortController()
    fetchLists(controller.signal)
      .then(setLists)
      .catch(() => {
        // 画面を閉じたことによる中断は、失敗として扱わない
        if (!controller.signal.aborted) setFailed(true)
      })
    return () => controller.abort()
  }, [])

  return (
    <div className="flex h-screen flex-col">
      <header className="px-8 py-4">
        <h1 className="text-[22px] font-bold">タスク管理</h1>
      </header>
      {failed ? (
        <p role="alert" className="mx-8 rounded-md bg-overdue px-4 py-2.5 text-overdue-text">
          タスクを読み込めませんでした。サーバーが起動しているか確認し、画面を開き直してください。
        </p>
      ) : lists === null ? (
        <p className="px-8 text-sub">読み込み中…</p>
      ) : (
        <Board lists={lists} />
      )}
    </div>
  )
}
