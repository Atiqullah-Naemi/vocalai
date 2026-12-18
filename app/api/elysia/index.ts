import { Elysia } from "elysia"
import { WebStandardAdapter } from "elysia/adapter/web-standard"

import { voice } from "./voice"

export const app = new Elysia({
  prefix: "/api",
  adapter: WebStandardAdapter,
}).use(voice)
