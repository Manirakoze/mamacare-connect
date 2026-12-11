import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router-dom'
import { getPublicHelper } from '../../api/marketplace-api'
import { ReviewList } from '../../components/reviews/ReviewList'

export function PublicHelperProfilePage() {
  const { helperId = '' } = useParams()
  const query = useQuery({ queryKey: ['helper', helperId], queryFn: () => getPublicHelper(helperId), enabled: Boolean(helperId) })
  if (query.isPending) return <section className="public-helper" aria-busy="true"><div className="helper-card helper-card--skeleton"><span /><span /><span /></div></section>
  if (query.isError) return <div className="empty-state" role="alert"><h2>Helper profile unavailable</h2><p>{query.error instanceof Error ? query.error.message : 'Unable to load this helper.'}</p><button className="button button--primary" onClick={() => void query.refetch()}>Retry</button></div>
  const helper = query.data
  return (
    <article className="public-helper">
      <Link to="/marketplace" className="text-link">← Back to helper marketplace</Link>
      <header className="public-helper__header">{helper.profilePhotoUrl ? <img src={helper.profilePhotoUrl} alt={`${helper.firstName}'s profile`} /> : <div className="helper-card__avatar helper-card__avatar--large" role="img" aria-label={`${helper.firstName} profile photo unavailable`}>{helper.firstName[0]}</div>}<div><p className="eyebrow">Approved helper</p><h2>{helper.firstName}</h2><p>{helper.city ?? 'Local helper'} · {helper.yearsExperience} years of experience · {helper.ratingCount ? `${helper.averageRating.toFixed(1)} rating` : 'New helper'}</p><div className="badge-row">{helper.verificationBadges.map((badge) => <span className="badge badge--verified" key={badge}>✓ {badge.replaceAll('_', ' ')}</span>)}</div></div></header>
      <div className="public-helper__grid"><main className="helper-panel"><section><h3>About</h3><p className="public-helper__biography">{helper.biography || 'Biography not available.'}</p></section><section><h3>Services and rates</h3><ul className="service-rate-list">{helper.services.map((entry) => <li key={entry.service.slug}><span>{entry.service.name}</span><strong>${entry.hourlyRate.toFixed(2)}/hr</strong></li>)}</ul></section><section><h3>Weekly availability</h3>{helper.availability.length ? <ul className="availability-summary">{helper.availability.map((period) => <li key={`${period.dayOfWeek}-${period.startTime}`}>{period.dayOfWeek}: {period.startTime}–{period.endTime}</li>)}</ul> : <p className="form-note">Availability is shared during booking coordination.</p>}</section></main><aside className="helper-panel"><p className="profile-rate"><strong>${helper.hourlyRate?.toFixed(2) ?? '—'}</strong> starting hourly rate</p><dl className="summary-list"><div><dt>Languages</dt><dd>{helper.languages.join(', ') || 'Not listed'}</dd></div><div><dt>Experience</dt><dd>{helper.yearsExperience} years</dd></div><div><dt>Transportation</dt><dd>{helper.hasTransportation ? 'Available' : 'Not available'}</dd></div></dl><button type="button" className="button button--primary button--full" disabled aria-describedby="request-placeholder-note">Request service</button><p id="request-placeholder-note" className="form-note">Service requests are available from approved booking flows.</p></aside></div>
      <section className="helper-panel public-reviews"><h3>Reviews and ratings</h3><ReviewList helperProfileId={helper.id} /></section>
    </article>
  )
}
