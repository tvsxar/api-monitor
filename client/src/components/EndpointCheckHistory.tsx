import { useEffect, useRef, useState } from 'react'
import { fetchCheckHistory } from '../api/endpoints'
import { formatRuleCondition, formatRulePath } from '../lib/formatRule'
import type { CheckResult } from '../types/checkResult'

type EndpointCheckHistoryProps = {
  projectId: string
  endpointId: string
  version: number
}

const checkTime = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'medium' })

const checkErrors: Record<string, string> = {
  login_failed: 'Could not sign in',
  timeout: 'Request timed out',
  network_error: 'Connection failed',
  blocked_destination: 'Destination blocked',
}

export function EndpointCheckHistory({ projectId, endpointId, version }: EndpointCheckHistoryProps) {
  const detailsRef = useRef<HTMLDetailsElement>(null)
  const [open, setOpen] = useState(false)
  const [checks, setChecks] = useState<CheckResult[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  useEffect(() => {
    if (version > 0 && detailsRef.current) detailsRef.current.open = true
  }, [version])

  useEffect(() => {
    if (!open) return

    let ignore = false
    async function loadHistory() {
      setLoading(true)
      setError('')
      try {
        const history = await fetchCheckHistory(projectId, endpointId)
        if (!ignore) setChecks(history)
      } catch (err) {
        if (!ignore) setError(err instanceof Error ? err.message : 'Could not load check history.')
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadHistory()
    return () => { ignore = true }
  }, [open, projectId, endpointId, version])

  return (
    <details
      ref={detailsRef}
      onToggle={(event) => setOpen(event.currentTarget.open)}
      className="mt-4 border-t border-zinc-800 pt-3"
    >
      <summary className="cursor-pointer rounded-sm text-sm font-medium text-zinc-200 hover:text-green-300 focus-visible:outline-2 focus-visible:outline-green-400">
        Check history
      </summary>
      <div className="mt-3">
        {loading && (
          <div role="status">
            <span className="sr-only">Loading check history…</span>
            <div aria-hidden="true" className="divide-y divide-zinc-800 rounded-lg border border-zinc-800 bg-zinc-950 motion-safe:animate-pulse">
              {[1, 2, 3].map((row) => (
                <div key={row} className="flex flex-wrap items-center justify-between gap-3 px-3 py-3">
                  <div className="flex items-center gap-3">
                    <span className="h-5 w-14 rounded bg-zinc-800" />
                    <span className="h-3 w-20 rounded bg-zinc-800" />
                  </div>
                  <span className="h-3 w-28 rounded bg-zinc-800" />
                </div>
              ))}
            </div>
          </div>
        )}
        {error && <p role="alert" className="m-0 pb-2 text-sm text-rose-300">{error}</p>}
        {!loading && !error && checks.length === 0 && (
          <p className="m-0 text-sm text-zinc-400">No checks yet.</p>
        )}
        {!loading && checks.length > 0 && (
          <ol className="m-0 max-h-80 list-none divide-y divide-zinc-800 overflow-y-auto rounded-lg border border-zinc-800 bg-zinc-950 p-0">
            {checks.map((check) => (
              <li key={check.id} className="px-3 py-2.5">
                <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                    <span className={`rounded px-2 py-0.5 text-xs font-medium ${check.passed ? 'bg-green-400/10 text-green-300' : 'bg-rose-400/10 text-rose-300'}`}>
                      {check.passed ? 'Passed' : 'Failed'}
                    </span>
                    <span className="text-sm text-zinc-200">
                      {check.actualStatus === null ? checkErrors[check.error ?? ''] ?? 'No response' : `HTTP ${check.actualStatus}`}
                      {check.actualStatus !== check.expectedStatus && ` · expected ${check.expectedStatus}`}
                    </span>
                  </div>
                  <div className="flex flex-wrap gap-x-3 text-xs text-zinc-400">
                    <span>{check.durationMs} ms</span>
                    <time dateTime={check.checkedAt}>{checkTime.format(new Date(check.checkedAt))}</time>
                  </div>
                </div>
                {check.failedRules.length > 0 && (
                  <div className="mt-2 border-l-2 border-rose-400/40 pl-3 text-sm">
                    <p className="m-0 font-medium text-rose-300">Failed rules</p>
                    {check.failedRules.some((rule) => rule.reason === 'response_json_unavailable') && (
                      <p className="m-0 mt-1 text-zinc-400">Could not check these rules because the response did not contain readable JSON.</p>
                    )}
                    <ul className="m-0 mt-1 list-none space-y-1 p-0 text-zinc-300">
                      {check.failedRules.map((rule, index) => (
                        <li key={index} className="wrap-anywhere">
                          <code className="font-mono text-zinc-100">{formatRulePath(rule.path)}</code>
                          {' · '}{formatRuleCondition(rule)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </details>
  )
}
