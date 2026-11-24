import { Link } from 'react-router-dom'

export function RegisterPage() {
  return (
    <section className="auth-page auth-page--wide">
      <div className="auth-intro">
        <p className="eyebrow">Join the community</p>
        <h2>Create your MamaCare Connect account</h2>
        <p>Choose the path that fits you. All helpers complete approval and verification before appearing in the marketplace.</p>
      </div>
      <form className="auth-card auth-card--grid" onSubmit={(event) => event.preventDefault()}>
        <div className="form-field">
          <label htmlFor="firstName">First name</label>
          <input id="firstName" name="firstName" autoComplete="given-name" />
        </div>
        <div className="form-field">
          <label htmlFor="lastName">Last name</label>
          <input id="lastName" name="lastName" autoComplete="family-name" />
        </div>
        <div className="form-field">
          <label htmlFor="email">Email address</label>
          <input id="email" name="email" type="email" autoComplete="email" />
        </div>
        <div className="form-field">
          <label htmlFor="phone">Phone number</label>
          <input id="phone" name="phone" type="tel" autoComplete="tel" />
        </div>
        <div className="form-field">
          <label htmlFor="password">Password</label>
          <input id="password" name="password" type="password" autoComplete="new-password" />
        </div>
        <div className="form-field">
          <label htmlFor="role">I am joining as</label>
          <select id="role" name="role" defaultValue="family">
            <option value="family">A family seeking support</option>
            <option value="helper">A helper offering support</option>
          </select>
        </div>
        <button className="button button--primary button--full" type="button">
          Create account
        </button>
        <p className="form-note form-note--wide">Registration will be connected to secure validation and verification in a later step.</p>
      </form>
      <p className="auth-switch">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </section>
  )
}
