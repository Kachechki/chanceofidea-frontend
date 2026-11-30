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
	const { code } = await readBody<{ code: string }>(event)
	const { backendUrl } = useRuntimeConfig(event)

	const res = await $fetch.raw(`${backendUrl}/auth/oauth_callback`, {
		query: { code },
		ignoreResponseError: true,
	})

	// the backend sets the refresh token as a cookie on its own response
	const setCookies = res.headers.getSetCookie?.() ?? [
		res.headers.get('set-cookie') ?? '',
	]
	const refreshCookie = setCookies.find((c) => c.startsWith('refresh='))
	const refresh = refreshCookie?.split(';')[0]?.slice('refresh='.length)

	if (!res.ok || !refresh) {
		throw createError({ statusCode: 401, statusMessage: 'GitHub login failed' })
	}

	const accessToken = res.headers.get('x-access-token') ?? undefined
	const payload = decodeJwtPayload(accessToken) ?? decodeJwtPayload(refresh)
	const githubVerified = Boolean(payload?.githubVerified)

	setRefreshCookie(event, refresh)
	return { ok: true, githubVerified }

	// res.body is already consumed by nuxt and is available in _data (did you know that? did you know this fun fact? hmm)
	// aka... body: ReadableStream { locked: true, state: 'closed', supportsBYOB: true }
	//console.log('oath callback data:', res._data, 'res:', res)
})
