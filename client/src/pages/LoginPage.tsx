import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { FormError } from '../components/common/FormError'
import { useAuth } from '../hooks/useAuth'
import { loginSchema, type LoginFormValues } from '../schemas/auth-schemas'
import { safeRedirectPath } from '../lib/safe-redirect'

export function LoginPage() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
  })
  const from = (location.state as { from?: string | { pathname?: string } } | null)?.from

  const onSubmit = async (values: LoginFormValues): Promise<void> => {
    try {
      const user = await login(values)
      const roleDashboard = user.role === 'ADMIN' ? '/admin/dashboard' : user.role === 'HELPER' ? '/helper/dashboard' : '/family/dashboard'
      navigate(safeRedirectPath(from, roleDashboard), { replace: true })
    } catch {
      setError('root', { message: 'Invalid email or password.' })
    }
  }

  return (
    <section className="auth-page">
      <div className="auth-intro"><p className="eyebrow">Welcome back</p><h2>Sign in to MamaCare Connect</h2><p>Access your secure family or helper workspace.</p></div>
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormError message={errors.root?.message} />
        <div className="form-field"><label htmlFor="email">Email address</label><input id="email" type="email" autoComplete="email" {...register('email')} aria-invalid={Boolean(errors.email)} /><FormError message={errors.email?.message} /></div>
        <div className="form-field"><label htmlFor="password">Password</label><input id="password" type="password" autoComplete="current-password" {...register('password')} aria-invalid={Boolean(errors.password)} /><FormError message={errors.password?.message} /></div>
        <button className="button button--primary button--full" type="submit" disabled={isSubmitting}>{isSubmitting ? 'Signing in…' : 'Sign in'}</button>
      </form>
      <p className="auth-switch">New to MamaCare Connect? <Link to="/register">Create an account</Link></p>
    </section>
  )
}
