import type { TaskList } from '../types'
import { TaskCard } from './TaskCard'

export function TaskListColumn({ list }: { list: TaskList }) {
  return (
    <section aria-label={list.name} className="flex max-h-full flex-col rounded-[10px] bg-list pb-1">
      <div className="flex items-baseline gap-2 px-4 pt-3 pb-1">
        <h2 className="text-base font-bold">{list.name}</h2>
        <span className="text-sub">{list.tasks.length}件</span>
      </div>
      {list.tasks.length === 0 ? (
        <p className="px-3 py-5 text-center text-sub">タスクはありません</p>
      ) : (
        // カードが多いときは、リストの中だけをスクロールする
        <ul className="flex min-h-0 flex-col gap-2 overflow-y-auto px-3 py-2">
          {list.tasks.map((task) => (
            <TaskCard key={task.id} task={task} />
          ))}
        </ul>
      )}
    </section>
  )
}
