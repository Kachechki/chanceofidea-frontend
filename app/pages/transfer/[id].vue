<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Button } from '~/widgets/ui/button'
import LoadingSpinner from '~/components/LoadingSpinner.vue'
import StatusBanner from '~/components/StatusBanner.vue'
import { getProjectFullName, getProjectRepoUrl } from '~/lib/project'
import { applicationStage, stageCopy, type Viewer } from '~/lib/transfer'
import {
	TRANSFER_PAGE_STEPS,
	createTransferPullRequest,
	fetchTransferDocument,
	httpStatus,
	isRepoPermissionError,
	serverMessage,
	transferPageStep,
	type TransferDocument,
	type TransferPageStep,
	type TransferPullRequest,
} from '~/lib/transferDocument'
import type { ApplicationEntity } from '~/types/application'
import type { ProjectEntity } from '~/types/project'

const route = useRoute()
const { t, locale } = useI18n()
const { user, ready } = useAuth()
const githubAppSlug = useRuntimeConfig().public.githubAppSlug as string

const transferId = computed(() => String(route.params.id ?? ''))

type PageState = 'loading' | 'denied' | 'missing' | 'error' | 'ready'

const pageState = ref<PageState>('loading')
const loadError = ref('')
const application = ref<ApplicationEntity | null>(null)
const viewer = ref<Viewer>('applicant')
const projectDetail = ref<ProjectEntity | null>(null)

const record = ref<TransferDocument | null>(null)
const documentState = ref<'idle' | 'loading' | 'missing' | 'error' | 'ready'>(
	'idle',
)
const documentError = ref('')

const pullRequest = ref<TransferPullRequest | null>(null)
const prState = ref<'idle' | 'loading' | 'permission' | 'error' | 'success'>(
	'idle',
)
const prError = ref('')

const viewing = ref<TransferPageStep | null>(null)
const copied = ref(false)
const copyError = ref('')

useHead({ title: computed(() => t('transfer.page.title')) })

const stage = computed(() =>
	application.value
		? applicationStage(application.value, viewer.value)
		: null,
)

const serverStep = computed(() =>
	stage.value ? transferPageStep(stage.value) : 'overview',
)

const shownStep = computed(() => viewing.value ?? serverStep.value)

const copy = computed(() => {
	if (!application.value || !stage.value) return null
	return stageCopy(stage.value, {
		viewer: viewer.value,
		applicantLogin: adopterLogin.value || t('common.unknown'),
		ownerLogin: ownerLogin.value,
		reason: application.value.rejectReason,
	})
})

const displayProject = computed(
	() => projectDetail.value ?? application.value?.project ?? null,
)

const ownerLogin = computed(
	() => displayProject.value?.owner?.login ?? t('common.unknown'),
)

const adopterLogin = computed(
	() =>
		application.value?.applicant?.login ||
		(viewer.value === 'applicant' ? user.value?.login : '') ||
		'',
)

const repoName = computed(() =>
	displayProject.value ? getProjectFullName(displayProject.value) : '',
)

const repoUrl = computed(() =>
	displayProject.value ? getProjectRepoUrl(displayProject.value) : '',
)

const installUrl = computed(() =>
	githubAppSlug
		? `https://github.com/apps/${githubAppSlug}/installations/new`
		: '',
)

const manageUrl = 'https://github.com/settings/installations'

const dateLocale = computed(() => (locale.value === 'uk' ? 'uk-UA' : 'en-US'))

const formatDate = (value: string) => {
	if (!value) return ''
	const date = new Date(value)
	if (Number.isNaN(date.getTime())) return value
	return date.toLocaleString(dateLocale.value, {
		year: 'numeric',
		month: 'short',
		day: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
	})
}

const stepIndex = (step: TransferPageStep) => TRANSFER_PAGE_STEPS.indexOf(step)

const stepState = (step: TransferPageStep) => {
	if (step === serverStep.value) return 'current'
	if (step === 'document' && !record.value) return 'upcoming'
	return stepIndex(step) < stepIndex(serverStep.value) ? 'done' : 'upcoming'
}

const showStep = (step: TransferPageStep) => {
	viewing.value = step
}

