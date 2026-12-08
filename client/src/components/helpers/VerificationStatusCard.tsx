import type { HelperProfile, VerificationStatus } from '../../types/helper'

function statusLabel(status: VerificationStatus): string {
  return status.replaceAll('_', ' ').toLowerCase()
}

export function VerificationStatusCard({ helper }: { helper: HelperProfile }) {
  return (
    <section className="helper-panel">
      <p className="eyebrow">Verification</p>
      <div className="verification-list">
        <div><span>Identity verification</span><strong>{statusLabel(helper.identityVerificationStatus)}</strong></div>
        <div><span>Background check</span><strong>{statusLabel(helper.backgroundCheckStatus)}</strong></div>
        <div><span>Vulnerable sector check</span><strong>{statusLabel(helper.vulnerableSectorStatus)}</strong></div>
        <div><span>First Aid/CPR</span><strong>{statusLabel(helper.firstAidStatus)}</strong></div>
      </div>
      <p className="form-note">Private documents and storage details are never shown here.</p>
    </section>
  )
}
