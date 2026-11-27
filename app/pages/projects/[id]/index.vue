<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { Button } from '~/widgets/ui/button'
import { Card, CardContent } from '~/widgets/ui/card'
import {
	ExternalLink,
	Folder,
	Clock,
	Tag,
	Sprout,
	HeartHandshake,
	Pencil,
	Bookmark,
	Flag,
} from '@lucide/vue'
import { useProjectsStore } from '~/stores/projectsStore'
import { useRequestsStore } from '~/stores/useRequestsStore'
import { useBookmarksStore } from '~/stores/bookmarksStore'
import AdoptionModal from '~/components/modals/AdoptionModal.vue'
import ReportModal from '~/components/modals/ReportModal.vue'
import { projectReportBody, reportErrorMessage, submitProjectReport } from '~/lib/report'
import type { ReportReason } from '~/types/report'
import { getProjectFullName, getProjectRepoUrl } from '~/lib/project'
import { ProjectStatusEnum } from '~/types/project'
import { projectBanner } from '~/lib/transfer'
import { ApplicationStatusEnum } from '~/types/application'

const projectsStore = useProjectsStore()
const requestsStore = useRequestsStore()
const submitting = ref(false)
const submitError = ref('')
const { user } = useAuth()
const { t, locale } = useI18n()
const route = useRoute()
const error = ref('')
const loading = ref(true)
const showAdoption = ref(false)
const showReport = ref(false)
const reportSubmitting = ref(false)
const reportError = ref('')
const project = computed(() => projectsStore.currentProject)

const bookmarks = useBookmarksStore()
const isBookmarked = computed(
	() => !!project.value && bookmarks.isBookmarked(project.value.id)
)

// signed-out users are sent to log in instead
const onBookmark = () => {
	if (project.value && !bookmarks.toggle(project.value)) navigateTo('/login')
}


useHead({
	title: computed(() => project.value?.title ?? t('project.fallbackTitle')),
})

// load my applications so the button can show whether I already applied
watch(
	() => user.value?.id,
	(id) => {
		if (id) requestsStore.fetchOutgoing()
	},
	{ immediate: true }
)

const isOwner = computed(
	() => !!user.value && project.value?.owner?.id === user.value.id
)

const myApplication = computed(() =>
	project.value ? requestsStore.activeForProject(project.value.id) : undefined
)

// the owner needs the applications on this project to know who is taking it over
watch(isOwner, (owner) => {
	if (owner) requestsStore.fetchIncoming()
})

// the accepted application for this project, from the owner's or the applicant's side
const acceptedApplication = computed(() => {
	if (!project.value) return undefined
	if (isOwner.value) {
		return requestsStore.incoming.find(
			(a) =>
				a.project?.id === project.value?.id &&
				a.status === ApplicationStatusEnum.ACCEPTED
		)
	}
	return myApplication.value?.status === ApplicationStatusEnum.ACCEPTED
		? myApplication.value
		: undefined
})

// the applicant's latest rejected request, shown only when they have no active one
const lastRejected = computed(() => {
	if (!project.value || myApplication.value) return undefined
	return requestsStore.outgoing.find(
		(a) =>
			a.project?.id === project.value?.id &&
			a.status === ApplicationStatusEnum.REJECTED
	)
})

const banner = computed(() =>
	project.value
		? projectBanner(project.value, {
				isOwner: isOwner.value,
				accepted: acceptedApplication.value,
				lastRejected: lastRejected.value,
			})
		: null
)

const transferRecordId = computed(
	() => acceptedApplication.value?.id || lastRejected.value?.id || '',
)

// what the Apply button shows for the current viewer
const applyState = computed(() => {
	if (!user.value)
		return { label: t('project.apply.login'), canApply: true }
	if (isOwner.value) return { label: t('project.apply.own'), canApply: false }
	if (project.value?.status !== ProjectStatusEnum.PUBLISHED) {
		return { label: t('project.apply.closed'), canApply: false }
	}
	if (myApplication.value) {
		const label =
			myApplication.value.status === ApplicationStatusEnum.ACCEPTED
				? t('project.apply.accepted')
				: t('project.apply.pending')
		return { label, canApply: false }
	}
	return { label: t('project.apply.request'), canApply: true }
})

const onReportClick = () => {
	if (!user.value) return navigateTo('/login')
	reportError.value = ''
	showReport.value = true
}

