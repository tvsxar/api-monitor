import { useEffect, useRef } from 'react'
import type { Endpoint } from '../types/endpoint'

type DeleteEndpointDialogProps = {
  endpoint: Endpoint | null
  deleting: boolean
  error: string
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteEndpointDialog({ endpoint, deleting, error, onCancel, onConfirm }: DeleteEndpointDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (endpoint) dialogRef.current?.showModal()
    else dialogRef.current?.close()
  }, [endpoint])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="deleteEndpointTitle"
      aria-describedby="deleteEndpointDescription"
      className="box-border max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-solid border-zinc-700 bg-zinc-900 p-6 text-zinc-100 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm"
      onCancel={(event) => {
        event.preventDefault()
        if (!deleting) onCancel()
      }}
    >
      <h2 id="deleteEndpointTitle" className="m-0 text-xl font-semibold">Delete endpoint?</h2>
      <p id="deleteEndpointDescription" className="mt-3 mb-5 wrap-anywhere text-sm text-zinc-300">
        <strong>{endpoint?.name}</strong> and its access settings will be permanently deleted.
      </p>
      {error && <p role="alert" className="m-0 mb-4 text-sm text-rose-200">{error}</p>}
      <div className="flex flex-wrap justify-end gap-3">
        <button type="button" disabled={deleting} onClick={onCancel} className="min-h-11 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-4 font-sans text-sm text-zinc-200 enabled:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400 disabled:opacity-60">
          Cancel
        </button>
        <button type="button" disabled={deleting} onClick={onConfirm} className="min-h-11 cursor-pointer rounded-lg border-0 bg-rose-400 px-4 font-sans text-sm font-semibold text-zinc-950 enabled:hover:bg-rose-300 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-rose-400 disabled:opacity-60">
          {deleting ? 'Deleting…' : 'Delete endpoint'}
        </button>
      </div>
    </dialog>
  )
}
