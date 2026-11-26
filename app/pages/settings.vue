<script setup lang="ts">
import { Button } from '~/widgets/ui/button'
import { ThemeEnum } from '~/types/settings'

const { t, locale } = useI18n()
const { user } = useAuth()
const { theme, saving, error, saved, setTheme, setLocalePreference } =
	usePreferences()
const githubAppSlug = useRuntimeConfig().public.githubAppSlug as string

useHead({ title: computed(() => t('settings.title')) })

const themes = [ThemeEnum.LIGHT, ThemeEnum.DARK, ThemeEnum.SYSTEM] as const
</script>

<template>
	<div class="max-w-2xl mx-auto px-4 md:px-8 py-10 flex flex-col gap-6">
		<div class="flex flex-col gap-2">
			<h1 class="text-2xl font-bold text-foreground">{{ $t('settings.title') }}</h1>
			<p class="text-sm text-muted-foreground">{{ $t('settings.intro') }}</p>
		</div>

		<p
			v-if="saving || saved || error"
			class="text-sm"
			:class="error ? 'text-destructive' : 'text-muted-foreground'"
			role="status"
		>
			{{ error || (saving ? $t('settings.saving') : $t('settings.saved')) }}
		</p>

		<section class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4">
			<h2 class="text-lg font-semibold text-foreground">{{ $t('settings.account') }}</h2>
			<div
				v-if="user"
				class="flex items-center gap-4"
			>
				<img
					v-if="user.avatarUrl"
					:src="user.avatarUrl"
					alt=""
					class="w-12 h-12 rounded-full border border-border object-cover"
				/>
				<div class="flex flex-col gap-1 min-w-0">
					<p class="font-medium text-foreground">
						{{ user.login ? '@' + user.login : $t('settings.noLogin') }}
					</p>
					<p class="text-sm text-muted-foreground truncate">
						{{ user.email || $t('settings.noEmail') }}
					</p>
				</div>
			</div>
			<div
				v-else
				class="flex flex-col items-start gap-3"
			>
				<p class="text-sm text-muted-foreground">{{ $t('settings.accountGuest') }}</p>
				<Button as-child>
					<NuxtLink to="/login">{{ $t('common.login') }}</NuxtLink>
				</Button>
			</div>
		</section>

		<section class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2
					id="settings-language"
					class="text-lg font-semibold text-foreground"
				>
					{{ $t('settings.language') }}
				</h2>
				<p class="text-sm text-muted-foreground">{{ $t('settings.languageHint') }}</p>
			</div>
			<div
				class="flex flex-wrap gap-2"
				role="radiogroup"
				aria-labelledby="settings-language"
			>
				<button
					type="button"
					class="px-3 py-2 text-sm font-medium rounded-md border"
					:class="
						locale === 'uk'
							? 'bg-accent text-foreground border-border'
							: 'text-muted-foreground border-border'
					"
					role="radio"
					:aria-checked="locale === 'uk'"
					:disabled="saving"
					@click="setLocalePreference('uk')"
				>
					{{ $t('settings.ukrainian') }}
				</button>
				<button
					type="button"
					class="px-3 py-2 text-sm font-medium rounded-md border"
					:class="
						locale === 'en'
							? 'bg-accent text-foreground border-border'
							: 'text-muted-foreground border-border'
					"
					role="radio"
					:aria-checked="locale === 'en'"
					:disabled="saving"
					@click="setLocalePreference('en')"
				>
					{{ $t('settings.english') }}
				</button>
			</div>
		</section>

		<section class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2
					id="settings-appearance"
					class="text-lg font-semibold text-foreground"
				>
					{{ $t('settings.appearance') }}
				</h2>
				<p class="text-sm text-muted-foreground">{{ $t('settings.appearanceHint') }}</p>
			</div>
			<div
				class="flex flex-wrap gap-2"
				role="radiogroup"
				aria-labelledby="settings-appearance"
			>
				<button
					v-for="option in themes"
					:key="option"
					type="button"
					class="px-3 py-2 text-sm font-medium rounded-md border"
					:class="
						theme === option
							? 'bg-accent text-foreground border-border'
							: 'text-muted-foreground border-border'
					"
					role="radio"
					:aria-checked="theme === option"
					:disabled="saving"
					@click="setTheme(option)"
				>
					{{ $t(`settings.theme.${option}`) }}
				</button>
			</div>
		</section>

		<section class="bg-card border border-border rounded-2xl p-5 md:p-6 flex flex-col gap-4">
			<div class="flex flex-col gap-1">
				<h2 class="text-lg font-semibold text-foreground">{{ $t('settings.github') }}</h2>
				<p class="text-sm text-muted-foreground">{{ $t('settings.githubHint') }}</p>
			</div>
			<template v-if="user">
				<p class="text-sm text-foreground">
					{{ user.login ? '@' + user.login : $t('settings.githubMissing') }}
				</p>
				<div class="flex flex-wrap gap-2">
					<Button
						v-if="user.login"
						as-child
						variant="outline"
					>
						<a
							:href="`https://github.com/${user.login}`"
							target="_blank"
							rel="noopener noreferrer"
						>
							{{ $t('settings.openGithub') }}
							<span class="sr-only">{{ $t('common.newTab') }}</span>
						</a>
					</Button>
					<Button
						v-if="githubAppSlug"
						as-child
					>
						<a
							:href="`https://github.com/apps/${githubAppSlug}/installations/new`"
							target="_blank"
							rel="noopener noreferrer"
						>
							{{ $t('settings.installApp') }}
							<span class="sr-only">{{ $t('common.newTabGithub') }}</span>
						</a>
					</Button>
				</div>
			</template>
			<Button
				v-else
				as-child
				class="self-start"
			>
				<NuxtLink to="/login">{{ $t('common.login') }}</NuxtLink>
			</Button>
		</section>
	</div>
</template>
