import { cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import type { NewTask, Task, TaskList } from './types'

const task = (id: number, listId: number, values: Partial<Task> = {}): Task => ({
  id,
  listId,
  title: `タスク${id}`,
  description: '',
  priority: '中',
  dueDate: null,
  ...values,
})

const LISTS: TaskList[] = [
  {
    id: 1,
    name: '未着手',
    tasks: [
      task(9, 1, { title: '期限切れのタスク', priority: '高', dueDate: '2026-12-25' }),
      task(2, 1, { title: '今日のタスク', dueDate: '2026-12-26' }),
      task(5, 1, { title: '明日のタスク', dueDate: '2026-12-27' }),
      task(1, 1, { title: '<b>太字</b>', priority: '低' }),
    ],
  },
  { id: 2, name: '進行中', tasks: [] },
  { id: 3, name: '完了', tasks: [task(3, 3, { title: '終わったタスク', dueDate: '2026-12-20' })] },
]

const respond = (body: unknown, status = 200) =>
  vi.stubGlobal('fetch', vi.fn(async () => new Response(JSON.stringify(body), { status })))

const card = async (title: string) => (await screen.findByText(title)).closest('li')!

// jsdomにはdialogを開閉する機能がないため、代わりの動きを入れる
HTMLDialogElement.prototype.showModal = function () {
  this.open = true
}
HTMLDialogElement.prototype.close = function () {
  this.open = false
  this.dispatchEvent(new Event('close'))
}

beforeEach(() => {
  // 日本時間では、世界標準時だと前日になる時刻。日付のずれも確認できる
  vi.useFakeTimers({ toFake: ['Date'], now: new Date(2026, 11, 26, 0, 30) })
  respond(LISTS)
})

afterEach(() => {
  cleanup()
  vi.useRealTimers()
  vi.unstubAllGlobals()
})

test('リスト、件数、カードをAPIが返した順に表示する', async () => {
  render(<App />)
  expect(screen.getByText('読み込み中…')).toBeTruthy()

  const columns = await screen.findAllByRole('region')
  expect(columns.map((column) => within(column).getByRole('heading').textContent)).toEqual([
    '未着手',
    '進行中',
    '完了',
  ])
  expect(columns.map((column) => within(column).getByText(/^\d+件$/).textContent)).toEqual(['4件', '0件', '1件'])
  expect(
    within(columns[0]).getAllByRole('listitem').map((item) => item.querySelector('p')!.textContent),
  ).toEqual(['期限切れのタスク', '今日のタスク', '明日のタスク', '<b>太字</b>'])
  expect(within(columns[1]).getByText('タスクはありません')).toBeTruthy()
})

test('期限切れと当日を、色と文字で区別する', async () => {
  render(<App />)

  const overdue = await card('期限切れのタスク')
  expect(overdue.textContent).toContain('優先度：高')
  expect(overdue.textContent).toContain('期限切れ 12/25')
  expect(overdue.className).toContain('bg-overdue')

  const today = await card('今日のタスク')
  expect(today.textContent).toContain('今日 12/26')
  expect(today.className).toContain('bg-today')

  const tomorrow = await card('明日のタスク')
  expect(tomorrow.textContent).toMatch(/中12\/27$/)
  expect(tomorrow.className).toContain('bg-white')
})

test('完了したタスクは、期限を過ぎていても強調しない', async () => {
  render(<App />)
  const done = await card('終わったタスク')
  expect(done.textContent).toMatch(/中12\/20$/)
  expect(done.className).toContain('bg-white')
})

test('HTMLを含むタイトルは、文字のまま表示する', async () => {
  render(<App />)
  expect((await card('<b>太字</b>')).querySelector('b')).toBeNull()
})

test.each([
  ['HTTPエラー', () => respond({}, 500)],
  ['通信の失敗', () => vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('failed')))],
])('%sのときは、読み込めないことを伝える', async (_, setUp) => {
  setUp()
  render(<App />)
  expect((await screen.findByRole('alert')).textContent).toBe(
    'タスクを読み込めませんでした。サーバーが起動しているか確認し、画面を開き直してください。',
  )
  expect(screen.queryByText('読み込み中…')).toBeNull()
})

