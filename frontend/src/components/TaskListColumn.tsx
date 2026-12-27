import { useDroppable } from '@dnd-kit/core'
import { useEffect, useRef } from 'react'
import type { SortKey, Task, TaskList, TaskPosition } from '../types'
import { getAddButtonId } from '../utils/cardId'
import { DropLine } from './DropLine'
import { TaskCard } from './TaskCard'

const SORTS: { key: SortKey; label: string }[] = [
  { key: 'PRIORITY', label: '優先度順' },
  { key: 'DUE_DATE', label: '期限順' },
]

type Props = {
  list: TaskList
  movable: boolean
  onSort: (key: SortKey) => Promise<void>
  onAdd: () => void
  onEdit: (task: Task) => void
}

export function TaskListColumn({ list, movable, onSort, onAdd, onEdit }: Props) {
  const cardsRef = useRef<HTMLUListElement>(null)
  const count = list.tasks.length
  const lastId = list.tasks.at(-1)?.id
  const previous = useRef({ count, lastId })
  const position: TaskPosition = { listId: list.id, beforeId: null }
  const { setNodeRef, isOver } = useDroppable({ id: `list-${list.id}`, data: position })

  // 末尾にタスクが増えたときは、見える位置までスクロールする
  useEffect(() => {
    if (count > previous.current.count && lastId !== previous.current.lastId && cardsRef.current) {
      cardsRef.current.scrollTop = cardsRef.current.scrollHeight
    }
    previous.current = { count, lastId }
  }, [count, lastId])

  async function handleSort(key: SortKey) {
    await onSort(key)
    // 並べ替えた結果を、先頭から見えるようにする
    if (cardsRef.current) cardsRef.current.scrollTop = 0
  }

  return (
    <section ref={setNodeRef} aria-label={list.name} className="flex max-h-full flex-col rounded-[10px] bg-list">
      <div className="flex items-baseline gap-2 pt-3 pr-3 pb-1 pl-4">
        <h2 className="text-base font-bold">{list.name}</h2>
        <span className="mr-auto text-sub">{count}件</span>
        {SORTS.map(({ key, label }) => (
          <button
            key={key}
            type="button"
            aria-label={`${list.name}を${label}に並べ替え`}
            onClick={() => handleSort(key)}
            className="cursor-pointer rounded-md border border-line bg-white px-2.5 py-0.5 text-[13px] hover:bg-list-hover"
          >
            {label}
          </button>
        ))}
      </div>
      {count === 0 ? (
        <p className="px-3 py-5 text-center text-sub">タスクはありません</p>
      ) : (
        // カードが多いときは、リストの中だけをスクロールする
        <ul ref={cardsRef} className="flex min-h-0 flex-col gap-2 overflow-y-auto px-3 py-2">
          {list.tasks.map((task) => (
            <TaskCard key={task.id} task={task} movable={movable} onEdit={() => onEdit(task)} />
          ))}
        </ul>
      )}
      {/* 線を出しても、下のボタンの位置がずれないようにする */}
      <div className="relative">{isOver && <DropLine className="absolute inset-x-3 -top-1.5" />}</div>
      <button
        id={getAddButtonId(list.id)}
        type="button"
        onClick={onAdd}
        className="mx-3 mt-1 mb-3 cursor-pointer rounded-md p-2 text-left hover:bg-list-hover"
      >
        ＋ タスクを追加
      </button>
    </section>
  )
}
