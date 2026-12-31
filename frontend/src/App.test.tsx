import { act, cleanup, fireEvent, render, screen, within } from '@testing-library/react'
import { afterAll, afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App'
import type { Task, TaskInput, TaskList } from './types'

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

test('見出しの横に、今日の日付と曜日を表示する', () => {
  render(<App />)
  expect(within(screen.getByRole('banner')).getByText('2026年12月26日(土)')).toBeTruthy()
})

test('期限切れと当日を、色と文字で区別する', async () => {
  render(<App />)

  const overdue = await card('期限切れのタスク')
  expect(overdue.textContent).toContain('優先度：高')
  expect(overdue.textContent).toContain('期限切れ 12/25(金)')
  expect(overdue.className).toContain('bg-overdue')

  const today = await card('今日のタスク')
  expect(today.textContent).toContain('今日 12/26(土)')
  expect(today.className).toContain('bg-today')

  const tomorrow = await card('明日のタスク')
  expect(tomorrow.textContent).toMatch(/中12\/27\(日\)$/)
  expect(tomorrow.className).toContain('bg-white')
})

test('完了したタスクは、期限を過ぎていても強調しない', async () => {
  render(<App />)
  const done = await card('終わったタスク')
  expect(done.textContent).toMatch(/中12\/20\(日\)$/)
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
function stubCreate(create: (sent: TaskInput) => Response) {
  const sent: TaskInput[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') return new Response(JSON.stringify(LISTS))
      expect(url).toBe('/api/tasks')
      const body = JSON.parse(String(init.body)) as TaskInput
      sent.push(body)
      return create(body)
    }),
  )
  return sent
}

const created = (sent: TaskInput) => new Response(JSON.stringify({ ...sent, id: 100 }), { status: 201 })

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

test('期限の入力が途中なら、期限なしにせずメッセージを出し、直すと保存できる', async () => {
  const sent = stubUpdate()
  render(<App />)
  await openCard('今日のタスク')
  // jsdomは途中までの日付を入力できないため、Chromeと同じ状態（値は空で、badInputがtrue）にする
  const due = screen.getByLabelText<HTMLInputElement>('期限')
  input('期限', '')
  const validity = vi.spyOn(due, 'validity', 'get').mockReturnValue({ valid: false, badInput: true } as ValidityState)
  save()

  expect(screen.getByText('期限は正しい日付を入力してください')).toBeTruthy()
  expect(document.activeElement).toBe(due)
  expect(sent).toEqual([])

  validity.mockRestore()
  input('期限', '2026-12-31')
  save()
  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(sent.map(({ body }) => body.dueDate)).toEqual(['2026-12-31'])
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

/** 一覧はLISTSを返し、更新はstatusで応える。更新で送った先と内容は、戻り値の配列に入る */
function stubUpdate(status = 200) {
  const sent: { url: string; body: TaskInput }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'PUT') return new Response(JSON.stringify(LISTS))
      const body = JSON.parse(String(init.body)) as TaskInput
      sent.push({ url, body })
      return new Response(JSON.stringify({ ...body, id: Number(url.split('/').at(-1)) }), { status })
    }),
  )
  return sent
}

const titlesIn = (listName: string) =>
  within(screen.getByRole('region', { name: listName }))
    .queryAllByRole('listitem')
    .map((item) => item.querySelector('p')!.textContent)

async function openCard(title: string) {
  fireEvent.click(await screen.findByRole('button', { name: title }))
  return screen.getByRole('dialog', { name: 'タスクの編集' })
}

const valueOf = (label: RegExp | string) => screen.getByLabelText<HTMLInputElement>(label).value

test('カードを押すと登録した内容が入った編集画面が開き、保存すると同じ位置に反映する', async () => {
  const sent = stubUpdate()
  render(<App />)
  await openCard('今日のタスク')
  expect([/タイトル/, '説明文', '優先度', '期限', '状態'].map(valueOf)).toEqual([
    '今日のタスク',
    '',
    '中',
    '2026-12-26',
    '1',
  ])

  input(/タイトル/, '変更後')
  input('説明文', '説明')
  input('優先度', '低')
  input('期限', '')
  save()

  await screen.findByText('変更後')
  expect(sent).toEqual([
    {
      url: '/api/tasks/2',
      body: { listId: 1, title: '変更後', description: '説明', priority: '低', dueDate: null },
    },
  ])
  expect(titlesIn('未着手')).toEqual(['期限切れのタスク', '変更後', '明日のタスク', '<b>太字</b>'])
  expect(screen.queryByRole('dialog')).toBeNull()
})

