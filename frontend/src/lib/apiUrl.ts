/** Checks VITE_API_URL, so that a wrong setting stops the build instead of breaking the live site. */
export function readApiUrl(value: string | undefined): string {
  if (!value?.trim()) throw new Error('VITE_API_URL is required, see .env.example');

  const url = value.trim().replace(/\/$/, '');
  if (!/^https?:\/\/[^/?#]+\/api$/.test(url)) {
    throw new Error(`VITE_API_URL must be a web address that ends with /api, but is "${value}"`);
  }
  return url;
}