const isDenied = (err: unknown) => {
	const status = httpStatus(err)
	return status === 401 || status === 403
}

const loadDocument = async (id: string) => {
	documentState.value = 'loading'
	documentError.value = ''
	try {
		const parsed = await fetchTransferDocument(id)
		record.value = parsed
		documentState.value = parsed ? 'ready' : 'missing'
	} catch (err) {
		record.value = null
		if (httpStatus(err) === 404) {
			documentState.value = 'missing'
			return
		}
		documentState.value = 'error'
		documentError.value =
			serverMessage(err) || t('transfer.page.documentError')
	}
}

const load = async () => {
	viewing.value = null
	record.value = null
	pullRequest.value = null
	prState.value = 'idle'
	prError.value = ''
	copied.value = false
	copyError.value = ''
	documentState.value = 'idle'
	projectDetail.value = null
	application.value = null

	if (!ready.value) {
		pageState.value = 'loading'
		return
	}
	if (!user.value) {
		pageState.value = 'denied'
		return
	}
	if (!transferId.value) {
		pageState.value = 'missing'
		return
	}

	pageState.value = 'loading'
	loadError.value = ''

	const [incomingResult, outgoingResult] = await Promise.allSettled([
		$fetch<ApplicationEntity[]>('/api/application/incoming'),
		$fetch<ApplicationEntity[]>('/api/application/outcoming'),
	])

	const incoming =
		incomingResult.status === 'fulfilled' && Array.isArray(incomingResult.value)
			? incomingResult.value
			: null
	const outgoing =
		outgoingResult.status === 'fulfilled' && Array.isArray(outgoingResult.value)
			? outgoingResult.value
			: null

	if (!incoming && !outgoing) {
		const reason =
			incomingResult.status === 'rejected'
				? incomingResult.reason
				: outgoingResult.status === 'rejected'
					? outgoingResult.reason
					: null
		pageState.value = reason && isDenied(reason) ? 'denied' : 'error'
		if (pageState.value === 'error') {
			loadError.value = serverMessage(reason) || t('transfer.page.loadError')
		}
		return
	}

	const owned = incoming?.find((item) => item.id === transferId.value)
	const sent = outgoing?.find((item) => item.id === transferId.value)
	const found = owned ?? sent

	if (!found) {
		// one list failed, so a miss might be the request that did not return
		if (!incoming || !outgoing) {
			const reason =
				incomingResult.status === 'rejected'
					? incomingResult.reason
					: outgoingResult.status === 'rejected'
						? outgoingResult.reason
						: null
			pageState.value = reason && isDenied(reason) ? 'denied' : 'error'
			if (pageState.value === 'error') {
				loadError.value = serverMessage(reason) || t('transfer.page.loadError')
			}
			return
		}
		pageState.value = 'missing'
		return
	}

	application.value = found
	viewer.value = owned ? 'owner' : 'applicant'
	pageState.value = 'ready'

	const projectId = found.project?.id
	if (projectId) {
		try {
			projectDetail.value = await $fetch<ProjectEntity>('/api/project', {
				query: { id: projectId },
			})
		} catch {
			projectDetail.value = null
		}
	}

	await loadDocument(found.id)
}

watch(
	() => [ready.value, user.value?.id, transferId.value] as const,
	() => {
		load()
	},
	{ immediate: true },
)

const copyDocument = async () => {
	const content = record.value?.content
	if (!content) return
	copyError.value = ''
	try {
		await navigator.clipboard.writeText(content)
		copied.value = true
		window.setTimeout(() => {
			copied.value = false
		}, 2000)
	} catch {
		copied.value = false
		copyError.value = t('transfer.page.copyError')
	}
}

const downloadDocument = () => {
	const content = record.value?.content
	if (!content || typeof window === 'undefined') return
	const blob = new Blob([content], { type: 'text/markdown;charset=utf-8' })
	const url = URL.createObjectURL(blob)
	const anchor = window.document.createElement('a')
	anchor.href = url
	anchor.download = 'TRANSFER.md'
	anchor.click()
	URL.revokeObjectURL(url)
}

