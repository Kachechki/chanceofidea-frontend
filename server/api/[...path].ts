export default defineEventHandler(async (event) => {
	const { backendUrl } = useRuntimeConfig(event)
	const path = event.context.params?.path ?? ''
	const method = getMethod(event)
	const query = getQuery(event)
	const body = method === 'GET' ? undefined : await readBody(event)
	const refresh = getCookie(event, REFRESH)

	// the backend guard only accepts the refresh cookie. a bearer header alone is rejected,
	// and sending both returns 403. guests send no cookie, so public routes still work.
	const res = await $fetch.raw(`${backendUrl}/${path}`, {
		method,
		query,
		body,
		headers: refresh ? { Cookie: `refresh=${refresh}` } : {},
		ignoreResponseError: true,
	})

	let res

	if (access) {
		res = await call({ Authorization: `Bearer ${access}` })
	}

	if ((!res || res.status === 401) && refresh) {
		res = await call({ Cookie: `refresh=${refresh}` })
		const newAccess = res.headers.get('x-access-token')
		if (newAccess) setAccessCookie(event, newAccess)
	}

	if (!res) {
		res = await call()
	}

	if (res.status === 401) {
		clearAuthCookies(event)
	}

	setResponseStatus(event, res.status)
	return res._data
})
