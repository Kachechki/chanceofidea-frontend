<script setup lang="ts">
import { watch } from 'vue'
import { Button } from '~/widgets/ui/button'
import LoadingSpinner from '~/components/LoadingSpinner.vue'
import { errorMessage } from '~/lib/errors'

const { t } = useI18n()
const { user } = useAuth()
const { items, loading, error, fetchAll, markRead, markAllRead } =
	useNotifications()

useHead({ title: computed(() => t('notifications.title')) })

const pendingId = ref('')
const clearing = ref(false)
const actionError = ref('')

watch(
	() => user.value?.id,
	(id) => {
		actionError.value = ''
		if (id) fetchAll()
	},
	{ immediate: true },
)

const readOne = async (id: string) => {
	if (pendingId.value || clearing.value) return
	pendingId.value = id
	actionError.value = ''
	try {
		await markRead(id)
	} catch (err) {
		actionError.value = errorMessage(err, t('notifications.readError'))
	} finally {
		pendingId.value = ''
	}
}

const readAll = async () => {
	if (pendingId.value || clearing.value || !items.value.length) return
	clearing.value = true
	actionError.value = ''
	try {
		await markAllRead()
	} catch (err) {
		actionError.value = errorMessage(err, t('notifications.readAllError'))
	} finally {
		clearing.value = false
	}
}
</script>

<template>
	<div class="max-w-2xl mx-auto px-4 md:px-8 py-10 flex flex-col gap-6">
		<div class="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
			<div class="flex flex-col gap-2">
				<h1 class="text-2xl font-bold text-foreground">
					{{ $t('notifications.title') }}
				</h1>
				<p class="text-sm text-muted-foreground">{{ $t('notifications.intro') }}</p>
			</div>
			<Button
				v-if="user && items.length"
				variant="outline"
				:disabled="clearing || !!pendingId"
				@click="readAll"
			>
				{{ $t('notifications.markAllRead') }}
			</Button>
		</div>

		<p
			v-if="actionError"
			class="text-sm text-destructive"
			role="alert"
		>
			{{ actionError }}
		</p>

		<section
			v-if="!user"
			class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-3"
		>
			<p class="text-sm text-muted-foreground">{{ $t('notifications.guest') }}</p>
			<Button as-child>
				<NuxtLink to="/login">{{ $t('common.login') }}</NuxtLink>
			</Button>
		</section>

		<LoadingSpinner v-else-if="loading && !items.length" />

		<section
			v-else-if="error"
			class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col items-start gap-3"
		>
			<p
				class="text-sm text-destructive"
				role="alert"
			>
				{{ error }}
			</p>
			<Button
				variant="outline"
				@click="fetchAll"
			>
				{{ $t('notifications.retry') }}
			</Button>
		</section>

		<p
			v-else-if="!items.length"
			class="text-sm text-muted-foreground"
		>
			{{ $t('notifications.empty') }}
		</p>

		<ul
			v-else
			class="flex flex-col gap-3"
		>
			<li
				v-for="item in items"
				:key="item.id"
				class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-3"
			>
				<div class="flex flex-col gap-1">
					<h2 class="text-base font-semibold text-foreground">{{ item.topic }}</h2>
					<p class="text-sm text-muted-foreground whitespace-pre-wrap">{{ item.body }}</p>
				</div>
				<Button
					variant="outline"
					class="self-start"
					:disabled="clearing || pendingId === item.id"
					@click="readOne(item.id)"
				>
					{{ $t('notifications.markRead') }}
				</Button>
			</li>
		</ul>
	</div>
</template>