const onSubmitReport = async (form: { reason: ReportReason; description: string }) => {
	if (!project.value) return
	reportSubmitting.value = true
	reportError.value = ''
	try {
		await submitProjectReport(
			projectReportBody(form.reason, form.description, project.value.id)
		)
		showReport.value = false
	} catch (err) {
		reportError.value = reportErrorMessage(err)
	} finally {
		reportSubmitting.value = false
	}
}

const onApplyClick = () => {
	if (!user.value) return navigateTo('/login')
	if (applyState.value.canApply) {
		submitError.value = ''
		showAdoption.value = true
	}
}

// the modal emits the raw form values. Map them to the backend DTO and send.
const onSubmitApplication = async (form: {
	whyMe: string
	actionPlan: string
	portfolioUrl: string
	acceptTerms: boolean
}) => {
	if (!project.value) return
	submitting.value = true
	submitError.value = ''
	try {
		await requestsStore.apply({
			projectId: project.value.id,
			whyMe: form.whyMe.trim(),
			plan: form.actionPlan.trim(),
			portfolioUrl: form.portfolioUrl.trim() || undefined,
		})
		showAdoption.value = false
	} catch (err) {
		submitError.value = requestsStore.error ?? t('errors.sendApplication')
	} finally {
		submitting.value = false
	}
}

const fullName = computed(() =>
	project.value ? getProjectFullName(project.value) : ''
)
const repoUrl = computed(() =>
	project.value ? getProjectRepoUrl(project.value) : '#'
)
const readinessPercent = computed(() =>
	Math.round((project.value?.readiness ?? 0) * 100)
)

const readinessLabel = computed(() => {
	const value = readinessPercent.value
	if (value >= 100) return t('status.readiness.ready')
	if (value >= 60) return t('status.readiness.nearly')
	if (value >= 25) return t('status.readiness.progress')
	return t('status.readiness.early')
})

const statusStyle = computed(() => {
	switch (project.value?.status) {
		case ProjectStatusEnum.PUBLISHED:
			return { dot: 'bg-emerald-500', label: t('status.project.PUBLISHED') }
		case ProjectStatusEnum.TRANSFERRING:
			return { dot: 'bg-amber-400', label: t('status.project.TRANSFERRING') }
		case ProjectStatusEnum.ADOPTED:
			return { dot: 'bg-blue-500', label: t('status.project.ADOPTED') }
		case ProjectStatusEnum.DRAFT:
			return { dot: 'bg-gray-500', label: t('status.project.DRAFT') }
		default:
			return { dot: 'bg-emerald-500', label: project.value?.status ?? '' }
	}
})

const createdDate = computed(() => {
	if (!project.value?.createdAt) return ''
	return new Date(project.value.createdAt).toLocaleDateString(
		locale.value === 'uk' ? 'uk-UA' : 'en-US',
		{
			year: 'numeric',
			month: 'short',
			day: 'numeric',
		},
	)
})

onMounted(async () => {
	const id = String(route.params.id ?? '')
	if (!id) {
		error.value = t('project.missingId')
		loading.value = false
		return
	}
	const returned = await projectsStore.fetchProjectById(id)
	if (returned) bookmarks.refresh(returned)
	if (returned == null) error.value = t('project.notFound')
	loading.value = false
})
</script>

