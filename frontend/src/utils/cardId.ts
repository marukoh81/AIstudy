/** カードを開くボタンのid。保存した後に、フォーカスを戻すために使う */
export const getCardId = (taskId: number) => `task-${taskId}`

/** リストの「＋ タスクを追加」ボタンのid。削除した後に、フォーカスを移すために使う */
export const getAddButtonId = (listId: number) => `add-${listId}`
