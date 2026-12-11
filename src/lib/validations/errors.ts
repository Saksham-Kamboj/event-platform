function resolveIssueKey(
  path: readonly PropertyKey[],
  options?: { fullPath?: boolean; fallbackKey?: string },
) {
  if (options?.fullPath) {
    return path.map(String).join(".") || options.fallbackKey || "";
  }
  if (path[0] !== undefined) {
    return String(path[0]);
  }
  return options?.fallbackKey ?? "";
}

/** Collects the first validation error message for each field path. */
export function collectFieldErrors(
  issues: readonly { path: readonly PropertyKey[]; message: string }[],
  options?: { fullPath?: boolean; fallbackKey?: string },
): Record<string, string> {
  const errors: Record<string, string> = {};
  for (const issue of issues) {
    const key = resolveIssueKey(issue.path, options);
    if (key && !errors[key]) {
      errors[key] = issue.message;
    }
  }
  return errors;
}