<template>
	<LoadingSpinner v-if="loading" />

	<div
		v-else-if="error || !project"
		class="w-full flex flex-col items-center justify-center py-32 gap-4"
	>
		<p class="text-sm text-center text-destructive">
			{{ error || $t('project.notFound') }}
		</p>
		<Button as-child variant="outline">
			<NuxtLink to="/projects">{{ $t('project.backToCatalog') }}</NuxtLink>
		</Button>
	</div>

	<div
		v-else
		class="max-w-7xl mx-auto px-4 md:px-8 py-10 flex flex-col gap-8"
	>
		<!-- HERO -->
		<section
			class="relative overflow-hidden bg-card border border-border rounded-2xl p-5 md:p-8 shadow-sm"
		>
			<div
				class="pointer-events-none absolute -top-24 -right-24 w-72 h-72 rounded-full bg-primary/20 blur-3xl"
			/>

			<div
				class="relative flex flex-col lg:flex-row lg:items-center justify-between gap-8"
			>
				<div class="flex flex-col gap-4 min-w-0">
					<div class="flex flex-wrap items-center gap-3">
						<span
							class="inline-flex items-center gap-2 px-3 py-1 text-xs font-semibold rounded-full bg-muted text-foreground"
						>
							<span :class="['w-2 h-2 rounded-full', statusStyle.dot]" />
							{{ statusStyle.label }}
						</span>
					</div>

					<h1
						class="text-3xl md:text-4xl font-bold text-foreground tracking-tight break-words"
					>
						{{ project.title }}
					</h1>

					<p class="text-sm font-mono text-muted-foreground break-all">
						{{ fullName }}
					</p>
				</div>

				<div class="flex flex-wrap items-center gap-3 shrink-0">
					<Button
						variant="outline"
						class="gap-2"
						:aria-pressed="isBookmarked"
						@click="onBookmark"
					>
						<Bookmark
							class="w-4 h-4"
							aria-hidden="true"
							:class="{ 'fill-current text-primary': isBookmarked }"
						/>
						{{ isBookmarked ? $t('project.bookmarked') : $t('project.bookmark') }}
					</Button>
					<Button
						variant="outline"
						class="gap-2"
						@click="onReportClick"
					>
						<Flag class="w-4 h-4" aria-hidden="true" />
						{{ $t('project.report') }}
					</Button>
					<Button
						variant="outline"
						class="gap-2"
						:disabled="!applyState.canApply"
						@click="onApplyClick"
					>
						<HeartHandshake class="w-4 h-4" />
						{{ applyState.label }}
					</Button>
					<Button
						v-if="isOwner"
						as-child
						variant="outline"
						class="gap-2"
					>
						<NuxtLink :to="`/projects/${project.id}/edit`">
							<Pencil class="w-4 h-4" aria-hidden="true" />
							{{ $t('project.edit') }}
						</NuxtLink>
					</Button>
					<Button as-child class="gap-2">
						<a
							:href="repoUrl"
							target="_blank"
							rel="noopener noreferrer"
						>
							<ExternalLink class="w-4 h-4" aria-hidden="true" />
							{{ $t('project.openRepo') }}
							<span class="sr-only">{{ $t('common.newTab') }}</span>
						</a>
					</Button>
				</div>
			</div>
		</section>

		<div
			v-if="banner"
			class="flex flex-col items-start gap-3"
		>
			<StatusBanner
				:variant="banner.variant"
				:title="banner.title"
				:steps="banner.steps"
			/>
			<NuxtLink
				v-if="transferRecordId"
				:to="`/transfer/${transferRecordId}`"
				class="text-sm font-medium text-primary hover:underline"
			>
				{{ $t('transfer.page.open') }}
			</NuxtLink>
		</div>

		<!-- BODY -->
		<div class="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
			<!-- MAIN COLUMN -->
			<div class="lg:col-span-2 flex flex-col gap-6">
				<Card class="rounded-2xl p-0">
					<CardContent class="p-5 md:p-8 flex flex-col gap-4">
						<h2 class="text-lg font-semibold text-foreground">{{ $t('project.about') }}</h2>
						<p
							class="text-muted-foreground leading-relaxed whitespace-pre-line"
						>
							{{ project.description }}
						</p>
					</CardContent>
				</Card>

				<Card class="rounded-2xl p-0">
					<CardContent class="p-5 md:p-8 flex flex-col gap-4">
						<h2
							class="flex items-center gap-2 text-lg font-semibold text-foreground"
						>
							<Tag class="w-4 h-4 text-muted-foreground" /> {{ $t('project.tags') }}
						</h2>
						<div
							v-if="project.tags?.length"
							class="flex flex-wrap gap-2"
						>
							<span
								v-for="tag in project.tags"
								:key="tag.id"
								class="px-3 py-1.5 text-xs font-medium bg-accent text-accent-foreground rounded-md border border-border"
							>
								#{{ tag.name }}
							</span>
						</div>
						<p
							v-else
							class="text-sm text-muted-foreground"
						>
							{{ $t('project.noTags') }}
						</p>
					</CardContent>
				</Card>
			</div>

			<!-- SIDEBAR -->
			<aside class="flex flex-col gap-6">
				<Card class="rounded-2xl p-0">
					<CardContent class="p-6 flex flex-col gap-5">
						<div class="flex items-center justify-between">
							<h2 class="text-lg font-semibold text-foreground">{{ $t('project.readiness') }}</h2>
							<span class="text-xs font-medium text-muted-foreground">
								{{ readinessLabel }}
							</span>
						</div>

						<div class="flex items-end gap-2">
							<span class="text-5xl font-bold text-foreground tabular-nums">
								{{ readinessPercent }}
							</span>
							<span class="text-xl font-semibold text-muted-foreground pb-1"
								>%</span
							>
						</div>

						<div class="h-3 w-full rounded-full bg-muted overflow-hidden">
							<div
								class="h-full rounded-full bg-gradient-to-r from-primary to-emerald-500 transition-all duration-700"
								:style="{ width: `${readinessPercent}%` }"
							/>
						</div>
					</CardContent>
				</Card>

				<Card class="rounded-2xl p-0">
					<CardContent class="p-6 flex flex-col gap-4">
						<h2 class="text-lg font-semibold text-foreground">{{ $t('project.details') }}</h2>
						<dl class="flex flex-col gap-3 text-sm">
							<div class="flex items-center justify-between gap-4">
								<dt class="flex items-center gap-2 text-muted-foreground">
									<Sprout class="w-4 h-4" /> {{ $t('project.status') }}
								</dt>
								<dd class="font-medium text-foreground">
									{{ statusStyle.label }}
								</dd>
							</div>
							<div class="flex items-center justify-between gap-4">
								<dt class="flex items-center gap-2 text-muted-foreground">
									<Folder class="w-4 h-4" /> {{ $t('project.category') }}
								</dt>
								<dd class="font-medium text-foreground">
									{{ project.category?.name ?? '—' }}
								</dd>
							</div>
							<div class="flex items-center justify-between gap-4">
								<dt class="flex items-center gap-2 text-muted-foreground">
									<Clock class="w-4 h-4" /> {{ $t('project.created') }}
								</dt>
								<dd class="font-medium text-foreground">
									{{ createdDate || '—' }}
								</dd>
							</div>
						</dl>
					</CardContent>
				</Card>

				<Card class="rounded-2xl p-0">
					<CardContent class="p-6 flex flex-col gap-4">
						<h2 class="text-lg font-semibold text-foreground">{{ $t('project.owner') }}</h2>
						<div class="flex items-center gap-3 min-w-0">
							<img
								v-if="project.owner?.avatarUrl"
								:src="project.owner.avatarUrl"
								alt=""
								class="w-12 h-12 rounded-full border border-border object-cover bg-secondary shrink-0"
							/>
							<div
								v-else
								class="w-12 h-12 rounded-full bg-secondary shrink-0"
							/>
							<div class="flex flex-col min-w-0">
								<span class="font-semibold text-foreground truncate">
									@{{ project.owner?.login ?? $t('common.unknown') }}
								</span>
								<span
									v-if="project.owner?.bio"
									class="text-xs text-muted-foreground line-clamp-2"
								>
									{{ project.owner.bio }}
								</span>
							</div>
						</div>
					</CardContent>
				</Card>

				<Card class="rounded-2xl p-0">
					<CardContent class="p-6 flex flex-col gap-4">
						<h2 class="text-lg font-semibold text-foreground">{{ $t('project.repository') }}</h2>
						<p class="text-sm font-mono text-muted-foreground break-all">
							{{ fullName }}
						</p>
						<Button
							as-child
							variant="outline"
							class="w-full gap-2"
						>
							<a
								:href="repoUrl"
								target="_blank"
								rel="noopener noreferrer"
							>
								<ExternalLink class="w-4 h-4" aria-hidden="true" />
								{{ $t('project.viewGithub') }}
								<span class="sr-only">{{ $t('common.newTab') }}</span>
							</a>
						</Button>
					</CardContent>
				</Card>
			</aside>

			<ReportModal
				v-if="project"
				:is-open="showReport"
				:subject="project.title"
				:is-loading="reportSubmitting"
				:error="reportError"
				@close="showReport = false"
				@submit="onSubmitReport"
			/>

			<AdoptionModal
				v-if="project"
				:is-open="showAdoption"
				:is-loading="submitting"
				:error="submitError"
				@close="showAdoption = false"
				@submit="onSubmitApplication"
			/>
		</div>
	</div>
</template>
