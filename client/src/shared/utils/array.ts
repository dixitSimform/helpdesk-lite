// Day 7 – generics: `K extends PropertyKey` limits the key to string | number | symbol, the only valid object keys
// Day 2 – callback + reduce: `getKey` decides the group, reduce builds one object from the whole array
export function groupBy<T, K extends PropertyKey>(
  items: readonly T[],
  getKey: (item: T) => K,
): Partial<Record<K, T[]>> {
  return items.reduce<Partial<Record<K, T[]>>>((groups, item) => {
    const key = getKey(item)
    // Day 2 – `??` creates the group the first time a key is seen
    const group = groups[key] ?? []
    // Day 1 – spread: a new array and object each time, nothing is mutated
    return { ...groups, [key]: [...group, item] }
  }, {})
}

// Day 1 – primitive vs reference: .sort() changes the array it is called on, so copy it first and return the copy
export function sortBy<T>(
  items: readonly T[],
  getValue: (item: T) => number | string,
  direction: 'asc' | 'desc' = 'asc',
): T[] {
  const sign = direction === 'asc' ? 1 : -1
  return [...items].sort((a, b) => {
    const left = getValue(a)
    const right = getValue(b)
    if (left < right) return -sign
    if (left > right) return sign
    return 0
  })
}

// Day 7 – generic constraint: T can be any type, as long as it has a numeric `id`
export function findById<T extends { id: number }>(items: readonly T[], id: number): T | undefined {
  return items.find((item) => item.id === id)
}
