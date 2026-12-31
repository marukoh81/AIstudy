import { useEffect, useState } from 'react'
import { fetchLists, sortList } from './api/lists'
import { saveTaskPosition } from './api/tasks'
import { Board } from './components/Board'
import type { SortKey, Task, TaskList, TaskPosition } from './types'
import { getTodayText } from './utils/dueDate'
import { getPosition, moveTask } from './utils/taskPosition'

export default function App() {
  // 読み込みが終わるまではnull
  const [lists, setLists] = useState<TaskList[] | null>(null)
  const [failed, setFailed] = useState(false)
  // 移動や並べ替えを保存している間はtrue。変更が重ならないよう、次の操作を受け付けない
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)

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

  /** 保存されたタスクを一覧に反映する。新しく入ったリストでは末尾に加え、同じリストなら位置を変えない */
  function handleTaskSaved(saved: Task) {
    setSaveFailed(false)
    setLists(
      (current) =>
        current?.map((list) => {
          const others = list.tasks.filter((task) => task.id !== saved.id)
          if (list.id !== saved.listId) return { ...list, tasks: others }
          if (others.length === list.tasks.length) return { ...list, tasks: [...others, saved] }
          return { ...list, tasks: list.tasks.map((task) => (task.id === saved.id ? saved : task)) }
        }) ?? null,
    )
  }

  function handleTaskDeleted(deleted: Task) {
    setSaveFailed(false)
    setLists(
      (current) =>
        current?.map((list) => ({ ...list, tasks: list.tasks.filter((task) => task.id !== deleted.id) })) ?? null,
    )
  }

  /** 先に画面のカードを移してから保存し、失敗したら元の位置に戻す */
  async function handleTaskMoved(task: Task, position: TaskPosition) {
    if (lists === null) return
    const original = getPosition(lists, task)
    if (position.listId === original.listId && position.beforeId === original.beforeId) return

    setLists((current) => current && moveTask(current, task, position))
    setSaving(true)
    setSaveFailed(false)
    try {
      await saveTaskPosition(task.id, position)
    } catch {
      setLists((current) => current && moveTask(current, task, original))
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  async function handleSort(listId: number, key: SortKey) {
    if (saving) return
    setSaving(true)
    setSaveFailed(false)
    try {
      const sorted = await sortList(listId, key)
      setLists((current) => current?.map((list) => (list.id === listId ? sorted : list)) ?? null)
    } catch {
      setSaveFailed(true)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex h-screen flex-col">
      <header className="flex items-baseline gap-4 px-8 py-4">
        <h1 className="text-[22px] font-bold">タスク管理</h1>
        <p className="text-sub">{getTodayText()}</p>
      </header>
      {failed ? (
        <p role="alert" className="mx-8 rounded-md bg-overdue px-4 py-2.5 text-overdue-text">
          タスクを読み込めませんでした。サーバーが起動しているか確認し、画面を開き直してください。
        </p>
      ) : lists === null ? (
        <p className="px-8 text-sub">読み込み中…</p>
      ) : (
        <>
          {saveFailed && (
            <p role="alert" className="mx-8 mb-4 rounded-md bg-overdue px-4 py-2.5 text-overdue-text">
              保存できませんでした。サーバーが起動しているか確認してください。
            </p>
          )}
          <Board
            lists={lists}
            movable={!saving}
            onTaskSaved={handleTaskSaved}
            onTaskDeleted={handleTaskDeleted}
            onTaskMoved={handleTaskMoved}
            onSort={handleSort}
          />
        </>
      )}
    </div>
  )
}
