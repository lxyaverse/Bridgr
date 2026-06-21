/** Returns true only when both IDs are non-empty and equal. */
export function verifyBriefOwnership(briefOwnerId: string, requestingUserId: string): boolean {
  return Boolean(briefOwnerId) && Boolean(requestingUserId) && briefOwnerId === requestingUserId
}