test('状態を変えて保存すると、移動先の末尾に入り、フォーカスもそのカードに移る', async () => {
  stubUpdate()
  render(<App />)
  await openCard('期限切れのタスク')
  input('状態', '3')
  save()

  await vi.waitFor(() => expect(titlesIn('完了')).toEqual(['終わったタスク', '期限切れのタスク']))
  expect(titlesIn('未着手')).toEqual(['今日のタスク', '明日のタスク', '<b>太字</b>'])
  expect((await card('期限切れのタスク')).className).toContain('bg-white')
  expect(document.activeElement).toBe(screen.getByRole('button', { name: '期限切れのタスク' }))
})

test('更新に失敗したら、一覧を変えず、入力を残してメッセージを出す', async () => {
  stubUpdate(500)
  render(<App />)
  await openCard('今日のタスク')
  input(/タイトル/, '変更後')
  input('状態', '2')
  save()

  await screen.findByText('保存できませんでした。サーバーが起動しているか確認してください。')
  expect(valueOf(/タイトル/)).toBe('変更後')
  expect(valueOf('状態')).toBe('2')
  expect(titlesIn('未着手')).toContain('今日のタスク')
  expect(titlesIn('進行中')).toEqual([])
})

/** 移動だけに応える。移動で送った先と内容は、戻り値の配列に入る */
function stubMove(status = 200) {
  const sent: { url: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'PUT') return new Response(JSON.stringify(LISTS))
      sent.push({ url, body: JSON.parse(String(init.body)) })
      return new Response('{}', { status })
    }),
  )
  return sent
}

/** jsdomは配置を計算しないため、リストを幅100で横に並べ、カードを高さ40で縦に並べたことにする */
function stubLayout() {
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const section = this.closest('section')
    if (!section) return new DOMRect()
    const x = [...document.querySelectorAll('section')].indexOf(section) * 100
    if (this === section) return new DOMRect(x, 0, 90, 400)
    const index = [...section.querySelectorAll('li')].indexOf(this as HTMLLIElement)
    return index === -1 ? new DOMRect() : new DOMRect(x, 50 + index * 50, 90, 40)
  })
}

async function drag(title: string, x: number, y: number, drop = true) {
  const pointer = { isPrimary: true, button: 0, pointerId: 1 }
  const item = await card(title)
  const start = item.getBoundingClientRect()
  const move = (clientX: number, clientY: number) =>
    act(async () => {
      fireEvent.pointerMove(document, { ...pointer, clientX, clientY })
    })
  await act(async () => {
    fireEvent.pointerDown(item, { ...pointer, clientX: start.x + 10, clientY: start.y + 10 })
  })
  await move(start.x + 20, start.y + 20)
  await move(x, y)
  if (drop) {
    await act(async () => {
      fireEvent.pointerUp(document, { ...pointer, clientX: x, clientY: y })
    })
  }
}

const INITIAL = ['期限切れのタスク', '今日のタスク', '明日のタスク', '<b>太字</b>']

