import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router'
import { fetchProject } from '../api/projects'
import { EndpointList } from '../components/EndpointList'
import { ProjectFooter } from '../components/ProjectFooter'
import { ProjectSidebar } from '../components/ProjectSidebar'
import type { ProjectDetails } from '../types/project'

export function ProjectDetailsPage() {
  const { projectId } = useParams()
  if (!projectId) return null

  return <ProjectDetailsView key={projectId} projectId={projectId} />
}

function ProjectDetailsView({ projectId }: { projectId: string }) {
  const [project, setProject] = useState<ProjectDetails | null>(null)
  const [error, setError] = useState('')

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
              <h2 className="m-0 mt-8 mb-4 text-xl font-semibold">Endpoints</h2>
              <EndpointList endpoints={project.endpoints} />
            </>
          ) : (
            <p role="status" className="m-0 text-zinc-400">Loading project…</p>
          )}
        </section>
      </div>
      <ProjectFooter />
    </div>
  )
}
