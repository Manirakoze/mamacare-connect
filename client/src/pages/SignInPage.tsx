export function SignInPage() {
  return (
    <section className="mx-auto max-w-md space-y-4">
      <h2 className="text-2xl font-bold text-slate-900">Sign In</h2>
      <p className="text-sm text-slate-700">Authentication UI will be implemented in the next iteration.</p>
      <form className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4" aria-label="Sign in form">
        <div>
          <label htmlFor="email" className="mb-1 block text-sm font-medium text-slate-800">
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            disabled
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
            placeholder="name@example.com"
          />
        </div>
        <div>
          <label htmlFor="password" className="mb-1 block text-sm font-medium text-slate-800">
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            disabled
            className="w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 disabled:cursor-not-allowed disabled:bg-slate-100"
            placeholder="********"
          />
        </div>
        <button
          type="button"
          disabled
          className="w-full rounded-md bg-rose-600 px-3 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-rose-300"
        >
          Sign In (Coming Soon)
        </button>
      </form>
    </section>
  )
}
