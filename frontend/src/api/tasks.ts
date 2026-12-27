import type { NewTask, Task } from '../types'

/** タスクを登録し、登録後のタスクを返す。通信の失敗やHTTPエラーのときは例外になる */
export async function createTask(task: NewTask): Promise<Task> {
  const response = await fetch('/api/tasks', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(task),
  })
  if (!response.ok) throw new Error(`タスクの登録に失敗しました（HTTP ${response.status}）`)
  return response.json()
}
