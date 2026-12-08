import { useQuery } from '@tanstack/react-query'
import { getMyHelperProfile } from '../../api/helper-api'
import { VerificationStatusCard } from '../../components/helpers/VerificationStatusCard'

export function HelperVerificationPage() {
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  if (profile.isPending) return <p>Loading verification status…</p>
  if (profile.isError) return <p role="alert" className="form-error">Unable to load verification status.</p>
  return <section className="helper-page"><p className="eyebrow">Safety and verification</p><h2>Your verification status</h2><VerificationStatusCard helper={profile.data} /></section>
}
