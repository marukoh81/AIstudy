import type { TaskList } from '../types'
import { TaskListColumn } from './TaskListColumn'

export function Board({ lists }: { lists: TaskList[] }) {
  return (
    <main className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)] items-start gap-5 px-8 pb-6">
      {lists.map((list) => (
        <TaskListColumn key={list.id} list={list} />
      ))}
    </main>
  )
}
