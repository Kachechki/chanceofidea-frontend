import { effectScope, watch } from 'vue'
import { errorMessage } from '~/lib/errors'
import {
	GITHUB_GATE_STATES,
	type GithubGateState,
	type GithubGateStatus,
} from '~/types/githubGate'

const isState = (value: unknown): value is GithubGateState =>
	typeof value === 'string' &&
	(GITHUB_GATE_STATES as readonly string[]).includes(value)

export const parseGithubStatus = (data: unknown): GithubGateStatus | null => {
	if (!data || typeof data !== 'object') return null
	const row = data as { state?: unknown; repositories?: unknown }
	if (!isState(row.state)) return null
	const repositories = Array.isArray(row.repositories)
		? row.repositories.filter((item): item is string => typeof item === 'string')
		: []
	return { state: row.state, repositories }
}

const httpStatus = (err: unknown) => {
	if (!err || typeof err !== 'object') return undefined
	const row = err as { statusCode?: number; status?: number }
	return row.statusCode ?? row.status
}

let watching = false

export const useGithubConnection = () => {
	const { user } = useAuth()
	const { t } = useI18n()
	const state = useState<GithubGateState | null>('github-gate-state', () => null)
	const repositories = useState<string[]>('github-gate-repos', () => [])
	const loading = useState('github-gate-loading', () => false)
	const error = useState('github-gate-error', () => '')
	const generation = useState('github-gate-generation', () => 0)

	const refresh = async () => {
		if (!user.value) {
			state.value = null
			repositories.value = []
			error.value = ''
			loading.value = false
			return
		}
		if (!user.value.login) {
			generation.value++
			state.value = 'NEEDS_GITHUB_LINK'
			repositories.value = []
			error.value = ''
			loading.value = false
			return
		}

		const current = ++generation.value
		loading.value = true
		error.value = ''
		try {
			const data = await $fetch<unknown>('/api/github/status')
			if (current !== generation.value) return
			const parsed = parseGithubStatus(data)
			if (!parsed) {
				state.value = null
				repositories.value = []
				error.value = t('githubGate.invalid')
				return
			}
			state.value = parsed.state
			repositories.value = parsed.repositories
		} catch (err) {
			if (current !== generation.value) return
			repositories.value = []
			// no status route yet: a linked account is still not a confirmed installation
			if (httpStatus(err) === 404) {
				state.value = 'NEEDS_GITHUB_APP'
				return
			}
			state.value = null
			error.value = errorMessage(err, t('githubGate.ERROR'))
		} finally {
			if (current === generation.value) loading.value = false
		}
	}

	const canAccessRepo = (repository?: string) => {
		if (state.value === 'READY') return true
		if (state.value !== 'APP_LIMITED') return false
		if (!repository) return false
		const name = repository.toLowerCase()
		return repositories.value.some((item) => item.toLowerCase() === name)
	}

	if (import.meta.client && !watching) {
		watching = true
		const scope = effectScope(true)
		scope.run(() => {
			watch(
				() => user.value?.id ?? '',
				() => {
					void refresh()
				},
				{ immediate: true },
			)
		})
		window.addEventListener('focus', () => {
			void refresh()
		})
	}

	return { state, repositories, loading, error, refresh, canAccessRepo }
}
