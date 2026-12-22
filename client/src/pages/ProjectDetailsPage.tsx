import { useEffect, useRef, useState, type SubmitEvent } from 'react'
import { Link, useParams } from 'react-router'
import { deleteEndpoint, runEndpoint, saveEndpoint } from '../api/endpoints'
import { fetchProject } from '../api/projects'
import { DeleteEndpointDialog } from '../components/DeleteEndpointDialog'
import { EndpointAccessDialog } from '../components/EndpointAccessDialog'
import { EndpointForm } from '../components/EndpointForm'
import { EndpointList } from '../components/EndpointList'
import { EndpointRulesDialog } from '../components/EndpointRulesDialog'
import { ProjectFooter } from '../components/ProjectFooter'
import { ProjectSidebar } from '../components/ProjectSidebar'
import type { ProjectDetails } from '../types/project'
import type { Endpoint } from '../types/endpoint'
import type { EndpointAccess } from '../types/endpointAccess'

export function ProjectDetailsPage() {
  const { projectId } = useParams()
  if (!projectId) return null

  return <ProjectDetailsView key={projectId} projectId={projectId} />
}

function ProjectDetailsView({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectDetails | null>(null)
  const [endpointForAccess, setEndpointForAccess] = useState<Endpoint | null>(null)
  const [endpointForRules, setEndpointForRules] = useState<Endpoint | null>(null)
  const [error, setError] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Endpoint | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [deleting, setDeleting] = useState(false)
  const [endpointToDelete, setEndpointToDelete] = useState<Endpoint | null>(null)
  const [deleteError, setDeleteError] = useState('')
  const [historyVersions, setHistoryVersions] = useState<Record<string, number>>({})
  const [runningEndpointId, setRunningEndpointId] = useState<string | null>(null)
  const [runError, setRunError] = useState<{ endpointId: string; message: string } | null>(null)
  const dialogRef = useRef<HTMLDialogElement>(null)

  useEffect(() => {
    if (formOpen) dialogRef.current?.showModal()
    else dialogRef.current?.close()
  }, [formOpen])

  useEffect(() => {
    const controller = new AbortController()

    async function loadProject() {
      try {
        const details = await fetchProject(projectId, controller.signal)
        if (!controller.signal.aborted) setProject(details)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Could not load the project.')
        }
      }
    }

    void loadProject()
    return () => controller.abort()
  }, [projectId])

  function openEndpointForm(endpoint: Endpoint | null) {
    setEditing(endpoint)
    setSaveError('')
    setFormOpen(true)
  }

  function updateAccess(endpointId: string, access: EndpointAccess | null) {
    setProject((current) => current && {
      ...current,
      endpoints: current.endpoints.map((endpoint) => endpoint.id === endpointId ? { ...endpoint, access } : endpoint),
    })
  }

  function openDeleteDialog(endpoint: Endpoint) {
    setDeleteError('')
    setEndpointToDelete(endpoint)
  }

  async function handleRunEndpoint(endpointId: string) {
    if (runningEndpointId) return

    setRunningEndpointId(endpointId)
    setRunError(null)
    try {
      const result = await runEndpoint(projectId, endpointId)
      setProject((current) => current && {
        ...current,
        endpoints: current.endpoints.map((endpoint) => endpoint.id === endpointId
          ? { ...endpoint, lastCheckPassed: result.passed }
          : endpoint),
      })
      setHistoryVersions((current) => ({ ...current, [endpointId]: (current[endpointId] ?? 0) + 1 }))
    } catch (err) {
      setRunError({
        endpointId,
        message: err instanceof Error ? err.message : 'Could not run the check. Try again.',
      })
    } finally {
      setRunningEndpointId(null)
    }
  }

  async function handleDeleteEndpoint() {
    const endpoint = endpointToDelete
    if (!endpoint || deleting) return

    setDeleting(true)
    setDeleteError('')
    try {
      await deleteEndpoint(projectId, endpoint.id)
      setProject((current) => current && {
        ...current,
        endpoints: current.endpoints.filter((item) => item.id !== endpoint.id),
      })
      setEndpointToDelete(null)
    } catch (err) {
      setDeleteError(err instanceof Error ? err.message : 'Could not delete the endpoint. Try again.')
    } finally {
      setDeleting(false)
    }
  }

  async function handleSaveEndpoint(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault()
    if (saving) return

    const fields = new FormData(event.currentTarget)
    setSaving(true)
    setSaveError('')

    try {
      const saved = await saveEndpoint(projectId, {
        name: String(fields.get('name') ?? ''),
        path: String(fields.get('path') ?? ''),
        intervalSeconds: optionalNumber(fields, 'intervalSeconds'),
        timeoutMs: optionalNumber(fields, 'timeoutMs'),
        expectedStatus: optionalNumber(fields, 'expectedStatus'),
      }, editing)
      setProject((current) => current && {
        ...current,
        endpoints: editing
          ? current.endpoints.map((endpoint) => endpoint.id === saved.id
            ? { ...saved, lastCheckPassed: endpoint.lastCheckPassed }
            : endpoint)
          : [saved, ...current.endpoints],
      })
      setFormOpen(false)
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Could not save the endpoint. Try again.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="flex min-h-dvh flex-col bg-zinc-950 font-sans text-zinc-100 scheme-dark">
      <div className="mx-auto box-border grid w-full max-w-7xl flex-1 items-start gap-5 px-4 py-5 sm:px-6 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-8 lg:py-6">
        <ProjectSidebar />
        <section className="min-w-0" aria-label="Project details">
          <Link to="/projects" className="mb-5 inline-block rounded-sm text-sm text-green-300 no-underline hover:underline focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400">
            ← Projects
          </Link>
          {error ? (
            <p role="alert" className="m-0 rounded-xl border border-solid border-rose-400/25 bg-rose-500/10 p-4 text-rose-200">{error}</p>
          ) : project ? (
            <>
              <h1 className="m-0 text-3xl font-semibold wrap-anywhere">{project.name}</h1>
              <p className="m-0 mt-2 font-mono text-sm wrap-anywhere text-zinc-400">{project.baseUrl}</p>
              <div className="mt-8 mb-4 flex flex-wrap items-center justify-between gap-3">
                <h2 className="m-0 text-xl font-semibold">Endpoints</h2>
                <button
                  type="button"
                  aria-haspopup="dialog"
                  onClick={() => openEndpointForm(null)}
                  className="min-h-11 cursor-pointer rounded-lg border-0 bg-green-400 px-4 font-sans text-sm font-semibold text-zinc-950 hover:bg-green-300 focus-visible:outline-2 focus-visible:outline-solid focus-visible:outline-green-400"
                >
                  <span aria-hidden="true">+ </span>Add endpoint
                </button>
              </div>
              <EndpointList
                baseUrl={project.baseUrl}
                endpoints={project.endpoints}
                projectId={projectId}
                historyVersions={historyVersions}
                runningEndpointId={runningEndpointId}
                runError={runError}
                onRun={handleRunEndpoint}
                onEdit={openEndpointForm}
                onDelete={openDeleteDialog}
                onConfigureAccess={setEndpointForAccess}
                onOpenRules={setEndpointForRules}
              />
            </>
          ) : (
            <p role="status" className="m-0 text-zinc-400">Loading project…</p>
          )}
        </section>
      </div>
      <ProjectFooter />
      {endpointForRules && (
        <EndpointRulesDialog
          key={endpointForRules.id}
          projectId={projectId}
          endpoint={endpointForRules}
          onClose={() => setEndpointForRules(null)}
        />
      )}
      {endpointForAccess && (
        <EndpointAccessDialog
          projectId={projectId}
          endpoint={endpointForAccess}
          onSave={updateAccess}
          onClose={() => setEndpointForAccess(null)}
        />
      )}
      <DeleteEndpointDialog
        endpoint={endpointToDelete}
        deleting={deleting}
        error={deleteError}
        onCancel={() => setEndpointToDelete(null)}
        onConfirm={handleDeleteEndpoint}
      />
      <dialog
        ref={dialogRef}
        aria-labelledby="endpointFormHeading"
        className="box-border max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-solid border-zinc-700 bg-zinc-900 p-0 text-zinc-100 shadow-2xl backdrop:bg-black/55 backdrop:backdrop-blur-sm"
        onCancel={(event) => {
          event.preventDefault()
          if (!saving) setFormOpen(false)
        }}
      >
        {formOpen && project && (
          <EndpointForm
            baseUrl={project.baseUrl}
            editing={editing}
            saving={saving}
            error={saveError}
            onSubmit={handleSaveEndpoint}
            onCancel={() => setFormOpen(false)}
          />
        )}
      </dialog>
    </div>
  )
}

function optionalNumber(fields: FormData, name: string) {
  const value = fields.get(name)
  return value ? Number(value) : undefined
}
