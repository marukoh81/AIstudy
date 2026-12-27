// APIとやり取りするデータの形。バックエンドのTaskListResponse、TaskResponse、TaskCreateRequestに合わせる

export type Task = {
  id: number
  listId: number
  title: string
  description: string
  priority: '高' | '中' | '低'
  /** 「2026-12-24」の形。期限がないときはnull */
  dueDate: string | null
}

/** 登録するタスク。番号はDBが決める */
export type NewTask = Omit<Task, 'id'>

export type TaskList = {
  id: number
  name: string
  /** 並び順どおりに入っている */
  tasks: Task[]
}
