import type { TaskInput } from '../types'

export type TaskErrors = { title?: string; description?: string }

// サーバーと同じく、絵文字も1文字と数える
// oxlint-disable-next-line typescript/no-misused-spread -- 絵文字などを1文字に分けるために、あえて使う
const countCharacters = (text: string) => [...text].length

/** 入力を確かめ、誤りのある項目のメッセージを返す。誤りがなければ空になる */
export function validateTask({ title, description }: TaskInput): TaskErrors {
  const errors: TaskErrors = {}
  if (title === '') errors.title = 'タイトルを入力してください'
  else if (countCharacters(title) > 100) errors.title = 'タイトルは100文字以内で入力してください'
  if (countCharacters(description) > 2000) errors.description = '説明文は2,000文字以内で入力してください'
  return errors
}
