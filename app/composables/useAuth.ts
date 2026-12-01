import type { UserEntity } from '~/types/user'

const GITHUB_VERIFIED_KEY = 'github_verified'

const getStoredGithubVerified = (): boolean | null => {
	if (!import.meta.client) return null
	const raw = localStorage.getItem(GITHUB_VERIFIED_KEY)
	if (raw === 'true') return true
	if (raw === 'false') return false
	return null
}

const setStoredGithubVerified = (value: boolean | null) => {
	if (!import.meta.client) return
	if (value === null) {
		localStorage.removeItem(GITHUB_VERIFIED_KEY)
	} else {
		localStorage.setItem(GITHUB_VERIFIED_KEY, String(value))
	}
}

export const useAuth = () => {
	const config = useRuntimeConfig()
	const user = useState<UserEntity | null>('auth-user', () => null)
	const ready = useState<boolean>('auth-ready', () => false)

	const login = () => {
		const state = crypto.randomUUID()
		sessionStorage.setItem('oauth_state', state)

		const params = new URLSearchParams({
			client_id: config.public.githubClientId as string,
			redirect_uri: `${window.location.origin}/auth/callback`,
			scope: 'repo read:user',
			state,
		})
		window.location.href = `https://github.com/login/oauth/authorize?${params}`
	}

	const fetchMe = async (
		overrides?: { githubVerified?: boolean },
		options?: { soft?: boolean },
	) => {
		try {
			// user.value = await $fetch<UserEntity>('/api/user/me')
			const me = await $fetch<UserEntity>('/api/user/me')
			if (!me) {
				setStoredGithubVerified(null)
				user.value = null
				return
			}

			if (typeof overrides?.githubVerified === 'boolean') {
				setStoredGithubVerified(overrides.githubVerified)
			} else if (me.githubVerified === true || getStoredGithubVerified() === true) {
				// a confirmed install stays true. /user/me does not clear it.
				setStoredGithubVerified(true)
			} else if (me.githubVerified === false) {
				setStoredGithubVerified(false)
			}

			const storedVerified = getStoredGithubVerified()
			const resolvedVerified =
				overrides?.githubVerified ??
				(storedVerified === true
					? true
					: typeof me.githubVerified === 'boolean'
						? me.githubVerified
						: (storedVerified ?? false))

			user.value = {
				...me,
				githubVerified: resolvedVerified,
			}
		} catch (err) {
			if (options?.soft) throw err
			user.value = null
		} finally {
			ready.value = true
		}
	}

	const confirmGithubInstalled = async () => {
		const res = await $fetch<{ ok: true; githubVerified: boolean }>(
			'/api/auth/github-installed',
			{ method: 'POST' },
		)
		setStoredGithubVerified(res.githubVerified)
		if (user.value) {
			user.value = { ...user.value, githubVerified: res.githubVerified }
		}
		return res.githubVerified
	}

	const logout = async () => {
		await $fetch('/api/auth/logout', { method: 'POST' })
		user.value = null
		setStoredGithubVerified(null)
		await navigateTo('/')
	}

	return { user, ready, login, fetchMe, confirmGithubInstalled, logout }
}
