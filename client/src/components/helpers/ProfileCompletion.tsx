import type { HelperCompletion } from '../../types/helper'

export function ProfileCompletion({ completion }: { completion: HelperCompletion }) {
  return (
    <section className="helper-panel" aria-labelledby="completion-heading">
      <div className="helper-panel__heading">
        <div><p className="eyebrow">Profile readiness</p><h3 id="completion-heading">{completion.percentage}% complete</h3></div>
        <span className="status-pill">{completion.approvalReady ? 'Ready for review' : 'Action needed'}</span>
      </div>
      <progress className="completion-progress" value={completion.percentage} max={100}>{completion.percentage}%</progress>
      {completion.missingFields.length > 0 ? <p className="form-note">Missing: {completion.missingFields.join(', ')}</p> : <p className="form-note">All profile fields are complete.</p>}
      <p className="approval-notice">{completion.approvalReady ? 'Your profile is ready for administrator review.' : 'Complete the missing requirements before administrator approval.'} A pending profile is not visible in the public marketplace.</p>
    </section>
  )
}
