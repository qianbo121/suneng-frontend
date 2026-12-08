// The public record is authoritative across the CMS and the independent publisher.
// The view ping changes two bookkeeping fields without changing the document.
export async function newsRevision(item: object): Promise<string> {
  const fields = Object.entries(item).filter(
    ([name]) => name !== 'viewCount' && name !== 'updatedAt',
  );
  const content = JSON.stringify(Object.fromEntries(fields.sort(([a], [b]) => a.localeCompare(b))));
  const hash = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(content));
  return Array.from(new Uint8Array(hash), (byte) => byte.toString(16).padStart(2, '0')).join('');
}
