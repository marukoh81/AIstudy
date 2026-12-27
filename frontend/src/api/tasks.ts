import type { Task, TaskInput, TaskPosition } from '../types'

async function send(method: 'POST' | 'PUT', url: string, body: TaskInput | TaskPosition): Promise<Task> {
  const response = await fetch(url, {
    method,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  })
  if (!response.ok) throw new Error(`タスクの保存に失敗しました（HTTP ${response.status}）`)
  return response.json()
}

// どれも保存後のタスクを返し、通信の失敗やHTTPエラーのときは例外になる

export const createTask = (input: TaskInput) => send('POST', '/api/tasks', input)

export const updateTask = (id: number, input: TaskInput) => send('PUT', `/api/tasks/${id}`, input)

export const saveTaskPosition = (id: number, position: TaskPosition) =>
  send('PUT', `/api/tasks/${id}/position`, position)
