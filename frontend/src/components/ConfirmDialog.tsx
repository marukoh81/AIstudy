import { useEffect, useRef } from 'react'
import { BUTTON } from './buttonStyle'

type Props = {
  message: string
  onConfirm: () => void
  onClose: () => void
}

/** 確認メッセージ。表示している間だけ部品を置き、閉じたら外す */
export function ConfirmDialog({ message, onConfirm, onClose }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    dialogRef.current?.showModal()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-labelledby="confirm-message"
      className="m-auto w-[420px] rounded-xl p-6 text-main shadow-2xl backdrop:bg-black/45"
      onClose={onClose}
    >
      <p id="confirm-message" className="wrap-anywhere">
        {message}
      </p>
      <div className="mt-5 flex justify-end gap-2.5">
        {/* 最初のボタンにフォーカスが入る。Enterキーで誤って進まないよう、キャンセルを先に置く */}
        <button type="button" onClick={() => dialogRef.current?.close()} className={`${BUTTON} border-line bg-white`}>
          キャンセル
        </button>
        <button
          type="button"
          onClick={() => {
            dialogRef.current?.close()
            onConfirm()
          }}
          className={`${BUTTON} border-danger bg-danger text-white`}
        >
          OK
        </button>
      </div>
    </dialog>
  )
}
