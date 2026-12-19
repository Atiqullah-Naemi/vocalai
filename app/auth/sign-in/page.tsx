import { AuthForm, type AuthPageProps } from "../auth-form"

export default function SignInPage(props: AuthPageProps) {
  return <AuthForm view="sign-in" {...props} />
}
