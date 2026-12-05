import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { Link, useNavigate } from 'react-router-dom'
import { FormError } from '../components/common/FormError'
import { useAuth } from '../hooks/useAuth'
import { registerSchema, type RegisterFormValues } from '../schemas/auth-schemas'

export function RegisterPage() {
  const { register: createAccount } = useAuth()
  const navigate = useNavigate()
  const { register, handleSubmit, setError, formState: { errors, isSubmitting } } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: { role: 'FAMILY' },
  })

  const onSubmit = async (values: RegisterFormValues): Promise<void> => {
    try {
      const user = await createAccount({
        firstName: values.firstName,
        lastName: values.lastName,
        email: values.email,
        ...(values.phone.trim() ? { phone: values.phone.trim() } : {}),
        role: values.role,
        password: values.password,
        confirmPassword: values.confirmPassword,
      })
      navigate(user.role === 'HELPER' ? '/helper/dashboard' : '/family/dashboard', { replace: true })
    } catch (error) {
      setError('root', { message: error instanceof Error ? error.message : 'Unable to create account.' })
    }
  }

  return (
    <section className="auth-page auth-page--wide">
      <div className="auth-intro">
        <p className="eyebrow">Join the community</p>
        <h2>Create your MamaCare Connect account</h2>
        <p>Families can request support. Helpers complete approval and verification before appearing publicly.</p>
      </div>
      <form className="auth-card auth-card--grid" onSubmit={handleSubmit(onSubmit)} noValidate>
        <FormError message={errors.root?.message} />
        <div className="form-field">
          <label htmlFor="firstName">First name</label>
          <input id="firstName" autoComplete="given-name" {...register('firstName')} />
          <FormError message={errors.firstName?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="lastName">Last name</label>
          <input id="lastName" autoComplete="family-name" {...register('lastName')} />
          <FormError message={errors.lastName?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="email">Email address</label>
          <input id="email" type="email" autoComplete="email" {...register('email')} />
          <FormError message={errors.email?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="phone">Phone number</label>
          <input id="phone" type="tel" autoComplete="tel" {...register('phone')} />
          <FormError message={errors.phone?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input id="password" type="password" autoComplete="new-password" {...register('password')} />
          <FormError message={errors.password?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="confirmPassword">Confirm password</label>
          <input id="confirmPassword" type="password" autoComplete="new-password" {...register('confirmPassword')} />
          <FormError message={errors.confirmPassword?.message} />
        </div>
        <div className="form-field">
          <label htmlFor="role">I am joining as</label>
          <select id="role" {...register('role')}>
            <option value="FAMILY">A family seeking support</option>
            <option value="HELPER">A helper offering support</option>
          </select>
          <FormError message={errors.role?.message} />
        </div>
        <div className="form-field form-field--wide">
          <label className="checkbox-label" htmlFor="acceptTerms"><input id="acceptTerms" type="checkbox" {...register('acceptTerms')} /> I accept the service terms and privacy practices.</label>
          <FormError message={errors.acceptTerms?.message} />
        </div>
        <button className="button button--primary button--full" type="submit" disabled={isSubmitting}>
          {isSubmitting ? 'Creating account…' : 'Create account'}
        </button>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  )
}