describe('ドラッグ&ドロップ', () => {
  beforeEach(stubLayout)
  afterEach(() => {
    vi.restoreAllMocks()
  })
  // dnd-kitはドラッグの直後50ミリ秒間クリックを止めるため、次のテストのクリックに影響しないよう待つ
  afterAll(() => new Promise((resolve) => setTimeout(resolve, 100)))

  test.each([
    ['別のリストの途中', '今日のタスク', 210, 55, 3, 3, '完了', ['今日のタスク', '終わったタスク']],
    ['別のリストの末尾', '今日のタスク', 210, 300, 3, null, '完了', ['終わったタスク', '今日のタスク']],
    ['空のリスト', '今日のタスク', 110, 200, 2, null, '進行中', ['今日のタスク']],
    ['同じリストの上', '明日のタスク', 10, 55, 1, 9, '未着手', [INITIAL[2], INITIAL[0], INITIAL[1], INITIAL[3]]],
    ['同じリストの末尾', '期限切れのタスク', 10, 300, 1, null, '未着手', [...INITIAL.slice(1), INITIAL[0]]],
  ])('%sへ移して保存する', async (_, title, x, y, listId, beforeId, listName, titles) => {
    const sent = stubMove()
    render(<App />)
    const id = LISTS[0].tasks.find((item) => item.title === title)!.id
    await drag(title, x, y)

    expect(sent).toEqual([{ url: `/api/tasks/${id}/position`, body: { listId, beforeId } }])
    expect(titlesIn(listName)).toEqual(titles)
    expect(screen.queryByRole('alert')).toBeNull()
  })

  test('ドラッグ中は、入る位置に線を出す', async () => {
    stubMove()
    render(<App />)
    await drag('今日のタスク', 210, 55, false)
    expect(within(await card('終わったタスク')).getByTestId('drop-line')).toBeTruthy()
    expect(screen.getAllByTestId('drop-line')).toHaveLength(1)

    // ドラッグを取り消すと、線が消えて元のままになる
    await act(async () => {
      fireEvent.keyDown(document, { code: 'Escape' })
    })
    expect(screen.queryByTestId('drop-line')).toBeNull()
    expect(titlesIn('未着手')).toEqual(INITIAL)
  })

  test.each([
    ['リストの外', 900, 300],
    ['元と同じ位置', 10, 120],
  ])('%sでドロップしたら、何も変えない', async (_, x, y) => {
    const sent = stubMove()
    render(<App />)
    await drag('今日のタスク', x, y)
    expect(titlesIn('未着手')).toEqual(INITIAL)
    expect(sent).toEqual([])
  })

  test('保存に失敗したら、元の位置に戻してメッセージを出す', async () => {
    stubMove(500)
    render(<App />)
    await drag('今日のタスク', 210, 55)
    expect((await screen.findByRole('alert')).textContent).toBe(
      '保存できませんでした。サーバーが起動しているか確認してください。',
    )
    expect(titlesIn('未着手')).toEqual(INITIAL)
    expect(titlesIn('完了')).toEqual(['終わったタスク'])
  })
})

/** 一覧はすぐに返し、変更はfinishを呼ぶまで応えない */
function stubPending() {
  let finish: (response: Response) => void = () => {}
  vi.stubGlobal(
    'fetch',
    vi.fn(async (_: string, init?: RequestInit) => {
      if (init?.method === undefined) return new Response(JSON.stringify(LISTS))
      return new Promise<Response>((resolve) => {
        finish = resolve
      })
    }),
  )
  return (response: Response) => act(async () => finish(response))
}

function expectDialogsBlocked() {
  fireEvent.click(screen.getByRole('button', { name: '明日のタスク' }))
  expect(screen.queryByRole('dialog')).toBeNull()
  fireEvent.click(screen.getAllByRole('button', { name: '＋ タスクを追加' })[0])
  expect(screen.queryByRole('dialog')).toBeNull()
}

// 保存の結果が後から届いて、編集、追加、削除した内容を古い内容で上書きするのを防ぐ
test('並べ替えを保存している間は、編集画面を開かない', async () => {
  const finish = stubPending()
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: '未着手を期限順に並べ替え' }))
  expectDialogsBlocked()

  await finish(new Response(JSON.stringify(LISTS[0])))
  expect(await openCard('明日のタスク')).toBeTruthy()
})

test('移動を保存している間は、編集画面を開かず、失敗したら元に戻してから開ける', async () => {
  stubLayout()
  const finish = stubPending()
  render(<App />)
  await drag('今日のタスク', 210, 55)
  // dnd-kitがドラッグの直後にクリックを止める時間が過ぎるまで待つ
  await act(() => new Promise((resolve) => setTimeout(resolve, 100)))
  expectDialogsBlocked()

  await finish(new Response('', { status: 500 }))
  expect(titlesIn('未着手')).toEqual(INITIAL)
  await openCard('今日のタスク')
  vi.restoreAllMocks()
})

