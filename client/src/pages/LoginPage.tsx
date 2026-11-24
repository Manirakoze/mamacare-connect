import { Link } from 'react-router-dom'

export function LoginPage() {
  return (
    <section className="auth-page">
      <div className="auth-intro"><p className="eyebrow">Welcome back</p><h2>Sign in to MamaCare Connect</h2><p>Access your family or helper workspace when the secure account service is connected.</p></div>
      <form className="auth-card" onSubmit={(event) => event.preventDefault()}>
        <div className="form-field"><label htmlFor="email">Email address</label><input id="email" name="email" type="email" autoComplete="email" placeholder="you@example.com" /></div>
        <div className="form-field"><label htmlFor="password">Password</label><input id="password" name="password" type="password" autoComplete="current-password" placeholder="Enter your password" /></div>
        <button className="button button--primary button--full" type="button">Sign in</button>
        <p className="form-note">Authentication will be connected in a later step.</p>
      </form>
      <p className="auth-switch">New to MamaCare Connect? <Link to="/register">Create an account</Link></p>
    </section>
  )
}
