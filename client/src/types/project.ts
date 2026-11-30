import type { Endpoint } from './endpoint'

export type Project = {
  id: string
  name: string
  baseUrl: string
}

export type ProjectDetails = Project & { endpoints: Endpoint[] }
