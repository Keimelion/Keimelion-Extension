// A value read by React through useSyncExternalStore and by plain functions through `get`.
export interface ExternalStore<Value> {
  get: () => Value
  set: (value: Value) => void
  subscribe: (listener: () => void) => () => void
}

export function createExternalStore<Value>(initialValue: Value): ExternalStore<Value> {
  let currentValue = initialValue
  const listeners = new Set<() => void>()
  return {
    get: () => currentValue,
    set: (value) => {
      currentValue = value
      listeners.forEach((listener) => {
        listener()
      })
    },
    subscribe: (listener) => {
      listeners.add(listener)
      return () => {
        listeners.delete(listener)
      }
    },
  }
}
