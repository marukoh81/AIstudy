import type { Task } from '../types'
import { getDueState, getDueText } from '../utils/dueDate'

const STYLES = {
  overdue: { card: 'bg-overdue', meta: 'text-overdue-text', due: 'font-bold' },
  today: { card: 'bg-today', meta: 'text-today-text', due: 'font-bold' },
  normal: { card: 'bg-white', meta: 'text-sub', due: '' },
}

export function TaskCard({ task }: { task: Task }) {
  const style = STYLES[getDueState(task)]
  const dueText = getDueText(task)

  return (
    <li className={`rounded-lg px-3.5 py-2.5 shadow-sm ${style.card}`}>
      <p className="font-semibold wrap-anywhere">{task.title}</p>
      <p className={`mt-1 flex justify-between gap-3 text-[13px] ${style.meta}`}>
        <span>優先度：{task.priority}</span>
        {dueText !== null && <span className={style.due}>{dueText}</span>}
      </p>
    </li>
  )
}
