import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { deleteEndpointRule, fetchEndpointRules, saveEndpointRule, suggestEndpointRules, updateEndpointRule } from '../api/endpointRules'
import type { Endpoint } from '../types/endpoint'
import type { EndpointRule, RulePatch, RuleSuggestion } from '../types/rule'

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
const actionClass = 'min-h-9 rounded-lg border border-zinc-700 px-3 text-sm enabled:cursor-pointer enabled:hover:bg-zinc-800 focus-visible:outline-2 focus-visible:outline-green-400 disabled:opacity-50'
const fieldClass = 'min-h-10 w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 text-sm text-zinc-100 focus-visible:outline-2 focus-visible:outline-green-400'
const jsonTypes = ['string', 'number', 'boolean', 'object', 'array', 'null']

export function EndpointRulesDialog({ projectId, endpoint, onClose }: EndpointRulesDialogProps) {
  const { id: endpointId, name } = endpoint
  const dialogRef = useRef<HTMLDialogElement>(null)
  const [rules, setRules] = useState<EndpointRule[] | null>(null)
  const [error, setError] = useState('')
  const [action, setAction] = useState<{ type: 'edit' | 'delete'; ruleId: string } | null>(null)
  const [pending, setPending] = useState(false)
  const [actionError, setActionError] = useState('')
  const [suggestions, setSuggestions] = useState<{ rule: RuleSuggestion; selected: boolean }[] | null>(null)
  const [suggesting, setSuggesting] = useState(false)
  const [suggestionError, setSuggestionError] = useState('')
  const savedRuleKeys = new Set(rules?.map(ruleKey))
  const newSuggestions = suggestions?.filter(({ rule }) => !savedRuleKeys.has(ruleKey(rule)))
  const selectedSuggestions = newSuggestions?.filter(({ selected }) => selected) ?? []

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

  async function loadSuggestions() {
    setSuggesting(true)
    setSuggestionError('')
    try {
      const offeredRules = await suggestEndpointRules(projectId, endpointId)
      setSuggestions(offeredRules.map((rule) => ({ rule, selected: false })))
    } catch (err) {
      setSuggestionError(err instanceof Error ? err.message : 'Could not suggest rules.')
    } finally {
      setSuggesting(false)
    }
  }

  function selectSuggestion(rule: RuleSuggestion, selected: boolean) {
    setSuggestions((current) => current?.map((suggestion) =>
      suggestion.rule === rule ? { rule, selected } : suggestion
    ) ?? null)
  }

  async function saveSelectedRules() {
    setPending(true)
    setSuggestionError('')
    try {
      for (const { rule } of selectedSuggestions) {
        const saved = await saveEndpointRule(projectId, endpointId, rule)
        setRules((current) => [...(current ?? []), saved])
        setSuggestions((current) => current?.filter((suggestion) => suggestion.rule !== rule) ?? null)
      }
    } catch (err) {
      setSuggestionError(err instanceof Error ? err.message : 'Could not save the selected rules.')
    } finally {
      setPending(false)
    }
  }

  function closeAction() {
    setAction(null)
    setActionError('')
  }

  async function saveRule(ruleId: string, changes: RulePatch) {
    if (pending) return
    setPending(true)
    setActionError('')
    try {
      const saved = await updateEndpointRule(projectId, endpointId, ruleId, changes)
      setRules((current) => current?.map((rule) => rule.id === ruleId ? saved : rule) ?? null)
      closeAction()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not update the rule.')
    } finally {
      setPending(false)
    }
  }

  async function removeRule(ruleId: string) {
    if (pending) return
    setPending(true)
    setActionError('')
    try {
      await deleteEndpointRule(projectId, endpointId, ruleId)
      setRules((current) => current?.filter((rule) => rule.id !== ruleId) ?? null)
      closeAction()
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Could not delete the rule.')
    } finally {
      setPending(false)
    }
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="endpointRulesTitle"
      className="box-border max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-solid border-zinc-700 bg-zinc-900 p-6 text-zinc-100 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm sm:p-8"
      onCancel={(event) => {
        event.preventDefault()
        if (pending) return
        if (action) closeAction()
        else onClose()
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
              <li key={rule.id} className="px-4 py-3 text-sm">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <code className="font-mono wrap-anywhere text-green-300">{formatPath(rule.path)}</code>
                    <p className="m-0 mt-1 wrap-anywhere text-zinc-300">{ruleLabels[rule.operator]} {String(rule.expectedValue)}</p>
                  </div>
                  {action?.ruleId !== rule.id && (
                    <div className="flex gap-2">
                      <button type="button" className={actionClass} disabled={pending || action !== null} onClick={() => setAction({ type: 'edit', ruleId: rule.id })}>Edit</button>
                      <button type="button" className={`${actionClass} text-rose-300`} disabled={pending || action !== null} onClick={() => setAction({ type: 'delete', ruleId: rule.id })}>Delete</button>
                    </div>
                  )}
                </div>
                {action?.ruleId === rule.id && (
                  <div className="mt-3 border-t border-zinc-800 pt-3">
                    {action.type === 'edit' ? (
                      <EditRuleForm rule={rule} pending={pending} onCancel={closeAction} onSave={(changes) => saveRule(rule.id, changes)} />
                    ) : (
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <p className="m-0 text-zinc-300">Delete this rule?</p>
                        <div className="flex gap-2">
                          <button type="button" className={actionClass} disabled={pending} onClick={closeAction} autoFocus>Cancel</button>
                          <button type="button" className={`${actionClass} text-rose-300`} disabled={pending} onClick={() => removeRule(rule.id)}>
                            {pending ? 'Deleting…' : 'Delete rule'}
                          </button>
                        </div>
                      </div>
                    )}
                    {actionError && <p role="alert" className="m-0 mt-2 text-rose-300">{actionError}</p>}
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
      <section aria-labelledby="ruleSuggestionsTitle" className="mt-6 border-t border-zinc-800 pt-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 id="ruleSuggestionsTitle" className="m-0 text-sm font-medium text-zinc-300">Suggested rules</h3>
          <button type="button" className={`${actionClass} text-green-300`} disabled={suggesting || pending || rules === null} onClick={loadSuggestions}>
            Suggest rules
          </button>
        </div>
        {suggesting && <p role="status" className="m-0 mt-3 text-sm text-zinc-400">Checking the endpoint…</p>}
        {suggestionError && <p role="alert" className="m-0 mt-3 text-sm text-rose-300">{suggestionError}</p>}
        {!suggesting && !pending && !suggestionError && newSuggestions?.length === 0 && (
          <p className="m-0 mt-3 text-sm text-zinc-400">No new rules to add.</p>
        )}
        {newSuggestions && newSuggestions.length > 0 && (
          <ul className="m-0 mt-3 list-none divide-y divide-solid divide-zinc-800 rounded-xl border border-solid border-zinc-800 bg-zinc-950 p-0">
            {newSuggestions.map(({ rule, selected }) => (
              <li key={ruleKey(rule)}>
                <label className="flex items-start gap-3 px-4 py-3 text-sm has-enabled:cursor-pointer hover:bg-zinc-900/60">
                  <input
                    type="checkbox"
                    checked={selected}
                    disabled={suggesting || pending}
                    onChange={(event) => selectSuggestion(rule, event.currentTarget.checked)}
                    className="mt-0.5 size-4 shrink-0 accent-green-400"
                  />
                  <span className="min-w-0 wrap-anywhere">
                    <code className="block font-mono text-green-300">{formatPath(rule.path)}</code>
                    <span className="mt-1 block text-zinc-300">{ruleLabels[rule.operator]} {String(rule.expectedValue)}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        )}
      </section>
      <div className="mt-6 flex flex-wrap justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          disabled={pending}
          className={`${actionClass} min-h-11 bg-zinc-950 px-4 text-zinc-200`}
        >
          Close
        </button>
        {(Boolean(newSuggestions?.length) || (pending && action === null)) && (
          <button
            type="button"
            disabled={suggesting || pending || action !== null || selectedSuggestions.length === 0}
            onClick={saveSelectedRules}
            className="min-h-11 rounded-lg bg-green-400 px-4 text-sm font-semibold text-zinc-950 enabled:cursor-pointer enabled:hover:bg-green-300 focus-visible:outline-2 focus-visible:outline-green-400 disabled:opacity-50"
          >
            {pending && action === null ? 'Saving…' : 'Save selected'}
          </button>
        )}
      </div>
    </dialog>
  )
}

function ruleKey(rule: RuleSuggestion) {
  return JSON.stringify([rule.path, rule.operator, rule.expectedValue])
}

type EditRuleFormProps = {
  rule: EndpointRule
  pending: boolean
  onCancel: () => void
  onSave: (changes: RulePatch) => void
}

function EditRuleForm({ rule, pending, onCancel, onSave }: EditRuleFormProps) {
  const [operator, setOperator] = useState(rule.operator)

  function submit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    const value = new FormData(event.currentTarget).get('expectedValue')
    if (typeof value !== 'string') return

    let expectedValue: RulePatch['expectedValue'] = value
    if (operator === 'equals') expectedValue = value === 'true'
    if (operator === 'length_gt') expectedValue = Number(value)

    const changes: RulePatch = {}
    if (operator !== rule.operator) changes.operator = operator
    if (expectedValue !== rule.expectedValue) changes.expectedValue = expectedValue
    if (changes.operator === undefined && changes.expectedValue === undefined) onCancel()
    else onSave(changes)
  }

  return (
    <form onSubmit={submit}>
      <fieldset disabled={pending} className="m-0 grid min-w-0 gap-3 border-0 p-0 disabled:opacity-60">
        <label className="grid gap-1 text-zinc-300">
          Condition
          <select className={fieldClass} value={operator} autoFocus onChange={(event) => {
            const value = event.currentTarget.value
            if (value === 'type' || value === 'equals' || value === 'length_gt') setOperator(value)
          }}>
            <option value="type">Type is</option>
            <option value="equals">Equals</option>
            <option value="length_gt">Length is greater than</option>
          </select>
        </label>
        <label key={operator} className="grid gap-1 text-zinc-300">
          Expected value
          {operator === 'type' && (
            <select className={fieldClass} name="expectedValue" defaultValue={rule.operator === 'type' ? rule.expectedValue : 'string'}>
              {rule.operator === 'type' && !jsonTypes.includes(rule.expectedValue) && <option>{rule.expectedValue}</option>}
              {jsonTypes.map((type) => <option key={type}>{type}</option>)}
            </select>
          )}
          {operator === 'equals' && (
            <select className={fieldClass} name="expectedValue" defaultValue={rule.operator === 'equals' ? String(rule.expectedValue) : 'true'}>
              <option value="true">true</option>
              <option value="false">false</option>
            </select>
          )}
          {operator === 'length_gt' && (
            <input className={fieldClass} name="expectedValue" type="number" step="any" required defaultValue={rule.operator === 'length_gt' ? rule.expectedValue : 0} />
          )}
        </label>
        <div className="flex justify-end gap-2">
          <button type="button" className={actionClass} onClick={onCancel}>Cancel</button>
          <button type="submit" className={`${actionClass} text-green-300`}>{pending ? 'Saving…' : 'Save rule'}</button>
        </div>
      </fieldset>
    </form>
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
