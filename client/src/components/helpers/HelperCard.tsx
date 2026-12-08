import type { PublicHelper } from '../../types/marketplace'
import { Link } from 'react-router-dom'

export function HelperCard({ helper }: { helper: PublicHelper }) {
  const initials = helper.firstName.trim().slice(0, 1).toUpperCase() || '?'
  return (
    <article className="helper-card">
      {helper.profilePhotoUrl ? <img className="helper-card__photo" src={helper.profilePhotoUrl} alt={`${helper.firstName}'s profile`} loading="lazy" /> : <div className="helper-card__avatar" role="img" aria-label={`${helper.firstName} profile photo unavailable`}>{initials}</div>}
      <div className="helper-card__content">
        <div className="helper-card__title"><div><h3>{helper.firstName}</h3><p>{helper.city ?? 'Local helper'} · {helper.yearsOfExperience} years</p></div><span className="rating-placeholder" aria-label={helper.ratingCount ? `${helper.averageRating.toFixed(1)} out of 5 stars` : 'No ratings yet'}>{helper.ratingCount ? `★ ${helper.averageRating.toFixed(1)}` : '★ New helper'}</span></div>
        <p className="helper-card__bio">{helper.bio || 'Profile biography pending.'}</p>
        <div className="tag-list" aria-label="Services">{helper.services.map((service) => <span key={service.id}>{service.name}</span>)}</div>
        <p><strong>Languages:</strong> {helper.languages.join(', ') || 'Not listed'}</p>
        <div className="badge-row"><span className={helper.hasTransportation ? 'badge badge--yes' : 'badge'}>{helper.hasTransportation ? 'Transportation available' : 'No transportation'}</span>{helper.verificationBadges.map((badge) => <span className="badge badge--verified" key={badge}>✓ {badge.replaceAll('_', ' ')}</span>)}</div>
        <div className="helper-card__footer"><p><strong>${helper.hourlyRate?.toFixed(2) ?? '—'}</strong> / hour</p><Link className="button button--secondary" to={`/helpers/${helper.id}`}>View profile</Link></div>
      </div>
    </article>
  )
}
