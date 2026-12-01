function decodeJwtPayload(token?: string): Record<string, unknown> | null {
	if (!token) return null
	const parts = token.split('.')
	if (parts.length < 2 || !parts[1]) return null

	try {
		const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/')
		const padded = base64.padEnd(
			base64.length + ((4 - (base64.length % 4)) % 4),
			'=',
		)
		return JSON.parse(Buffer.from(padded, 'base64').toString('utf8'))
	} catch {
		return null
	}
}

export default defineEventHandler(async (event) => {
	const { backendUrl } = useRuntimeConfig(event)
	const refresh = getCookie(event, REFRESH)

	if (!refresh) {
		throw createError({ statusCode: 401, statusMessage: 'Not authenticated' })
	}

	const res = await $fetch.raw(`${backendUrl}/auth/github-installed`, {
		method: 'POST',
		headers: { Cookie: `refresh=${refresh}` },
		ignoreResponseError: true,
	})

	const setCookies = res.headers.getSetCookie?.() ?? [
		res.headers.get('set-cookie') ?? '',
	]
	const refreshCookie = setCookies.find((c) => c.startsWith('refresh='))
	const nextRefresh = refreshCookie?.split(';')[0]?.slice('refresh='.length)

	if (!res.ok || !nextRefresh) {
		throw createError({
			statusCode: res.status || 401,
			statusMessage: 'GitHub install confirmation failed',
		})
	}

	const accessToken = res.headers.get('x-access-token') ?? undefined
	const payload = decodeJwtPayload(accessToken) ?? decodeJwtPayload(nextRefresh)
	const githubVerified = payload ? Boolean(payload.githubVerified) : true

	setRefreshCookie(event, nextRefresh)
	return { ok: true, githubVerified }
})
