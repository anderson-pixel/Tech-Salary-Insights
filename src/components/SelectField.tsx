interface SelectFieldProps<T extends string | number> {
  label?: string
  value: T
  options: { value: T; label: string }[]
  onChange: (value: T) => void
  accent?: boolean
  ariaLabel?: string
}

export function SelectField<T extends string | number>({
  label,
  value,
  options,
  onChange,
  accent = false,
  ariaLabel,
}: SelectFieldProps<T>) {
  return (
    <label className={`select${accent ? ' select--accent' : ''}`}>
      {label ? <span className="select__label">{label}</span> : null}
      <select value={String(value)} onChange={(event) => onChange(event.target.value as unknown as T)} aria-label={ariaLabel}>
        {options.map((option) => (
          <option key={String(option.value)} value={String(option.value)}>
            {option.label}
          </option>
        ))}
      </select>
    </label>
  )
}
