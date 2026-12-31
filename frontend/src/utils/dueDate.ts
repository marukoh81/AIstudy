import type { Task } from '../types'

const DONE_LIST_ID = 3

export type DueState = 'overdue' | 'today' | 'normal'

/** このPCの時刻での今日を「2026-12-24」の形で返す（toISOStringは時差で日付がずれるため使わない） */
function today(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${now.getFullYear()}-${month}-${day}`
}

/** 「2026年12月24日(木)」のような、このPCの時刻での今日の表示を返す */
export function getTodayText(): string {
  return new Date().toLocaleDateString('ja-JP', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
    weekday: 'short',
  })
}

/** 期限の状態を返す。期限のないタスクと、完了したタスクは強調しない */
export function getDueState(task: Task): DueState {
  if (task.dueDate === null || task.listId === DONE_LIST_ID) return 'normal'
  if (task.dueDate < today()) return 'overdue'
  return task.dueDate === today() ? 'today' : 'normal'
}

/** 「期限切れ 12/20(日)」のような、期限の表示を返す。期限がなければnull */
export function getDueText(task: Task): string | null {
  if (task.dueDate === null) return null
  // 日付だけの文字列は世界標準時として読まれるため、表示も世界標準時にそろえ、時差で日付がずれないようにする
  const date = new Date(task.dueDate).toLocaleDateString('ja-JP', {
    month: 'numeric',
    day: 'numeric',
    weekday: 'short',
    timeZone: 'UTC',
  })
  const label = { overdue: '期限切れ ', today: '今日 ', normal: '' }[getDueState(task)]
  return `${label}${date}`
}
