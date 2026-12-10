/** Collects the first validation error message for each field path. */
export function collectFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
  options?: { fullPath?: boolean; fallbackKey?: string },
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = options?.fullPath
      ? issue.path.map(String).join(".") || options?.fallbackKey || ""
      : issue.path[0] !== undefined
        ? String(issue.path[0])
        : (options?.fallbackKey ?? "");
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}
