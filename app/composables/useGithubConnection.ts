import { computed } from 'vue'
import { errorMessage } from '~/lib/errors'
import type { GithubGateState } from '~/types/githubGate'

let watching = false

export const useGithubConnection = () => {
	const { user, fetchMe } = useAuth()
	const { t } = useI18n()
	const loading = useState('github-gate-loading', () => false)
	const error = useState('github-gate-error', () => '')

	const state = computed<GithubGateState | null>(() => {
		if (!user.value) return null
		if (!user.value.login) return 'NEEDS_GITHUB_LINK'
		return user.value.githubVerified ? 'READY' : 'NEEDS_GITHUB_APP'
	})

	const refresh = async () => {
		loading.value = true
		error.value = ''
		try {
			await fetchMe(undefined, { soft: true })
		} catch (err) {
			error.value = errorMessage(err, t('githubGate.ERROR'))
		} finally {
			loading.value = false
		}
	}

	// verified means the app installation is active for this account, so every repo is allowed
	const canAccessRepo = (_repository?: string) => state.value === 'READY'

	if (import.meta.client && !watching) {
		watching = true
		window.addEventListener('focus', () => {
			if (!user.value) return
			void refresh()
		})
	}

	return { state, loading, error, refresh, canAccessRepo }
}
