import { apiUrl } from '../config/apiUrl'
import type { Project, ProjectDetails } from '../types/project'

export async function fetchProjects(signal: AbortSignal): Promise<Project[]> {
  const res = await fetch(`${apiUrl}/api/projects`, { signal, credentials: 'include' })
  if (!res.ok) throw new Error('Could not load projects.')
  return res.json()
}

export async function fetchProject(projectId: string, signal?: AbortSignal): Promise<ProjectDetails> {
  const res = await fetch(`${apiUrl}/api/projects/${encodeURIComponent(projectId)}`, {
    signal,
    credentials: 'include',
  })

  if (res.status === 404) throw new Error('Project not found.')
  if (!res.ok) throw new Error('Could not load the project.')
  return res.json()
}

export async function saveProject(
  data: Pick<Project, 'name' | 'baseUrl'>,
  id?: string,
): Promise<Project> {
  const path = id ? `/api/projects/${id}` : '/api/projects'
  const res = await fetch(`${apiUrl}${path}`, {
    method: id ? 'PUT' : 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
  })
  if (!res.ok) {
    const error = await res.json().catch(() => null)
    throw new Error(error?.message || 'Could not save the project. Try again.')
  }
  return res.json()
}
