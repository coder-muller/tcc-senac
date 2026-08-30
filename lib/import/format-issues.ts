export function formatImportIssues(
  label: string,
  issues: { path: PropertyKey[]; message: string }[]
) {
  return issues.map((issue) => {
    const path = issue.path.length > 0 ? issue.path.join(".") : "value"
    return `${label}: ${path}: ${issue.message}`
  })
}
