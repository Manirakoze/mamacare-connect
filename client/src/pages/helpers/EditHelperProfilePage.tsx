import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { getMyHelperProfile, updateMyHelperProfile } from '../../api/helper-api'
import { HelperProfileForm } from '../../components/helpers/HelperProfileForm'
import type { HelperProfileFormValues } from '../../schemas/helper-profile-schema'

export function EditHelperProfilePage() {
  const client = useQueryClient()
  const profile = useQuery({ queryKey: ['helper-me'], queryFn: getMyHelperProfile })
  const mutation = useMutation({ mutationFn: (values: HelperProfileFormValues) => updateMyHelperProfile({ ...values, profilePhotoUrl: values.profilePhotoUrl || null }), onSuccess: () => client.invalidateQueries({ queryKey: ['helper-me'] }) })
  if (profile.isPending) return <p>Loading profile…</p>
  if (profile.isError) return <p role="alert" className="form-error">Unable to load profile.</p>
  return <section className="helper-page"><p className="eyebrow">Helper profile</p><h2>Edit your marketplace profile</h2><p>Complete and accurate details help families make informed non-medical support choices.</p><HelperProfileForm profile={profile.data} isSubmitting={mutation.isPending} onSubmit={mutation.mutate} />{mutation.isError ? <p role="alert" className="form-error">{mutation.error instanceof Error ? mutation.error.message : 'Unable to save profile.'}</p> : null}{mutation.isSuccess ? <p role="status" className="status-pill">Profile saved.</p> : null}</section>
}
