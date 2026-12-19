import { AuthForm, type AuthPageProps } from "../auth-form"

export default function ForgotPasswordPage(props: AuthPageProps) {
  return <AuthForm view="forgot-password" {...props} />
}
