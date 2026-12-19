"use client"

import { useFormStatus } from "react-dom"
import { Button } from "@/components/ui/button"

export function AuthControls({
  submit,
  resend,
}: {
  submit: string
  resend?: (form: FormData) => Promise<void>
}) {
  const { pending } = useFormStatus()
  return (
    <>
      <Button
        type="submit"
        disabled={pending}
        className="h-11 cursor-pointer rounded-xl bg-indigo-600 text-white hover:bg-indigo-700"
      >
        {submit}
      </Button>
      {resend && (
        <button
          type="submit"
          formAction={resend}
          formNoValidate
          disabled={pending}
          className="font-medium text-indigo-600 hover:underline disabled:opacity-50 dark:text-indigo-300"
        >
          Resend code
        </button>
      )}
    </>
  )
}
