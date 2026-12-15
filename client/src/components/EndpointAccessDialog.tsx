import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { saveEndpointAccess } from '../api/endpoints'
import type { Endpoint } from '../types/endpoint'
import type { EndpointAccess, EndpointAccessInput, KeyLocation, LoginSessionType } from '../types/endpointAccess'

type EndpointAccessDialogProps = {
  projectId: string
  endpoint: Endpoint
  onSave: (endpointId: string, access: EndpointAccess | null) => void
  onClose: () => void
}

const fieldClass = 'box-border block w-full rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-3 py-2.5 font-sans text-base text-zinc-100 placeholder:text-zinc-500 focus:outline-2 focus:outline-solid focus:outline-green-400'
const labelClass = 'grid min-w-0 gap-2 text-sm font-medium text-zinc-300'
const selectClass = `${fieldClass} appearance-none pr-10`
const selectWrapperClass = "relative block after:pointer-events-none after:absolute after:top-1/2 after:right-4 after:size-2 after:-translate-y-3/4 after:rotate-45 after:border-0 after:border-r-2 after:border-b-2 after:border-solid after:border-zinc-400 after:content-['']"
const betterAuthPath = '/api/auth/sign-in/email'

export function EndpointAccessDialog({ projectId, endpoint, onSave, onClose }: EndpointAccessDialogProps) {
  const [mode, setMode] = useState(endpoint.access?.type ?? 'NONE')
  const [keyLocation, setKeyLocation] = useState<KeyLocation>(endpoint.access?.keyLocation ?? 'HEADER')
  const [loginPath, setLoginPath] = useState(endpoint.access?.loginPath ?? '')
  const [loginSessionType, setLoginSessionType] = useState<LoginSessionType | ''>(endpoint.access?.loginSessionType ?? '')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')
  const dialogRef = useRef<HTMLDialogElement>(null)
  const isHeader = keyLocation === 'HEADER'
  const keyNames = isHeader ? ['X-API-Key', 'API-Key'] : ['key', 'appid']
  const savedKeyName = endpoint.access?.keyLocation === keyLocation ? endpoint.access.keyName : null
  const defaultKeyName = savedKeyName ?? (isHeader ? keyNames[0] : '')

  useEffect(() => {
    const dialog = dialogRef.current
    dialog?.showModal()
    return () => dialog?.close()
  }, [])

  function close() {
    dialogRef.current?.close()
    onClose()
  }

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const fields = new FormData(event.currentTarget)
    const field = (name: string) => String(fields.get(name) ?? '')
    let input: EndpointAccessInput | null = null
    if (mode === 'API_KEY') {
      input = {
        type: mode,
        keyLocation,
        keyName: field('keyName'),
        key: field('key'),
      }
    } else if (mode === 'LOGIN') {
      if (!loginSessionType) return
      input = {
        type: mode,
        loginPath,
        email: field('email'),
        password: field('password'),
        loginSessionType,
        loginTokenField: loginSessionType === 'TOKEN' ? field('loginTokenField').trim() : undefined,
      }
    }

    setSaving(true)
    setError('')
    try {
      const access = await saveEndpointAccess(projectId, endpoint.id, input)
      onSave(endpoint.id, access)
      close()
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save access settings. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="accessDialogTitle"
      className="box-border max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-solid border-zinc-700 bg-zinc-900 p-6 text-zinc-100 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm sm:p-8"
      onCancel={(event) => {
        event.preventDefault()
        if (!saving) close()
      }}
    >
      <h2 id="accessDialogTitle" className="m-0 text-xl font-semibold">Configure access</h2>
      <p className="m-0 mt-2 mb-5 text-sm wrap-anywhere text-zinc-400">{endpoint.name}</p>
      <form onSubmit={handleSubmit}>
        <fieldset disabled={saving} className="m-0 min-w-0 space-y-4 border-0 p-0 disabled:opacity-60">
          <label className={labelClass}>
            Access method
            <span className={selectWrapperClass}>
              <select className={selectClass} value={mode} onChange={(event) => {
                const value = event.target.value
                setMode(value === 'API_KEY' || value === 'LOGIN' ? value : 'NONE')
                setError('')
              }}>
                <option value="NONE">No authentication</option>
                <option value="API_KEY">API key</option>
                <option value="LOGIN">Sign in first</option>
              </select>
            </span>
          </label>
          {mode === 'API_KEY' && (
            <>
              <label className={labelClass}>
                Send key in
                <span className={selectWrapperClass}>
                  <select className={selectClass} value={keyLocation} onChange={(event) => setKeyLocation(event.target.value === 'QUERY' ? 'QUERY' : 'HEADER')}>
                    <option value="HEADER">Header</option>
                    <option value="QUERY">URL parameter</option>
                  </select>
                </span>
              </label>
              <label className={labelClass}>
                {isHeader ? 'Header name' : 'Parameter name'}
                <input
                  key={keyLocation}
                  className={fieldClass}
                  name="keyName"
                  list="endpointAccessKeyNames"
                  defaultValue={defaultKeyName}
                  maxLength={100}
                  required
                />
              </label>
              <datalist id="endpointAccessKeyNames">
                {keyNames.map((name) => <option key={name} value={name} />)}
              </datalist>
              <label className={labelClass}>
                {endpoint.access?.type === 'API_KEY' ? 'New API key' : 'API key'}
                <input className={fieldClass} name="key" type="password" autoComplete="new-password" maxLength={2048} required />
              </label>
            </>
          )}
          {mode === 'LOGIN' && (
            <>
              <label className={labelClass}>
                Sign-in path
                <input className={fieldClass} name="loginPath" value={loginPath} onChange={(event) => setLoginPath(event.target.value)} placeholder={betterAuthPath} maxLength={2048} required />
              </label>
              <button type="button" className="cursor-pointer rounded-sm border-0 bg-transparent p-0 text-sm text-green-300 hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400" onClick={() => setLoginPath(betterAuthPath)}>
                Use Better Auth path
              </button>
              <label className={labelClass}>
                Sign-in response
                <span className={selectWrapperClass}>
                  <select className={selectClass} value={loginSessionType} required onChange={(event) => {
                    setLoginSessionType(event.target.value === 'TOKEN' ? 'TOKEN' : 'COOKIE')
                  }}>
                    <option value="" disabled>Choose cookie or token</option>
                    <option value="COOKIE">Session cookie</option>
                    <option value="TOKEN">Bearer token</option>
                  </select>
                </span>
              </label>
              {loginSessionType === 'TOKEN' && (
                <label className={labelClass}>
                  Token field in JSON
                  <input
                    className={fieldClass}
                    name="loginTokenField"
                    defaultValue={endpoint.access?.loginTokenField ?? ''}
                    placeholder="accessToken"
                    maxLength={100}
                    required
                  />
                </label>
              )}
              <label className={labelClass}>
                Test account email
                <input className={fieldClass} name="email" type="email" maxLength={254} required />
              </label>
              <label className={labelClass}>
                Test account password
                <input className={fieldClass} name="password" type="password" autoComplete="new-password" maxLength={1024} required />
              </label>
            </>
          )}
          {endpoint.access && mode === endpoint.access.type && (
            <p className="m-0 text-sm text-zinc-400">Enter new credentials to replace the saved ones.</p>
          )}
          <div className="flex flex-wrap justify-end gap-3 pt-1">
            <button type="button" onClick={close} className="min-h-11 cursor-pointer rounded-lg border border-solid border-zinc-700 bg-zinc-950 px-4 font-sans text-sm text-zinc-200 hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400">Cancel</button>
            <button type="submit" className="min-h-11 cursor-pointer rounded-lg border-0 bg-green-400 px-4 font-sans text-sm font-semibold text-zinc-950 hover:bg-green-300 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400">
              {saving ? 'Saving…' : 'Save access'}
            </button>
          </div>
        </fieldset>
        {error && <p role="alert" className="m-0 mt-4 rounded-lg border border-solid border-rose-400/25 bg-rose-500/10 p-3 text-sm text-rose-200">{error}</p>}
      </form>
    </dialog>
  )
}
