import type { Endpoint } from '../types/endpoint'

type EndpointListProps = {
  endpoints: Endpoint[]
  onEdit: (endpoint: Endpoint) => void
  onDelete: (endpoint: Endpoint) => void
  onConfigureAccess: (endpoint: Endpoint) => void
}

export function EndpointList({ endpoints, onEdit, onDelete, onConfigureAccess }: EndpointListProps) {
  if (endpoints.length === 0) {
    return <p className="m-0 rounded-xl border border-dashed border-zinc-700 bg-zinc-900 p-6 text-zinc-400">No endpoints yet.</p>
  }

  return (
    <ul className="m-0 list-none space-y-3 p-0">
      {endpoints.map((endpoint) => (
        <li key={endpoint.id} className="flex flex-col gap-4 rounded-xl border border-solid border-zinc-800 bg-zinc-900 p-4 md:flex-row md:items-start md:justify-between">
          <div className="min-w-0">
            <h3 className="m-0 text-base font-semibold wrap-anywhere">{endpoint.name}</h3>
            <p className="m-0 mt-1 font-mono text-sm wrap-anywhere text-zinc-300">GET {endpoint.path}</p>
            <p className="m-0 mt-2 text-sm text-zinc-400">
              Every {endpoint.intervalSeconds}s · Timeout {endpoint.timeoutMs}ms · Expected HTTP {endpoint.expectedStatus}
            </p>
            <p className="m-0 mt-2 text-sm text-zinc-400">
              Access: {endpoint.access?.type === 'LOGIN' ? 'Sign in first' : endpoint.access ? 'API key' : 'No authentication'}
            </p>
          </div>
          <div className="flex shrink-0 flex-wrap gap-2">
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Configure access for ${endpoint.name}`}
              onClick={() => onConfigureAccess(endpoint)}
              className="min-h-10 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-3 font-sans text-sm font-medium text-zinc-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400"
            >
              Configure access
            </button>
            <button
              type="button"
              aria-haspopup="dialog"
              aria-label={`Edit ${endpoint.name}`}
              onClick={() => onEdit(endpoint)}
              className="min-h-10 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-3 font-sans text-sm font-medium text-green-300 enabled:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400 disabled:opacity-60"
            >
              Edit
            </button>
            <button
              type="button"
              aria-label={`Delete ${endpoint.name}`}
              aria-haspopup="dialog"
              onClick={() => onDelete(endpoint)}
              className="min-h-10 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-3 font-sans text-sm font-medium text-rose-300 enabled:hover:bg-rose-500/10 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-rose-400 disabled:opacity-60"
            >
              Delete
            </button>
          </div>
        </li>
      ))}
    </ul>
  )
}
