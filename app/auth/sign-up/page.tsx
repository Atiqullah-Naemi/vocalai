import { AuthForm, type AuthPageProps } from "../auth-form"

export default function SignUpPage(props: AuthPageProps) {
  return <AuthForm view="sign-up" {...props} />
}
