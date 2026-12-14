export function hasUnsavedChanges<T extends object>(current: T | null, saved: T | null): boolean {
  if (!current || !saved) return false
  return Object.keys(current).some(key => current[key as keyof T] !== saved[key as keyof T])
}
