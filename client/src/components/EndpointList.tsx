import type { Endpoint } from '../types/endpoint'

export function EndpointList({ endpoints }: { endpoints: Endpoint[] }) {
  if (endpoints.length === 0) {
    return <p className="m-0 rounded-xl border border-dashed border-zinc-700 bg-zinc-900 p-6 text-zinc-400">No endpoints yet.</p>
  }

  return (
    <ul className="m-0 list-none space-y-3 p-0">
      {endpoints.map((endpoint) => (
        <li key={endpoint.id} className="rounded-xl border border-solid border-zinc-800 bg-zinc-900 p-4">
          <h3 className="m-0 text-base font-semibold wrap-anywhere">{endpoint.name}</h3>
          <p className="m-0 mt-1 font-mono text-sm wrap-anywhere text-zinc-300">GET {endpoint.path}</p>
          <p className="m-0 mt-2 text-sm text-zinc-400">
            Every {endpoint.intervalSeconds}s · Timeout {endpoint.timeoutMs}ms · Expected HTTP {endpoint.expectedStatus}
          </p>
        </li>
      ))}
    </ul>
  )
}
