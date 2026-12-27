import type { Task, TaskList, TaskPosition } from '../types'

/** タスクの今の位置を返す */
export function getPosition(lists: TaskList[], task: Task): TaskPosition {
  const tasks = lists.find((list) => list.id === task.listId)?.tasks ?? []
  const index = tasks.findIndex((other) => other.id === task.id)
  return { listId: task.listId, beforeId: tasks[index + 1]?.id ?? null }
}

/** タスクを指定した位置へ移した一覧を返す。元の一覧は変えない */
export function moveTask(lists: TaskList[], task: Task, { listId, beforeId }: TaskPosition): TaskList[] {
  return lists.map((list) => {
    const tasks = list.tasks.filter((other) => other.id !== task.id)
    if (list.id === listId) {
      const index = tasks.findIndex((other) => other.id === beforeId)
      tasks.splice(index === -1 ? tasks.length : index, 0, { ...task, listId })
    }
    return { ...list, tasks }
  })
}
