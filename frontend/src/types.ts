// APIとやり取りするデータの形。バックエンドのTaskListResponse、TaskResponse、TaskSaveRequestに合わせる

export type Task = {
  id: number
  listId: number
  title: string
  description: string
  priority: '高' | '中' | '低'
  /** 「2026-12-24」の形。期限がないときはnull */
  dueDate: string | null
}

/** 画面で入力し、登録と更新で送る内容。番号は含まない */
export type TaskInput = Omit<Task, 'id'>

/** タスクを入れる位置。beforeIdのタスクの前を表し、nullならリストの末尾を表す */
export type TaskPosition = { listId: number; beforeId: number | null }

/** 並べ替えの基準。バックエンドのTaskSortKeyに合わせる */
export type SortKey = 'PRIORITY' | 'DUE_DATE'

export type TaskList = {
  id: number
  name: string
  /** 並び順どおりに入っている */
  tasks: Task[]
}