/** 一覧はLISTSを返し、登録はcreateの結果を返す。登録で送った内容は、戻り値の配列に入る */
function stubCreate(create: (sent: NewTask) => Response) {
  const sent: NewTask[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') return new Response(JSON.stringify(LISTS))
      expect(url).toBe('/api/tasks')
      const body = JSON.parse(String(init.body)) as NewTask
      sent.push(body)
      return create(body)
    }),
  )
  return sent
}

const created = (sent: NewTask) => new Response(JSON.stringify({ ...sent, id: 100 }), { status: 201 })

async function openDialog(listName: string) {
  const column = await screen.findByRole('region', { name: listName })
  fireEvent.click(within(column).getByRole('button', { name: '＋ タスクを追加' }))
  return screen.getByRole('dialog', { name: 'タスクの追加' })
}

const input = (label: RegExp | string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } })
const save = () => fireEvent.click(screen.getByRole('button', { name: '保存' }))

test('タスクを登録すると、選んだリストの末尾に表示する', async () => {
  const sent = stubCreate(created)
  render(<App />)
  await openDialog('未着手')

  input(/タイトル/, ' 新しいタスク　')
  input('説明文', '1行目\n2行目')
  input('優先度', '高')
  input('期限', '2026-12-31')
  save()

  await screen.findByText('新しいタスク')
  expect(sent).toEqual([
    { listId: 1, title: '新しいタスク', description: '1行目\n2行目', priority: '高', dueDate: '2026-12-31' },
  ])
  const column = screen.getByRole('region', { name: '未着手' })
  expect(within(column).getAllByRole('listitem').at(-1)!.textContent).toContain('新しいタスク')
  expect(within(column).getByText('5件')).toBeTruthy()
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('初期値は、優先度が中、期限なし、状態が押したリストになる', async () => {
  const sent = stubCreate(created)
  render(<App />)
  await openDialog('進行中')
  input(/タイトル/, 'タイトルだけ')
  save()

  await screen.findByText('タイトルだけ')
  expect(sent).toEqual([{ listId: 2, title: 'タイトルだけ', description: '', priority: '中', dueDate: null }])
})

test.each([
  [/タイトル/, ' 　', 'タイトルを入力してください'],
  [/タイトル/, 'あ'.repeat(101), 'タイトルは100文字以内で入力してください'],
  ['説明文', 'あ'.repeat(2001), '説明文は2,000文字以内で入力してください'],
])('入力に誤りがあれば、送らずにメッセージを出す（%s）', async (label, value, message) => {
  const sent = stubCreate(created)
  render(<App />)
  await openDialog('未着手')
  input(/タイトル/, 'タイトル')
  input(label, value)
  save()

  expect(screen.getByText(message)).toBeTruthy()
  expect(document.activeElement).toBe(screen.getByLabelText(label))
  expect(sent).toEqual([])
})

test('保存に失敗したら、入力を残してメッセージを出し、もう一度保存できる', async () => {
  let status = 500
  stubCreate((sent) => (status === 500 ? new Response('', { status }) : created(sent)))
  render(<App />)
  await openDialog('未着手')
  input(/タイトル/, '残るタスク')
  save()

  await screen.findByText('保存できませんでした。サーバーが起動しているか確認してください。')
  expect(screen.getByLabelText<HTMLInputElement>(/タイトル/).value).toBe('残るタスク')

  status = 201
  save()
  await screen.findByText('残るタスク')
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('キャンセルすると、登録せずに入力を破棄する', async () => {
  const sent = stubCreate(created)
  render(<App />)
  await openDialog('未着手')
  input(/タイトル/, 'やめたタスク')
  fireEvent.click(screen.getByRole('button', { name: 'キャンセル' }))
  expect(screen.queryByRole('dialog')).toBeNull()

  await openDialog('未着手')
  expect(screen.getByLabelText<HTMLInputElement>(/タイトル/).value).toBe('')
  expect(sent).toEqual([])
})
