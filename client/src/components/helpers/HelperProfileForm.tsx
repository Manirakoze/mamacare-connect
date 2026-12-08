import { zodResolver } from '@hookform/resolvers/zod'
import { useForm } from 'react-hook-form'
import { useEffect } from 'react'
import { helperProfileSchema, type HelperProfileFormValues } from '../../schemas/helper-profile-schema'
import type { HelperProfile } from '../../types/helper'

interface Props {
  profile: HelperProfile
  onSubmit(values: HelperProfileFormValues): void
  isSubmitting: boolean
}

export function HelperProfileForm({ profile, onSubmit, isSubmitting }: Props) {
  const form = useForm<HelperProfileFormValues>({ resolver: zodResolver(helperProfileSchema) })
  useEffect(() => form.reset({
    bio: profile.bio ?? '',
    profilePhotoUrl: profile.profilePhotoUrl,
    yearsOfExperience: profile.yearsOfExperience ?? 0,
    hourlyRate: profile.hourlyRate ?? 0,
    city: profile.city ?? '',
    postalCode: profile.postalCode ?? '',
    serviceRadiusKm: profile.serviceRadiusKm,
    languages: profile.languages,
    hasTransportation: profile.hasTransportation,
  }), [form, profile])

  return (
    <form className="helper-form" onSubmit={form.handleSubmit(onSubmit)} noValidate>
      <label className="form-field form-field--wide">Biography<textarea rows={6} {...form.register('bio')} />{form.formState.errors.bio && <span className="form-error">{form.formState.errors.bio.message}</span>}</label>
      <label className="form-field">Profile photo URL<input type="url" {...form.register('profilePhotoUrl')} /></label>
      <label className="form-field">Years of experience<input type="number" min="0" max="60" {...form.register('yearsOfExperience', { valueAsNumber: true })} /></label>
      <label className="form-field">Hourly rate<input type="number" min="0.01" step="0.01" {...form.register('hourlyRate', { valueAsNumber: true })} /></label>
      <label className="form-field">City<input {...form.register('city')} /></label>
      <label className="form-field">Postal code<input {...form.register('postalCode')} /></label>
      <label className="form-field">Service radius (km)<input type="number" min="1" max="100" {...form.register('serviceRadiusKm', { valueAsNumber: true })} /></label>
      <label className="form-field form-field--wide">Languages (comma-separated)<input defaultValue={profile.languages.join(', ')} onChange={(event) => form.setValue('languages', event.target.value.split(',').map((value) => value.trim()).filter(Boolean))} /></label>
      <label className="checkbox-label form-field--wide"><input type="checkbox" {...form.register('hasTransportation')} /> Transportation available</label>
      <button className="button button--primary" disabled={isSubmitting} type="submit">{isSubmitting ? 'Saving…' : 'Save profile'}</button>
    </form>
  )
}
