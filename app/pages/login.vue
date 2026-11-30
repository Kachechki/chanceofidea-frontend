<script setup lang="ts">
import { Button } from '~/widgets/ui/button'
import {
	Card,
	CardContent,
	CardDescription,
	CardHeader,
	CardTitle,
} from '~/widgets/ui/card'
import GithubLoginButton from '~/components/GithubLoginButton.vue'

const { t } = useI18n()
const { login } = useAuth()
useHead({ title: computed(() => t('auth.loginTitle')) })

/*
import { Input } from '~/components/ui/input'
import { errorMessage } from '~/lib/errors'

const RESEND_COOLDOWN_MS = 30_000
const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const { user, fetchMe } = useAuth()

const step = ref<'email' | 'code' | 'github'>('email')
const email = ref('')
const code = ref('')
const loading = ref(false)
const error = ref('')
const resendAt = ref(0)
const now = ref(Date.now())

let timer: ReturnType<typeof setInterval> | undefined

const cooldown = computed(() => Math.max(0, Math.ceil((resendAt.value - now.value) / 1000)))

onMounted(() => {
	timer = setInterval(() => {
		now.value = Date.now()
	}, 1000)
})

onUnmounted(() => {
	if (timer) clearInterval(timer)
})

watch(code, (value) => {
	const next = value.replace(/\D/g, '').slice(0, 6)
	if (next !== value) code.value = next
})

const mapError = (err: unknown, fallback: string) => {
	const raw = errorMessage(err, '')
	if (raw === 'The code has expired') return t('auth.codeExpired')
	if (raw === 'The code is incorrect') return t('auth.codeIncorrect')
	if (/email/i.test(raw)) return t('auth.emailInvalid')
	const status = (err as { statusCode?: number; status?: number }).statusCode
		?? (err as { status?: number }).status
	if (!status) return t('auth.network')
	return fallback
}

const sendCode = async () => {
	error.value = ''
	const address = email.value.trim()
	if (!emailPattern.test(address)) {
		error.value = t('auth.emailInvalid')
		return
	}
	loading.value = true
	try {
		await $fetch('/api/auth/email/start', { method: 'POST', body: { email: address } })
		email.value = address
		code.value = ''
		step.value = 'code'
		resendAt.value = Date.now() + RESEND_COOLDOWN_MS
	} catch (err) {
		error.value = mapError(err, t('auth.sendFailed'))
	} finally {
		loading.value = false
	}
}

const verify = async () => {
	error.value = ''
	if (code.value.length !== 6) return
	loading.value = true
	try {
		await $fetch('/api/auth/email/finish', {
			method: 'POST',
			body: { email: email.value, code: code.value },
		})
		await fetchMe()
		if (!user.value?.login) {
			step.value = 'github'
			return
		}
		await navigateTo('/')
	} catch (err) {
		error.value = mapError(err, t('auth.verifyFailed'))
	} finally {
		loading.value = false
	}
}

const changeEmail = () => {
	step.value = 'email'
	code.value = ''
	error.value = ''
}
*/
</script>

<template>
	<div class="max-w-md mx-auto px-4 md:px-8 py-16">
		<Card class="rounded-2xl">
			<CardHeader class="text-center">
				<CardTitle class="text-2xl">
					<!-- {{ step === 'github' ? $t('auth.linkTitle') : $t('auth.loginTitle') }} -->
					{{ $t('auth.loginTitle') }}
				</CardTitle>
				<CardDescription>
					<!-- {{ step === 'github' ? $t('auth.linkBody') : $t('auth.continue') }} -->
					{{ $t('auth.continue') }}
				</CardDescription>
			</CardHeader>
			<CardContent class="flex flex-col">
				<!--
				<form
					v-if="step === 'email'"
					class="flex flex-col gap-4"
					novalidate
					@submit.prevent="sendCode"
				>
					<div class="flex flex-col gap-1.5">
						<label for="email" class="text-sm font-medium text-foreground">{{ $t('auth.email') }}</label>
						<Input
							id="email"
							v-model="email"
							type="email"
							autocomplete="email"
							:placeholder="$t('auth.emailPlaceholder')"
							:aria-invalid="Boolean(error)"
							:disabled="loading"
							required
						/>
					</div>
					<p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
					<Button type="submit" class="w-full" :disabled="loading">
						{{ loading ? $t('auth.sending') : $t('auth.continueEmail') }}
					</Button>
				</form>

				<form
					v-else-if="step === 'code'"
					class="flex flex-col gap-4"
					novalidate
					@submit.prevent="verify"
				>
					<p class="text-sm text-muted-foreground text-center">
						{{ $t('auth.codeSent', { email }) }}
					</p>
					<div class="flex flex-col gap-1.5">
						<label for="code" class="text-sm font-medium text-foreground">{{ $t('auth.codeLabel') }}</label>
						<Input
							id="code"
							v-model="code"
							type="text"
							inputmode="numeric"
							autocomplete="one-time-code"
							maxlength="6"
							:placeholder="$t('auth.codePlaceholder')"
							:aria-invalid="Boolean(error)"
							:disabled="loading"
							class="text-center tracking-[0.4em] font-mono text-lg"
							required
						/>
					</div>
					<p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>
					<Button type="submit" class="w-full" :disabled="loading || code.length !== 6">
						{{ loading ? $t('auth.verifying') : $t('auth.verify') }}
					</Button>
					<div class="flex items-center justify-between gap-3 text-sm">
						<button type="button" class="text-muted-foreground underline" @click="changeEmail">
							{{ $t('auth.changeEmail') }}
						</button>
						<button
							type="button"
							class="text-foreground underline disabled:no-underline disabled:text-muted-foreground"
							:disabled="loading || cooldown > 0"
							@click="sendCode"
						>
							{{ cooldown > 0 ? $t('auth.resendIn', { seconds: cooldown }) : $t('auth.resend') }}
						</button>
					</div>
				</form>

				<div v-else class="flex flex-col gap-4">
					<GithubConnection />
					<Button class="w-full" variant="outline" @click="navigateTo('/')">{{ $t('auth.linkContinue') }}</Button>
				</div>

				<div class="flex items-center gap-3 text-xs text-muted-foreground">
					<div class="flex-1 h-px bg-border" />
					{{ $t('common.or') }}
					<div class="flex-1 h-px bg-border" />
				</div>
				-->

				<div class="flex justify-center pt-2 pb-2">
					<GithubLoginButton class="w-full justify-center" />
				</div>

				<p class="text-xs text-muted-foreground text-center pb-8">
					{{ $t('auth.noAccountRhetorical') }}
					<button
						type="button"
						class="underline font-medium text-foreground hover:opacity-80"
						@click="login()"
					>
						{{ $t('auth.signupTitleRhetorical') }}
					</button>
				</p>

				<p class="text-xs text-muted-foreground text-center">
					{{ $t('auth.legalPrefix') }}
					<NuxtLink
						to="/terms"
						class="underline hover:text-foreground"
						>{{ $t('layout.footer.terms') }}</NuxtLink
					>
					{{ $t('auth.legalAnd') }}
					<NuxtLink
						to="/privacy"
						class="underline hover:text-foreground"
						>{{ $t('layout.footer.privacy') }}</NuxtLink
					>.
				</p>
			</CardContent>
		</Card>
	</div>
</template>
