import type { Endpoint } from '../types/endpoint'
import { EndpointCheckHistory } from './EndpointCheckHistory'

type EndpointListProps = {
  endpoints: Endpoint[]
  projectId: string
  baseUrl: string
  historyVersions: Record<string, number>
  runningEndpointId: string | null
  runError: { endpointId: string; message: string } | null
  onRun: (endpointId: string) => void
  onEdit: (endpoint: Endpoint) => void
  onDelete: (endpoint: Endpoint) => void
  onConfigureAccess: (endpoint: Endpoint) => void
  onOpenRules: (endpoint: Endpoint) => void
}

export function EndpointList({
  endpoints, projectId, baseUrl, historyVersions, runningEndpointId, runError, onRun, onEdit, onDelete, onConfigureAccess,
  onOpenRules,
}: EndpointListProps) {
  if (endpoints.length === 0) {
    return <p className="m-0 rounded-xl border border-dashed border-zinc-700 bg-zinc-900 p-6 text-zinc-400">No endpoints yet.</p>
  }

  return (
    <ul className="m-0 list-none space-y-3 p-0">
      {endpoints.map((endpoint) => {
        const blockedReason = getRunBlockedReason(endpoint, baseUrl)

        return (
          <li key={endpoint.id} className="flex flex-col gap-4 rounded-xl border border-solid border-zinc-800 bg-zinc-900 p-4">
            <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <h3 className="m-0 text-base font-semibold wrap-anywhere">{endpoint.name}</h3>
                  {endpoint.lastCheckPassed === true ? (
                    <span className="rounded bg-green-400/10 px-2 py-0.5 text-xs font-medium text-green-300">Passed</span>
                  ) : endpoint.lastCheckPassed === false ? (
                    <span className="rounded bg-rose-400/10 px-2 py-0.5 text-xs font-medium text-rose-300">Failed</span>
                  ) : (
                    <span className="rounded bg-zinc-800 px-2 py-0.5 text-xs font-medium text-zinc-300">Not checked yet</span>
                  )}
                </div>
                <p className="m-0 mt-1 font-mono text-sm wrap-anywhere text-zinc-300">GET {endpoint.path}</p>
                <p className="m-0 mt-2 text-sm text-zinc-400">
                  Every {endpoint.intervalSeconds}s · Timeout {endpoint.timeoutMs}ms · Expected HTTP {endpoint.expectedStatus}
                </p>
                <p className="m-0 mt-2 text-sm text-zinc-400">
                  Access: {endpoint.access?.type === 'LOGIN' ? 'Sign in first' : endpoint.access ? 'API key' : 'No authentication'}
                </p>
                {blockedReason && (
                  <p className="m-0 mt-2 text-sm text-zinc-400">{blockedReason}</p>
                )}
                {runError?.endpointId === endpoint.id && (
                  <p role="alert" className="m-0 mt-2 text-sm text-rose-300">{runError.message}</p>
                )}
              </div>
              <div className="flex shrink-0 gap-2 self-end md:self-auto">
                <button
                  type="button"
                  disabled={Boolean(blockedReason) || runningEndpointId !== null}
                  onClick={() => onRun(endpoint.id)}
                  className="min-h-10 rounded-lg border-0 bg-green-400 px-3 font-sans text-sm font-semibold text-zinc-950 enabled:cursor-pointer enabled:hover:bg-green-300 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400 disabled:opacity-50"
                >
                  {runningEndpointId === endpoint.id ? 'Checking…' : 'Run now'}
                </button>
                <details
                  className="relative"
                  onBlur={(event) => {
                    if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false
                  }}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape' && event.currentTarget.open) {
                      event.currentTarget.open = false
                      event.currentTarget.querySelector('summary')?.focus()
                    }
                  }}
                >
                  <summary
                    aria-label={`Actions for ${endpoint.name}`}
                    className="grid min-h-10 w-10 cursor-pointer list-none place-items-center rounded-lg border border-solid border-zinc-700 bg-zinc-950 text-lg text-zinc-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400 [&::-webkit-details-marker]:hidden"
                  >
                    <span aria-hidden="true">⋯</span>
                  </summary>
                  <div className="absolute right-0 z-10 mt-2 grid w-44 gap-1 rounded-lg border border-solid border-zinc-700 bg-zinc-950 p-1 shadow-xl">
                    {[
                      { label: 'Edit', action: onEdit },
                      { label: 'Rules', action: onOpenRules },
                      { label: 'Configure access', action: onConfigureAccess },
                      { label: 'Delete', action: onDelete },
                    ].map(({ label, action }) => (
                      <button
                        key={label}
                        type="button"
                        aria-haspopup="dialog"
                        onClick={(event) => {
                          const details = event.currentTarget.closest('details')
                          if (details) {
                            details.open = false
                            details.querySelector('summary')?.focus()
                          }
                          action(endpoint)
                        }}
                        className={`min-h-10 cursor-pointer rounded-md border-0 bg-transparent px-3 text-left font-sans text-sm font-medium hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400 ${label === 'Delete' ? 'text-rose-300' : 'text-zinc-200'}`}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                </details>
              </div>
            </div>
            <EndpointCheckHistory projectId={projectId} endpointId={endpoint.id} version={historyVersions[endpoint.id] ?? 0} />
          </li>
        )
      })}
    </ul>
  )
}

function getRunBlockedReason(endpoint: Endpoint, baseUrl: string) {
  const { access } = endpoint
  if (!access) return

  if (!baseUrl.startsWith('https://')) return 'Checks with authentication require HTTPS.'
  if (access.type === 'API_KEY' && (!access.keyName || !access.keyLocation)) {
    return 'Configure the API key before running a check.'
  }
  if (access.type === 'LOGIN' && (!access.loginPath || !access.loginSessionType
    || (access.loginSessionType === 'TOKEN' && !access.loginTokenField))) {
    return 'Complete the sign-in settings before running a check.'
  }
}
