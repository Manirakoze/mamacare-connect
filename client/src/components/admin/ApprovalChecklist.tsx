import type { HelperProfile } from '../../types/helper'

export function ApprovalChecklist({ helper }: { helper: HelperProfile }) {
  const checks = [
    ['Profile fields complete', Boolean(helper.bio && helper.city && helper.postalCode && helper.hourlyRate && helper.languages.length)],
    ['Service selected', helper.services.length > 0],
    ['Availability configured', helper.availability.length > 0],
    ['Identity approved', helper.identityVerificationStatus === 'APPROVED'],
    ['Background check approved', helper.backgroundCheckStatus === 'APPROVED'],
  ] as const
  return <ul className="approval-checklist">{checks.map(([label, complete]) => <li key={label} className={complete ? 'is-complete' : 'is-missing'}><span>{complete ? '✓' : '!'}</span>{label}</li>)}</ul>
}
