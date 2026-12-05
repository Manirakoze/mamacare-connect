export function LoadingScreen({ message = 'Loading…' }: { message?: string }) {
  return (
    <div className="loading-screen" role="status" aria-live="polite">
      <span className="loading-screen__spinner" aria-hidden="true" />
      <p>{message}</p>
    </div>
  )
}
