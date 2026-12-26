import { cleanup, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import App from './App'
import type { Task, TaskList } from './types'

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