const createPr = async () => {
	if (!application.value || prState.value === 'loading') return
	prState.value = 'loading'
	prError.value = ''
	try {
		const created = await createTransferPullRequest(application.value.id)
		// the response is a link only. adoption stays on the server status already loaded.
		pullRequest.value = created
		prState.value = 'success'
	} catch (err) {
		if (isRepoPermissionError(err)) {
			prState.value = 'permission'
			return
		}
		prState.value = 'error'
		prError.value =
			httpStatus(err) === 404
				? t('transfer.page.prUnavailable')
				: serverMessage(err) || t('transfer.page.prError')
	}
}

const shownOr = (value: string) => value || t('transfer.page.unavailable')
</script>

<template>
	<div class="max-w-3xl mx-auto px-4 md:px-8 py-10 flex flex-col gap-6">
		<div class="flex flex-col gap-2">
			<h1 class="text-2xl font-bold text-foreground">
				{{ $t('transfer.page.title') }}
			</h1>
			<p class="text-sm text-muted-foreground">{{ $t('transfer.page.intro') }}</p>
		</div>

		<LoadingSpinner v-if="pageState === 'loading'" />

		<section
			v-else-if="pageState === 'denied'"
			class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-3"
		>
			<p
				class="text-sm text-foreground"
				role="alert"
			>
				{{ $t('transfer.page.denied') }}
			</p>
			<Button as-child>
				<NuxtLink to="/login">{{ $t('common.login') }}</NuxtLink>
			</Button>
		</section>

		<section
			v-else-if="pageState === 'missing'"
			class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-3"
		>
			<p
				class="text-sm text-foreground"
				role="alert"
			>
				{{ $t('transfer.page.notFound') }}
			</p>
			<Button
				as-child
				variant="outline"
			>
				<NuxtLink to="/me?tab=transfers">{{ $t('transfer.page.backProfile') }}</NuxtLink>
			</Button>
		</section>

		<section
			v-else-if="pageState === 'error'"
			class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-3"
		>
			<p
				class="text-sm text-destructive"
				role="alert"
			>
				{{ loadError || $t('transfer.page.loadError') }}
			</p>
			<Button
				variant="outline"
				@click="load"
			>
				{{ $t('transfer.page.retry') }}
			</Button>
		</section>

		<template v-else-if="application">
			<ol
				class="flex flex-col sm:flex-row sm:flex-wrap gap-2"
				:aria-label="$t('transfer.page.stepsLabel')"
			>
				<li
					v-for="(step, index) in TRANSFER_PAGE_STEPS"
					:key="step"
					class="sm:flex-1"
				>
					<button
						type="button"
						class="w-full text-left rounded-xl border px-3 py-2 text-sm"
						:class="
							shownStep === step
								? 'border-primary bg-primary/10 text-foreground'
								: stepState(step) === 'done'
									? 'border-border text-foreground'
									: 'border-border text-muted-foreground'
						"
						:aria-current="serverStep === step ? 'step' : undefined"
						@click="showStep(step)"
					>
						<span class="font-mono text-xs text-muted-foreground">{{ index + 1 }}</span>
						<span class="mt-1 block font-medium">{{ $t(`transfer.page.steps.${step}`) }}</span>
					</button>
				</li>
			</ol>

			<section
				v-if="shownStep === 'overview'"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.overview') }}
				</h2>
				<StatusBanner
					v-if="copy"
					:variant="copy.variant"
					:title="copy.title"
					:steps="copy.steps"
				/>
				<dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.project') }}</dt>
						<dd class="font-medium text-foreground">
							<NuxtLink
								v-if="displayProject?.id"
								:to="`/projects/${displayProject.id}`"
								class="hover:underline"
							>
								{{ displayProject.title || $t('common.unknownProject') }}
							</NuxtLink>
							<span v-else>{{ $t('common.unknownProject') }}</span>
						</dd>
					</div>
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.owner') }}</dt>
						<dd class="font-medium text-foreground">@{{ ownerLogin }}</dd>
					</div>
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.adopter') }}</dt>
						<dd class="font-medium text-foreground">
							@{{ adopterLogin || $t('common.unknown') }}
						</dd>
					</div>
					<div class="flex flex-col gap-1 min-w-0">
						<dt class="text-muted-foreground">{{ $t('transfer.page.repo') }}</dt>
						<dd class="font-mono text-xs text-foreground break-all">
							{{ repoName || $t('transfer.page.unavailable') }}
						</dd>
					</div>
				</dl>
				<div class="flex flex-wrap gap-2">
					<Button
						v-if="repoUrl"
						as-child
						variant="outline"
					>
						<a
							:href="repoUrl"
							target="_blank"
							rel="noopener noreferrer"
						>
							{{ $t('transfer.page.openRepo') }}
							<span class="sr-only">{{ $t('common.newTab') }}</span>
						</a>
					</Button>
					<Button
						v-if="displayProject?.id"
						as-child
						variant="outline"
					>
						<NuxtLink :to="`/projects/${displayProject.id}`">
							{{ $t('transfer.page.backProject') }}
						</NuxtLink>
					</Button>
					<Button
						as-child
						variant="outline"
					>
						<NuxtLink to="/me?tab=transfers">{{ $t('transfer.page.backProfile') }}</NuxtLink>
					</Button>
				</div>
			</section>

			<section
				v-else-if="shownStep === 'terms'"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-4"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.terms') }}
				</h2>
				<p class="text-sm text-muted-foreground">{{ $t('transfer.page.termsBody') }}</p>
				<Button
					as-child
					variant="outline"
				>
					<NuxtLink to="/terms">{{ $t('transfer.page.readTerms') }}</NuxtLink>
				</Button>
			</section>

			<section
				v-else-if="shownStep === 'document'"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.document') }}
				</h2>
				<LoadingSpinner v-if="documentState === 'loading'" />
				<p
					v-else-if="documentState === 'missing'"
					class="text-sm text-muted-foreground"
				>
					{{ $t('transfer.page.documentMissing') }}
				</p>
				<div
					v-else-if="documentState === 'error'"
					class="flex flex-col items-start gap-3"
				>
					<p
						class="text-sm text-destructive"
						role="alert"
					>
						{{ documentError || $t('transfer.page.documentError') }}
					</p>
					<Button
						variant="outline"
						@click="application && loadDocument(application.id)"
					>
						{{ $t('transfer.page.retry') }}
					</Button>
				</div>
				<template v-else-if="record">
					<dl class="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
						<div class="flex flex-col gap-1">
							<dt class="text-muted-foreground">{{ $t('transfer.page.version') }}</dt>
							<dd class="font-medium text-foreground">{{ shownOr(record.version) }}</dd>
						</div>
						<div class="flex flex-col gap-1">
							<dt class="text-muted-foreground">{{ $t('transfer.page.createdAt') }}</dt>
							<dd class="font-medium text-foreground">
								{{ record.createdAt ? formatDate(record.createdAt) : $t('transfer.page.unavailable') }}
							</dd>
						</div>
						<div class="flex flex-col gap-1 sm:col-span-2 min-w-0">
							<dt class="text-muted-foreground">{{ $t('transfer.page.sha256') }}</dt>
							<dd class="font-mono text-xs text-foreground break-all">
								{{ shownOr(record.sha256) }}
							</dd>
						</div>
					</dl>
					<div
						v-if="record.content"
						class="flex flex-col gap-2"
					>
						<h3 class="text-sm font-semibold text-foreground">
							{{ $t('transfer.page.preview') }}
						</h3>
						<pre
							class="max-h-96 overflow-auto rounded-xl border border-border bg-muted/40 p-4 text-xs text-foreground whitespace-pre-wrap break-words"
						>{{ record.content }}</pre>
					</div>
					<p
						v-if="copyError"
						class="text-sm text-destructive"
						role="alert"
					>
						{{ copyError }}
					</p>
					<div class="flex flex-wrap gap-2">
						<Button
							variant="outline"
							:disabled="!record.content"
							@click="copyDocument"
						>
							{{ copied ? $t('transfer.page.copied') : $t('transfer.page.copy') }}
						</Button>
						<Button
							:disabled="!record.content"
							@click="downloadDocument"
						>
							{{ $t('transfer.page.download') }}
						</Button>
					</div>
				</template>
			</section>

			<section
				v-else-if="shownStep === 'github'"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.github') }}
				</h2>
				<p class="text-sm text-muted-foreground">{{ $t('transfer.page.githubBody') }}</p>
				<p
					v-if="repoName"
					class="text-xs font-mono text-foreground break-all"
				>
					{{ repoName }}
				</p>

				<div
					v-if="prState === 'permission'"
					class="rounded-xl border border-amber-500/40 bg-amber-500/5 p-4 flex flex-col items-start gap-3"
					role="status"
				>
					<p class="font-semibold text-foreground">
						{{ $t('transfer.page.permissionTitle') }}
					</p>
					<p class="text-sm text-muted-foreground">
						{{ $t('transfer.page.permissionBody') }}
					</p>
					<div class="flex flex-wrap gap-2">
						<Button
							v-if="installUrl"
							as-child
						>
							<a
								:href="installUrl"
								target="_blank"
								rel="noopener noreferrer"
							>
								{{ $t('transfer.page.install') }}
								<span class="sr-only">{{ $t('common.newTabGithub') }}</span>
							</a>
						</Button>
						<Button
							as-child
							variant="outline"
						>
							<a
								:href="manageUrl"
								target="_blank"
								rel="noopener noreferrer"
							>
								{{ $t('transfer.page.manage') }}
								<span class="sr-only">{{ $t('common.newTabGithub') }}</span>
							</a>
						</Button>
						<Button
							v-if="record?.content"
							variant="outline"
							@click="downloadDocument"
						>
							{{ $t('transfer.page.download') }}
						</Button>
					</div>
				</div>

				<dl
					v-if="pullRequest"
					class="grid grid-cols-1 gap-3 text-sm"
				>
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.prBranch') }}</dt>
						<dd class="font-mono text-xs text-foreground break-all">
							{{ shownOr(pullRequest.branch) }}
						</dd>
					</div>
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.prCommit') }}</dt>
						<dd class="font-mono text-xs text-foreground break-all">
							{{ shownOr(pullRequest.commit) }}
						</dd>
					</div>
					<div class="flex flex-col gap-1">
						<dt class="text-muted-foreground">{{ $t('transfer.page.prUrl') }}</dt>
						<dd class="text-foreground break-all">
							<a
								v-if="pullRequest.url"
								:href="pullRequest.url"
								target="_blank"
								rel="noopener noreferrer"
								class="text-primary hover:underline"
							>
								{{ pullRequest.url }}
								<span class="sr-only">{{ $t('common.newTab') }}</span>
							</a>
							<span v-else>{{ $t('transfer.page.unavailable') }}</span>
						</dd>
					</div>
				</dl>
				<p
					v-else-if="prState === 'success'"
					class="text-sm text-muted-foreground"
				>
					{{ $t('transfer.page.prEmpty') }}
				</p>

				<p
					v-if="prState === 'error'"
					class="text-sm text-destructive"
					role="alert"
				>
					{{ prError || $t('transfer.page.prError') }}
				</p>

				<div class="flex flex-wrap gap-2">
					<Button
						:disabled="prState === 'loading'"
						@click="createPr"
					>
						{{ prState === 'loading' ? $t('transfer.page.creatingPr') : $t('transfer.page.createPr') }}
					</Button>
					<Button
						v-if="prState === 'error'"
						variant="outline"
						@click="createPr"
					>
						{{ $t('transfer.page.retry') }}
					</Button>
				</div>
			</section>

			<section
				v-else-if="shownStep === 'finalization'"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-4"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.finalization') }}
				</h2>
				<p class="text-sm text-muted-foreground">{{ $t('transfer.page.finalBody') }}</p>
				<Button
					as-child
					variant="outline"
				>
					<NuxtLink to="/me?tab=transfers">{{ $t('transfer.page.openTransfers') }}</NuxtLink>
				</Button>
			</section>

			<section
				v-else
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-3"
			>
				<h2 class="text-lg font-semibold text-foreground">
					{{ $t('transfer.page.steps.completed') }}
				</h2>
				<p class="text-sm text-muted-foreground">
					{{ stage === 'adopted' ? $t('transfer.page.completedBody') : $t('transfer.page.notAdopted') }}
				</p>
			</section>
		</template>
	</div>
</template>
