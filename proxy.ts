import type { NextRequest } from "next/server"
import { signInPath } from "@/lib/auth/redirect"
import { auth } from "@/lib/auth/server"

export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  return auth.middleware({ loginUrl: signInPath(pathname + search) })(request)
}

export const config = { matcher: ["/interview/:path*", "/history"] }
