export function createConfirmationToken() {
  return crypto.randomUUID().replaceAll("-", "")
}
