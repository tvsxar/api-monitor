import { useEffect, useRef, useState } from 'react'
import { fetchEndpointRules } from '../api/endpointRules'
import type { Endpoint } from '../types/endpoint'
import type { EndpointRule } from '../types/rule'

type EndpointRulesDialogProps = {
  projectId: string
  endpoint: Endpoint
  onClose: () => void
}

const ruleLabels = {
  type: 'Type is',
  equals: 'Equals',
  length_gt: 'Length is greater than',
}

export function EndpointRulesDialog({ projectId, endpoint, onClose }: EndpointRulesDialogProps) {
  const { id: endpointId, name } = endpoint
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [rules, setRules] = useState<EndpointRule[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    async function loadRules() {
      try {
        const savedRules = await fetchEndpointRules(projectId, endpointId, controller.signal)
        if (!controller.signal.aborted) setRules(savedRules)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Could not load rules.')
        }
      }
    }

    loadRules()
    return () => controller.abort()
  }, [projectId, endpointId])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="endpointRulesTitle"
      className="box-border max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-solid border-zinc-700 bg-zinc-900 p-6 text-zinc-100 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm sm:p-8"
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
    >
      <h2 id="endpointRulesTitle" className="m-0 text-xl font-semibold">Rules</h2>
      <p className="m-0 mt-2 text-sm wrap-anywhere text-zinc-400">{name}</p>
      <div className="mt-6">
        {error && <p role="alert" className="m-0 text-sm text-rose-300">{error}</p>}
        {!error && rules === null && (
          <div role="status" className="space-y-3 rounded-xl border border-zinc-800 bg-zinc-950 p-4 motion-safe:animate-pulse">
            <span className="sr-only">Loading rules…</span>
            <div aria-hidden="true" className="h-4 w-2/3 rounded bg-zinc-800" />
            <div aria-hidden="true" className="h-4 w-1/2 rounded bg-zinc-800" />
          </div>
        )}
        {rules?.length === 0 && <p className="m-0 text-sm text-zinc-400">No rules yet.</p>}
        {rules && rules.length > 0 && (
          <ul className="m-0 list-none divide-y divide-solid divide-zinc-800 rounded-xl border border-solid border-zinc-800 bg-zinc-950 p-0">
            {rules.map((rule) => (
              <li key={rule.id} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 py-3 text-sm">
                <code className="font-mono wrap-anywhere text-green-300">{formatPath(rule.path)}</code>
                <span className="wrap-anywhere text-zinc-300">{ruleLabels[rule.operator]} {String(rule.expectedValue)}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="min-h-11 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-4 font-sans text-sm text-zinc-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400"
        >
          Close
        </button>
      </div>
    </dialog>
  )
}

function formatPath(path: EndpointRule['path']) {
  let label = ''
  for (const part of path) {
    if (part === null) label += '[*]'
    else if (/^[a-zA-Z_$][\w$]*$/.test(part)) label += label ? `.${part}` : part
    else label += `[${JSON.stringify(part)}]`
  }
  return label || 'Response body'
}
