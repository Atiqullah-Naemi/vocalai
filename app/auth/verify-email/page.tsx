import { AuthForm, type AuthPageProps } from "../auth-form"

export default function VerifyEmailPage(props: AuthPageProps) {
  return <AuthForm view="verify-email" {...props} />
}
