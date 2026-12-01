import { useState, type SubmitEventHandler } from 'react'
import type { Endpoint } from '../types/endpoint'

type EndpointFormProps = {
  baseUrl: string
  editing: Endpoint | null
  saving: boolean
  error: string
  onSubmit: SubmitEventHandler<HTMLFormElement>
  onCancel: () => void
}

const fieldClass = 'box-border block w-full rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-3 py-2.5 font-sans text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-2 focus:outline-solid focus:outline-green-400'
const labelClass = 'grid min-w-0 gap-2 text-sm font-medium text-zinc-300'
const pathPattern = /^\/(?!\/)[^\s\\#\x00-\x1f\x7f]*$/

export function EndpointForm({ baseUrl, editing, saving, error, onSubmit, onCancel }: EndpointFormProps) {
  const [path, setPath] = useState(editing?.path ?? '')
  const preview = pathPattern.test(path) ? new URL(path, baseUrl).href : null

  return (
    <form onSubmit={onSubmit} className="m-0 p-6 sm:p-8">
      <h2 id="endpointFormHeading" className="m-0 mb-5 text-xl font-semibold">{editing ? 'Edit endpoint' : 'Add endpoint'}</h2>
      <fieldset disabled={saving} className="m-0 min-w-0 space-y-4 border-0 p-0 disabled:opacity-60">
        <label className={labelClass}>
          Name
          <input className={fieldClass} name="name" defaultValue={editing?.name} placeholder="Health check" maxLength={100} required />
        </label>
        <label className={labelClass}>
          Path
          <input
            className={fieldClass}
            name="path"
            value={path}
            onChange={(event) => setPath(event.target.value)}
            placeholder="/health"
            maxLength={2048}
            required
          />
        </label>
        {preview && <p className="m-0 font-mono text-sm wrap-anywhere text-zinc-400">GET {preview}</p>}
        <div className="grid gap-3 sm:grid-cols-3">
          <label className={labelClass}>
            Interval (seconds)
            <input className={fieldClass} name="intervalSeconds" type="number" defaultValue={editing?.intervalSeconds} min={60} max={2147483647} placeholder={String(editing?.intervalSeconds ?? 600)} />
          </label>
          <label className={labelClass}>
            Timeout (ms)
            <input className={fieldClass} name="timeoutMs" type="number" defaultValue={editing?.timeoutMs} min={1} max={30000} placeholder={String(editing?.timeoutMs ?? 10000)} />
          </label>
          <label className={labelClass}>
            Expected status
            <input className={fieldClass} name="expectedStatus" type="number" defaultValue={editing?.expectedStatus} min={100} max={599} placeholder={String(editing?.expectedStatus ?? 200)} />
          </label>
        </div>
        <div className="flex flex-wrap gap-3 pt-1">
          <button type="submit" className="min-h-11 cursor-pointer rounded-lg border-0 bg-green-400 px-4 font-sans text-sm font-semibold text-zinc-950 enabled:hover:bg-green-300 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400">
            {saving ? 'Saving…' : 'Save endpoint'}
          </button>
          <button type="button" onClick={onCancel} className="min-h-11 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-4 font-sans text-sm text-zinc-200 enabled:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400">
            Cancel
          </button>
        </div>
      </fieldset>
      {error && <p role="alert" className="m-0 mt-4 rounded-lg border border-solid border-rose-400/25 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
    </form>
  )
}
