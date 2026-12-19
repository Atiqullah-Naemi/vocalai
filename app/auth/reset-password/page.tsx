import { AuthForm, type AuthPageProps } from "../auth-form"

export default function ResetPasswordPage(props: AuthPageProps) {
  return <AuthForm view="reset-password" {...props} />
}
