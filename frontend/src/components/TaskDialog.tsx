import { type FormEvent, useEffect, useRef, useState } from 'react'
import { createTask, deleteTask, updateTask } from '../api/tasks'
import type { Task, TaskInput, TaskList } from '../types'
import { type TaskErrors, validateTask } from '../utils/validateTask'
import { BUTTON } from './buttonStyle'
import { ConfirmDialog } from './ConfirmDialog'

type Props = {
  lists: TaskList[]
  /** 編集するタスク。追加のときはnull */
  task: Task | null
  /** 「状態」に最初に入れるリスト */
  initialListId: number
  onSaved: (task: Task) => void
  onDeleted: (task: Task) => void
  onClose: () => void
}

const LABEL = 'mb-1 block text-sm font-semibold'
const INPUT =
  'block w-full rounded-md border border-line bg-white px-2.5 py-2 aria-invalid:border-danger'
const ERROR = 'mt-1 text-sm text-danger'

/** タスク編集画面。追加と編集の両方で使う。表示している間だけ部品を置き、閉じたら外す */
export function TaskDialog({ lists, task, initialListId, onSaved, onDeleted, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [errors, setErrors] = useState<TaskErrors>({})
  const [saving, setSaving] = useState(false)
  // 保存や削除に失敗したときのメッセージ
  const [failure, setFailure] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const form = event.currentTarget
    const data = new FormData(form)
    // oxlint-disable-next-line typescript/no-base-to-string -- ファイルの入力欄はなく、値は必ず文字列になる
    const text = (name: string) => String(data.get(name))
    const input: TaskInput = {
      listId: Number(text('listId')),
      title: text('title').trim(),
      description: text('description'),
      priority: text('priority') as Task['priority'],
      dueDate: text('dueDate') || null,
    }

    // 入力が途中の日付や、存在しない日付では、値が空になる。期限なしとして保存しないよう、入力欄の状態も確かめる
    const dueDateValid = form.querySelector<HTMLInputElement>('[name="dueDate"]')?.validity.valid ?? true
    const found = validateTask(input, dueDateValid)
    setErrors(found)
    setFailure(null)
    const invalidName = (['title', 'description', 'dueDate'] as const).find((name) => found[name] !== undefined)
    if (invalidName !== undefined) {
      form.querySelector<HTMLElement>(`[name="${invalidName}"]`)?.focus()
      return
    }

    setSaving(true)
    try {
      onSaved(await (task === null ? createTask(input) : updateTask(task.id, input)))
      // closeを呼ぶと、開く前に選んでいたボタンへフォーカスが戻る
      dialogRef.current?.close()
    } catch {
      setFailure('保存できませんでした。サーバーが起動しているか確認してください。')
      setSaving(false)
    }
  }

  async function handleDelete(target: Task) {
    setSaving(true)
    setFailure(null)
    try {
      await deleteTask(target.id)
      onDeleted(target)
      dialogRef.current?.close()
    } catch {
      setFailure('削除できませんでした。サーバーが起動しているか確認してください。')
      setSaving(false)
    }
  }

  return (
    <>
      <dialog
        ref={dialogRef}
        aria-labelledby="dialog-heading"
        className="m-auto w-[560px] rounded-xl p-6 text-main shadow-2xl backdrop:bg-black/45"
        // 保存や削除の途中でEscキーで閉じると、取り消したつもりの内容が保存されてしまう
        onCancel={(event) => saving && event.preventDefault()}
        onClose={onClose}
      >
        <form noValidate onSubmit={handleSubmit}>
          <h2 id="dialog-heading" className="mb-4 text-[19px] font-bold">
            {task === null ? 'タスクの追加' : 'タスクの編集'}
          </h2>

          <div className="mb-4">
            <label htmlFor="task-title" className={LABEL}>
              タイトル <span className="text-xs text-danger">必須</span>
            </label>
            <input
              id="task-title"
              name="title"
              defaultValue={task?.title}
              autoComplete="off"
              required
              aria-invalid={errors.title !== undefined}
              aria-describedby="title-error"
              className={INPUT}
            />
            <p id="title-error" role="alert" className={ERROR}>
              {errors.title}
            </p>
          </div>

          <div className="mb-4">
            <label htmlFor="task-description" className={LABEL}>
              説明文
            </label>
            <textarea
              id="task-description"
              name="description"
              defaultValue={task?.description}
              rows={5}
              aria-invalid={errors.description !== undefined}
              aria-describedby="description-error"
              className={INPUT}
            />
            <p id="description-error" role="alert" className={ERROR}>
              {errors.description}
            </p>
          </div>

          <div className="mb-4 grid grid-cols-[1fr_1.4fr_1fr] gap-3">
            <div>
              <label htmlFor="task-priority" className={LABEL}>
                優先度
              </label>
              <select id="task-priority" name="priority" defaultValue={task?.priority ?? '中'} className={`${INPUT} h-[42px]`}>
                <option>高</option>
                <option>中</option>
                <option>低</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-due" className={LABEL}>
                期限
              </label>
              <input
                id="task-due"
                name="dueDate"
                type="date"
                max="9999-12-31"
                defaultValue={task?.dueDate ?? ''}
                aria-invalid={errors.dueDate !== undefined}
                aria-describedby="due-error"
                className={`${INPUT} h-[42px]`}
              />
              <p id="due-error" role="alert" className={ERROR}>
                {errors.dueDate}
              </p>
            </div>
            <div>
              <label htmlFor="task-list" className={LABEL}>
                状態
              </label>
              <select id="task-list" name="listId" defaultValue={initialListId} className={`${INPUT} h-[42px]`}>
                {lists.map((list) => (
                  <option key={list.id} value={list.id}>
                    {list.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {failure !== null && (
            <p role="alert" className="text-sm text-danger">
              {failure}
            </p>
          )}

          <div className="mt-5 flex justify-end gap-2.5">
            {task !== null && (
              <button
                type="button"
                disabled={saving}
                onClick={() => setConfirming(true)}
                className={`${BUTTON} mr-auto border-danger bg-white text-danger`}
              >
                削除
              </button>
            )}
            <button
              type="button"
              disabled={saving}
              onClick={() => dialogRef.current?.close()}
              className={`${BUTTON} border-line bg-white`}
            >
              キャンセル
            </button>
            <button type="submit" disabled={saving} className={`${BUTTON} border-primary bg-primary text-white`}>
              保存
            </button>
          </div>
        </form>
      </dialog>
      {task !== null && confirming && (
        <ConfirmDialog
          message={`「${task.title}」を削除しますか？ 元には戻せません。`}
          onConfirm={() => handleDelete(task)}
          onClose={() => setConfirming(false)}
        />
      )}
    </>
  )
}
