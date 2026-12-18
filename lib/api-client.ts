import { treaty } from "@elysia/eden"
import type { App } from "@/app/api/[[...slugs]]/route"

export const apiClient = treaty<App>(
  typeof window === "undefined" ? "localhost:3000" : window.location.origin
).api

export const getApiClient = (headers?: Headers) =>
  treaty<App>("localhost:3000", { headers }).api
