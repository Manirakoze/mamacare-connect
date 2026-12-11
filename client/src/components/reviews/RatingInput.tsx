export function RatingInput({ value, onChange, label = 'Rating' }: { value: number; onChange: (value: number) => void; label?: string }) {
  return <fieldset className="rating-input"><legend>{label}</legend><div>{[1, 2, 3, 4, 5].map((rating) => <label key={rating}><input type="radio" name={label} value={rating} checked={value === rating} onChange={() => onChange(rating)} /><span aria-hidden="true">★</span><span className="sr-only">{rating} star{rating === 1 ? '' : 's'}</span></label>)}</div></fieldset>
}
