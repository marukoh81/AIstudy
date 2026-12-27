import { useDraggable, useDroppable } from '@dnd-kit/core'
import type { ReactNode } from 'react'
import type { Task, TaskPosition } from '../types'
import { getCardId } from '../utils/cardId'
import { getDueState, getDueText } from '../utils/dueDate'
import { DropLine } from './DropLine'

const STYLES = {
  overdue: { card: 'bg-overdue', meta: 'text-overdue-text', due: 'font-bold' },
  today: { card: 'bg-today', meta: 'text-today-text', due: 'font-bold' },
  normal: { card: 'bg-white', meta: 'text-sub', due: '' },
}

const getCardClass = (task: Task) => `rounded-lg px-3.5 py-2.5 ${STYLES[getDueState(task)].card}`

type Props = {
  task: Task
  /** 移動や並べ替えを保存している間はfalse */
  movable: boolean
  onEdit: () => void
}

export function TaskCard({ task, movable, onEdit }: Props) {
  const id = getCardId(task.id)
  const { setNodeRef: setDragRef, listeners, isDragging } = useDraggable({ id, data: { task }, disabled: !movable })
  const position: TaskPosition = { listId: task.listId, beforeId: task.id }
  const { setNodeRef: setDropRef, isOver } = useDroppable({ id, data: position })

  return (
    <li
      ref={(node) => {
        setDragRef(node)
        setDropRef(node)
      }}
      {...listeners}
      className={`relative shadow-sm outline-offset-2 outline-primary hover:shadow-md has-focus-visible:outline-3 ${isDragging ? 'opacity-40' : ''} ${getCardClass(task)}`}
    >
      {isOver && <DropLine className="absolute inset-x-0 -top-1.5" />}
      <CardContent task={task}>
        {/* after:で押せる範囲をカード全体に広げ、フォーカスの枠もカードに付ける */}
        <button
          id={id}
          type="button"
          aria-haspopup="dialog"
          onClick={onEdit}
          className="cursor-pointer text-left outline-none! after:absolute after:inset-0"
        >
          {task.title}
        </button>
      </CardContent>
    </li>
  )
}

/** ドラッグ中に、マウスに付いて動くカード */
export function DraggedCard({ task }: { task: Task }) {
  return (
    <div className={`cursor-grabbing shadow-lg ${getCardClass(task)}`}>
      <CardContent task={task}>{task.title}</CardContent>
    </div>
  )
}

function CardContent({ task, children }: { task: Task; children: ReactNode }) {
  const style = STYLES[getDueState(task)]
  const dueText = getDueText(task)

  return (
    <>
      <p className="font-semibold wrap-anywhere">{children}</p>
      <p className={`mt-1 flex justify-between gap-3 text-[13px] ${style.meta}`}>
        <span>優先度：{task.priority}</span>
        {dueText !== null && <span className={style.due}>{dueText}</span>}
      </p>
    </>
  )
}
