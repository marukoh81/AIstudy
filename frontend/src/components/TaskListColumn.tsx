import { useEffect, useRef } from 'react'
import type { TaskList } from '../types'
import { TaskCard } from './TaskCard'

type Props = {
  list: TaskList
  onAdd: () => void
}

export function TaskListColumn({ list, onAdd }: Props) {
  const cardsRef = useRef<HTMLUListElement>(null)
  const count = list.tasks.length
  const previousCount = useRef(count)

  // 追加したタスクは末尾に入るため、見える位置までスクロールする
  useEffect(() => {
    if (count > previousCount.current && cardsRef.current) {
      cardsRef.current.scrollTop = cardsRef.current.scrollHeight
    }
    previousCount.current = count
  }, [count])

  return (
    <section aria-label={list.name} className="flex max-h-full flex-col rounded-[10px] bg-list">
      <div className="flex items-baseline gap-2 px-4 pt-3 pb-1">
        <h2 className="text-base font-bold">{list.name}</h2>
        <span className="text-sub">{count}件</span>
      </div>
      {count === 0 ? (
        <p className="px-3 py-5 text-center text-sub">タスクはありません</p>
      ) : (
        // カードが多いときは、リストの中だけをスクロールする
        <ul ref={cardsRef} className="flex min-h-0 flex-col gap-2 overflow-y-auto px-3 py-2">
          {list.tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </ul>
      )}
      <button
        type="button"
        onClick={onAdd}
        className="mx-3 mt-1 mb-3 cursor-pointer rounded-md p-2 text-left hover:bg-list-hover"
      >
        ＋ タスクを追加
      </button>
    </section>
  )
}
