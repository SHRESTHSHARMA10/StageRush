export async function checkHealth(request = fetch): Promise<boolean> {
  try {
    const response = await request('/api/health', { signal: AbortSignal.timeout(5000) })
    return response.ok && (await response.json()).status === 'UP'
  } catch {
    return false
  }
}
