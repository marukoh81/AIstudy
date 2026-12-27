import {
  DndContext,
  type DragEndEvent,
  DragOverlay,
  PointerSensor,
  useSensor,
  useSensors,
} from '@dnd-kit/core'
import { useEffect, useRef, useState } from 'react'
import type { SortKey, Task, TaskList, TaskPosition } from '../types'
import { getAddButtonId, getCardId } from '../utils/cardId'
import { findDropTarget } from '../utils/dropPosition'
import { DraggedCard } from './TaskCard'
import { TaskDialog } from './TaskDialog'
import { TaskListColumn } from './TaskListColumn'

// 標準では英語の読み上げが入る。ドラッグはマウス専用で、キーボードでは編集画面から移すため、読み上げない
const NO_ANNOUNCEMENTS = {
  onDragStart: () => undefined,
  onDragOver: () => undefined,
  onDragEnd: () => undefined,
  onDragCancel: () => undefined,
}

type Props = {
  lists: TaskList[]
  /** 移動や並べ替えを保存している間はfalse */
  movable: boolean
  onTaskSaved: (task: Task) => void
  onTaskDeleted: (task: Task) => void
  onTaskMoved: (task: Task, position: TaskPosition) => void
  onSort: (listId: number, key: SortKey) => Promise<void>
}

export function Board({ lists, movable, onTaskSaved, onTaskDeleted, onTaskMoved, onSort }: Props) {
  // 編集画面で開いているもの。taskがnullのときは追加。閉じている間は全体がnull
  const [opened, setOpened] = useState<{ task: Task | null; listId: number } | null>(null)
  // 編集画面を閉じた後に、フォーカスを移す要素のid
  const focusId = useRef<string | null>(null)
  const [dragged, setDragged] = useState<Task | null>(null)
  // 少し動かすまではドラッグとせず、クリックで編集画面を開けるようにする
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 5 } }))

  /** 保存中に開くと、後から届いた結果が編集した内容を上書きするおそれがあるため、開かない */
  function openDialog(task: Task | null, listId: number) {
    if (movable) setOpened({ task, listId })
  }

  function handleDragEnd({ active, over }: DragEndEvent) {
    setDragged(null)
    // リストの外でドロップしたときは、元の位置のままにする
    if (over) onTaskMoved(active.data.current!.task as Task, over.data.current as TaskPosition)
  }

  function handleSaved(saved: Task) {
    if (opened?.task) focusId.current = getCardId(saved.id)
    onTaskSaved(saved)
  }

  function handleDeleted(deleted: Task) {
    focusId.current = getAddButtonId(deleted.listId)
    onTaskDeleted(deleted)
  }

  // 移動や削除をすると、編集画面を開いたカードがなくなり、フォーカスが自動では戻らない
  useEffect(() => {
    if (opened !== null || focusId.current === null) return
    document.getElementById(focusId.current)?.focus()
    focusId.current = null
  }, [opened])

  return (
    <main className="grid min-h-0 flex-1 grid-cols-3 grid-rows-[minmax(0,1fr)] items-start gap-5 px-8 pb-6">
      <DndContext
        sensors={sensors}
        collisionDetection={findDropTarget}
        accessibility={{ announcements: NO_ANNOUNCEMENTS }}
        onDragStart={({ active }) => setDragged(active.data.current!.task as Task)}
        onDragEnd={handleDragEnd}
        onDragCancel={() => setDragged(null)}
      >
        {lists.map((list) => (
          <TaskListColumn
            key={list.id}
            list={list}
            movable={movable}
            onSort={(key) => onSort(list.id, key)}
            onAdd={() => openDialog(null, list.id)}
            onEdit={(task) => openDialog(task, list.id)}
          />
        ))}
        <DragOverlay dropAnimation={null}>{dragged && <DraggedCard task={dragged} />}</DragOverlay>
      </DndContext>
      {opened !== null && (
        <TaskDialog
          lists={lists}
          task={opened.task}
          initialListId={opened.listId}
          onSaved={handleSaved}
          onDeleted={handleDeleted}
          onClose={() => setOpened(null)}
        />
      )}
    </main>
  )
}
