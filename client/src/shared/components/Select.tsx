import styles from './Select.module.css'

interface SelectProps<T extends string> {
  // Pair this with <Field htmlFor={id}> so the <label> is connected to the control
  id: string
  value: T | undefined
  options: readonly T[]
  labels: Record<T, string>
  // When given, an extra first option stands for "no value" and onChange receives `undefined` for it
  emptyLabel?: string
  onChange: (value: T | undefined) => void
}

// Day 7 – generic component: `T extends string` ties value, options, labels and onChange to ONE union type,
// so a status Select can never be given priority options
export function Select<T extends string>({ id, value, options, labels, emptyLabel, onChange }: SelectProps<T>) {
  // Day 13 – controlled input: the parent owns `value`; the <select> only reports changes
  function handleChange(event: React.ChangeEvent<HTMLSelectElement>) {
    // Day 6 – narrowing: `find` hands back the matching T (or undefined), so no `as T` cast is needed
    onChange(options.find((option) => option === event.target.value))
  }

  return (
    <select id={id} className={styles.select} value={value ?? ''} onChange={handleChange}>
      {emptyLabel !== undefined && <option value="">{emptyLabel}</option>}
      {/* Day 13 – map + key: each option value is unique within the list */}
      {options.map((option) => (
        <option key={option} value={option}>
          {labels[option]}
        </option>
      ))}
    </select>
  )
}
