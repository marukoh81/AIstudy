import { useEffect, useState } from 'react'

// 環境の確認用の仮の画面。ボード画面は、イシュー#12で作る
export default function App() {
  const [text, setText] = useState('読み込み中…')

  useEffect(() => {
    fetch('/api/lists')
      .then((response) => {
        if (!response.ok) throw new Error(`HTTP ${response.status}`)
        return response.json()
      })
      .then((lists: { name: string }[]) => setText(lists.map((list) => list.name).join('・')))
      .catch(() => setText('APIに接続できませんでした'))
  }, [])

  return (
    <main className="p-8">
      <h1 className="text-2xl font-bold">タスク管理</h1>
      <p className="mt-4">{text}</p>
    </main>
  )
}
