import { useState } from 'react'
import type { Task, TaskList } from '../types'
import { TaskDialog } from './TaskDialog'
import { TaskListColumn } from './TaskListColumn'

type Props = {
  lists: TaskList[]
  onTaskCreated: (task: Task) => void
}

export function Board({ lists, onTaskCreated }: Props) {
  // 「＋ タスクを追加」を押したリストの番号。追加画面を閉じている間はnull
  const [addingListId, setAddingListId] = useState<number | null>(null)

  return (
    <main className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)] items-start gap-5 px-8 pb-6">
      {lists.map((list) => (
        <TaskListColumn key={list.id} list={list} onAdd={() => setAddingListId(list.id)} />
      ))}
      {addingListId !== null && (
        <TaskDialog
          lists={lists}
          initialListId={addingListId}
          onSaved={onTaskCreated}
          onClose={() => setAddingListId(null)}
        />
      )}
    </main>
  )
}
