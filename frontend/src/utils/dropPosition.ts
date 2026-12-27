import type { CollisionDetection } from '@dnd-kit/core'
import type { TaskPosition } from '../types'

/**
 * マウスの位置から、カードを入れる場所を決める。
 * マウスより下にある最初のカード（なければリスト）を返し、リストの外なら何も返さない。
 * スクロール中もずれないよう、位置は毎回調べ直す。
 */
export const findDropTarget: CollisionDetection = ({ active, droppableContainers, pointerCoordinates }) => {
  if (pointerCoordinates === null) return []
  const { x, y } = pointerCoordinates
  const targets = droppableContainers.flatMap((container) => {
    const rect = container.node.current?.getBoundingClientRect()
    return rect ? [{ id: container.id, rect, position: container.data.current as TaskPosition }] : []
  })

  const list = targets.find(
    ({ rect, position }) =>
      position.beforeId === null && x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom,
  )
  if (!list) return []

  const [next] = targets
    .filter(
      ({ id, rect, position }) =>
        position.beforeId !== null &&
        position.listId === list.position.listId &&
        id !== active.id &&
        y < rect.top + rect.height / 2,
    )
    .sort((a, b) => a.rect.top - b.rect.top)
  return [{ id: (next ?? list).id }]
}
