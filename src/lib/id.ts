/** A new random identifier (UUID v4) for projects, boards, designs, elements and blobs. */
export function createId(): string {
  return crypto.randomUUID();
}
