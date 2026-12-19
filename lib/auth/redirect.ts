// Only the protected destinations and query parameters we actually support.
export function returnPath(value: unknown) {
  if (
    typeof value === "string" &&
    (/^\/history(?:\?page=[1-9]\d{0,5})?$/.test(value) ||
      /^\/interview\/[a-f0-9-]{36}\/report(?:\?generate=1)?$/i.test(value))
  ) {
    return value
  }
  return "/interview"
}

export function signInPath(destination: string) {
  return `/auth/sign-in?returnTo=${encodeURIComponent(returnPath(destination))}`
}
