// The largest id the database (a 32-bit integer) can hold; anything bigger can never exist
const MAX_CUSTOMER_ID = 2_147_483_647

// Day 19 – route params are always strings (or undefined). Day 22 – the API wants a number, so parse and reject nonsense
// like "abc", "0", "-2", "1.5" or "1e3" here, instead of sending a request that can only fail
export function parseCustomerId(raw: string | undefined): number | undefined {
  if (raw === undefined || !/^[1-9]\d*$/.test(raw)) return undefined
  const id = Number(raw)
  return id <= MAX_CUSTOMER_ID ? id : undefined
}