/** 並べ替えには、そのリストを逆順にして応える。送った先と内容は、戻り値の配列に入る */
function stubSort(status = 200) {
  const sent: { url: string; body: unknown }[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'POST') return new Response(JSON.stringify(LISTS))
      sent.push({ url, body: JSON.parse(String(init.body)) })
      return new Response(JSON.stringify({ ...LISTS[0], tasks: LISTS[0].tasks.toReversed() }), { status })
    }),
  )
  return sent
}

test.each([
  ['優先度順', 'PRIORITY'],
  ['期限順', 'DUE_DATE'],
])('「%s」を押すと、そのリストだけをAPIが返した順に並べ替える', async (label, key) => {
  const sent = stubSort()
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: `未着手を${label}に並べ替え` }))

  await vi.waitFor(() => expect(titlesIn('未着手')).toEqual(INITIAL.toReversed()))
  expect(sent).toEqual([{ url: '/api/lists/1/sort', body: { key } }])
  expect(titlesIn('完了')).toEqual(['終わったタスク'])
})

test('並べ替えの保存に失敗したら、並び順を変えずにメッセージを出す', async () => {
  stubSort(500)
  render(<App />)
  fireEvent.click(await screen.findByRole('button', { name: '未着手を期限順に並べ替え' }))
  expect((await screen.findByRole('alert')).textContent).toBe(
    '保存できませんでした。サーバーが起動しているか確認してください。',
  )
  expect(titlesIn('未着手')).toEqual(INITIAL)
})

/** 一覧はLISTSを返し、削除はstatusで応える。削除で送った先は、戻り値の配列に入る */
function stubDelete(status = 204) {
  const sent: string[] = []
  vi.stubGlobal(
    'fetch',
    vi.fn(async (url: string, init?: RequestInit) => {
      if (init?.method !== 'DELETE') return new Response(JSON.stringify(LISTS))
      sent.push(url)
      return new Response(null, { status })
    }),
  )
  return sent
}

async function openConfirm(title: string) {
  await openCard(title)
  fireEvent.click(screen.getByRole('button', { name: '削除' }))
  return screen.getByRole('alertdialog', { name: `「${title}」を削除しますか？ 元には戻せません。` })
}

// 404は、ほかのタブですでに削除されていた場合
test.each([204, 404])('確認で「OK」を押すと、タスクを削除して一覧から消す（HTTP %d）', async (status) => {
  const sent = stubDelete(status)
  render(<App />)
  const confirm = await openConfirm('今日のタスク')
  expect(sent).toEqual([])
  fireEvent.click(within(confirm).getByRole('button', { name: 'OK' }))

  await vi.waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  expect(sent).toEqual(['/api/tasks/2'])
  expect(titlesIn('未着手')).toEqual(['期限切れのタスク', '明日のタスク', '<b>太字</b>'])
  const column = screen.getByRole('region', { name: '未着手' })
  expect(document.activeElement).toBe(within(column).getByRole('button', { name: '＋ タスクを追加' }))
})

test('確認で「キャンセル」を押すと、削除せずに入力中の編集画面へ戻る', async () => {
  const sent = stubDelete()
  render(<App />)
  await openCard('今日のタスク')
  input(/タイトル/, '入力中')
  fireEvent.click(screen.getByRole('button', { name: '削除' }))
  fireEvent.click(within(screen.getByRole('alertdialog')).getByRole('button', { name: 'キャンセル' }))

  expect(screen.queryByRole('alertdialog')).toBeNull()
  expect(valueOf(/タイトル/)).toBe('入力中')
  expect(sent).toEqual([])
  expect(titlesIn('未着手')).toEqual(INITIAL)
})

test('削除に失敗したら、タスクと編集画面を残してメッセージを出す', async () => {
  stubDelete(500)
  render(<App />)
  const confirm = await openConfirm('今日のタスク')
  fireEvent.click(within(confirm).getByRole('button', { name: 'OK' }))

  await screen.findByText('削除できませんでした。サーバーが起動しているか確認してください。')
  expect(screen.getByRole('dialog', { name: 'タスクの編集' })).toBeTruthy()
  expect(titlesIn('未着手')).toEqual(INITIAL)
})

test('追加画面には、削除ボタンを出さない', async () => {
  render(<App />)
  await openDialog('未着手')
  expect(screen.queryByRole('button', { name: '削除' })).toBeNull()
})
