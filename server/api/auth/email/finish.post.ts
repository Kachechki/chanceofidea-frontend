export default defineEventHandler(async (event) => {
	const body = await readBody<{ email?: string; code?: string }>(event)
	const { backendUrl } = useRuntimeConfig(event)

	const res = await $fetch.raw(`${backendUrl}/auth/email/finish`, {
		method: 'POST',
		body: { email: body.email, code: body.code },
		ignoreResponseError: true,
	})

	const setCookies = res.headers.getSetCookie?.() ?? [
		res.headers.get('set-cookie') ?? '',
	]
	const refreshCookie = setCookies.find((c) => c.startsWith('refresh='))
	const refresh = refreshCookie?.split(';')[0]?.slice('refresh='.length)

	if (!res.ok || !refresh) {
		setResponseStatus(event, res.status || 400)
		return res._data
	}

	setRefreshCookie(event, refresh)
	return { ok: true }
})
