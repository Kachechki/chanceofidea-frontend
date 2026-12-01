<script setup lang="ts">
import { Button } from '~/widgets/ui/button'
import { errorMessage } from '~/lib/errors'

const props = defineProps<{
	repository?: string
}>()

const { login, confirmGithubInstalled } = useAuth()
const githubAppSlug = useRuntimeConfig().public.githubAppSlug as string
const { t } = useI18n()
const { state, loading, error, refresh, canAccessRepo } = useGithubConnection()

const installUrl = computed(() =>
	githubAppSlug
		? `https://github.com/apps/${githubAppSlug}/installations/new`
		: '',
)
const manageUrl = 'https://github.com/settings/installations'

const repoMissing = computed(
	() =>
		Boolean(props.repository) &&
		state.value === 'APP_LIMITED' &&
		!canAccessRepo(props.repository),
)

const showInstall = computed(
	() =>
		Boolean(installUrl.value) &&
		state.value !== 'NEEDS_GITHUB_LINK' &&
		state.value !== 'READY' &&
		state.value !== 'SUSPENDED',
)

const showManage = computed(
	() => state.value !== 'NEEDS_GITHUB_LINK' && state.value !== 'SUSPENDED',
)

const onInstall = () => {
	void confirmGithubInstalled().catch((err) => {
		error.value = errorMessage(err, t('githubGate.ERROR'))
	})
}
</script>

<template>
	<section
		class="rounded-xl border border-border bg-muted/40 p-4 flex flex-col items-start gap-3"
		role="status"
	>
		<p class="text-sm text-foreground">
			{{
				error ||
				(repoMissing
					? $t('githubGate.repoMissing', { repo: repository })
					: state
						? $t(`githubGate.${state}`)
						: $t('githubGate.loading'))
			}}
		</p>
		<div class="flex flex-wrap gap-2">
			<Button
				v-if="state === 'NEEDS_GITHUB_LINK'"
				type="button"
				@click="login"
			>
				{{ $t('githubGate.connect') }}
			</Button>
			<Button
				v-if="showInstall"
				as-child
			>
				<a
					:href="installUrl"
					target="_blank"
					rel="noopener noreferrer"
					@click="onInstall"
				>
					{{ $t('githubGate.install') }}
					<span class="sr-only">{{ $t('common.newTabGithub') }}</span>
				</a>
			</Button>
			<Button
				v-if="state !== 'NEEDS_GITHUB_LINK'"
				type="button"
				variant="outline"
				:disabled="loading"
				@click="refresh"
			>
				{{ loading ? $t('githubGate.checking') : $t('githubGate.recheck') }}
			</Button>
			<Button
				v-if="showManage"
				as-child
				variant="outline"
			>
				<a
					:href="manageUrl"
					target="_blank"
					rel="noopener noreferrer"
				>
					{{ $t('githubGate.manage') }}
					<span class="sr-only">{{ $t('common.newTabGithub') }}</span>
				</a>
			</Button>
		</div>
	</section>
</template>
