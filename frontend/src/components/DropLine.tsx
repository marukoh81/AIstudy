/** ドラッグ中のカードが入る位置を示す線 */
export function DropLine({ className }: { className: string }) {
  return <div data-testid="drop-line" className={`h-1 rounded-xs bg-primary ${className}`} />
}
