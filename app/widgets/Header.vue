<script setup lang="ts">
import { ref, watch } from 'vue'
import { Button } from '~/widgets/ui/button'
import { Bell, Lightbulb, Menu, Monitor, Moon, Sun, X } from '@lucide/vue'
import { ThemeEnum } from '~/types/settings'

const { user, logout } = useAuth()
const route = useRoute()
const { locale } = useI18n()
const { theme, saving, setTheme, setLocalePreference } = usePreferences()
const {
	items: notifications,
	fetchAll: fetchNotifications,
	clear: clearNotifications,
} = useNotifications()

const themes = [
	{ value: ThemeEnum.LIGHT, icon: Sun },
	{ value: ThemeEnum.DARK, icon: Moon },
	{ value: ThemeEnum.SYSTEM, icon: Monitor },
] as const

const menuOpen = ref(false)

// close the mobile menu after navigating
watch(
	() => route.fullPath,
	() => {
		menuOpen.value = false
	},
)

watch(
	() => user.value?.id,
	(id) => {
		if (id) fetchNotifications()
		else clearNotifications()
	},
	{ immediate: true },
)
</script>

<template>
	<header class="bg-background border-b border-border">
		<div class="flex items-center justify-between gap-4 px-4 md:px-8 py-4">
			<nav
				:aria-label="$t('layout.header.navMain')"
				class="flex items-center gap-3 min-w-0"
			>
				<NuxtLink
					to="/"
					class="flex items-center gap-2 rounded-sm"
				>
					<Lightbulb
						style="stroke-width: 2px !important"
						class="w-[22px] h-[22px] text-primary shrink-0"
						aria-hidden="true"
					/>
					<span class="text-lg font-bold text-foreground whitespace-nowrap">
						{{ $t('layout.header.brand') }}
					</span>
				</NuxtLink>

				<Button
					variant="ghost"
					as-child
					class="hidden md:inline-flex"
				>
					<NuxtLink to="/projects">{{ $t('layout.header.catalog') }}</NuxtLink>
				</Button>
			</nav>

			<div class="hidden md:flex items-center gap-3 shrink-0">
				<div
					class="flex items-center gap-0.5"
					role="radiogroup"
					:aria-label="$t('layout.header.theme')"
				>
					<button
						v-for="option in themes"
						:key="option.value"
						type="button"
						class="p-1.5 rounded-md"
						:class="
							theme === option.value
								? 'bg-accent text-foreground'
								: 'text-muted-foreground hover:text-foreground'
						"
						role="radio"
						:aria-checked="theme === option.value"
						:aria-label="$t(`settings.theme.${option.value}`)"
						:disabled="saving"
						@click="setTheme(option.value)"
					>
						<component
							:is="option.icon"
							class="w-4 h-4"
							aria-hidden="true"
						/>
					</button>
				</div>
				<div
					class="flex items-center gap-1"
					role="group"
					:aria-label="$t('layout.header.language')"
				>
					<button
						type="button"
						class="px-2 py-1 text-xs font-medium rounded-md"
						:class="
							locale === 'en'
								? 'bg-accent text-foreground'
								: 'text-muted-foreground'
						"
						:aria-pressed="locale === 'en'"
						@click="setLocalePreference('en')"
					>
						EN
					</button>
					<button
						type="button"
						class="px-2 py-1 text-xs font-medium rounded-md"
						:class="
							locale === 'uk'
								? 'bg-accent text-foreground'
								: 'text-muted-foreground'
						"
						:aria-pressed="locale === 'uk'"
						@click="setLocalePreference('uk')"
					>
						UK
					</button>
				</div>
				<NuxtLink
					v-if="user"
					to="/notifications"
					class="relative p-1.5 rounded-md text-foreground hover:bg-accent"
					:aria-label="
						notifications.length
							? $t('notifications.openUnread', {
									count: notifications.length,
								})
							: $t('notifications.open')
					"
				>
					<Bell
						class="w-4 h-4"
						aria-hidden="true"
					/>
					<span
						v-if="notifications.length"
						class="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-medium leading-4 text-center"
					>
						{{
							notifications.length > 99
								? '99+'
								: notifications.length
						}}
					</span>
				</NuxtLink>
				<Button
					as-child
					variant="ghost"
				>
					<NuxtLink to="/settings">{{ $t('layout.header.settings') }}</NuxtLink>
				</Button>
				<Button
					as-child
					class="bg-primary text-primary-foreground hover:bg-primary/90"
				>
					<NuxtLink to="/projects/create">{{
						$t('layout.header.publish')
					}}</NuxtLink>
				</Button>
				<template v-if="user">
					<NuxtLink
						to="/me"
						class="rounded-full"
						:aria-label="$t('layout.header.profile', { login: user.login })"
					>
						<img
							:src="user.avatarUrl"
							alt=""
							class="w-8 h-8 rounded-full border border-border object-cover"
						/>
					</NuxtLink>
					<Button
						variant="outline"
						class="border-input text-foreground hover:bg-accent hover:text-accent-foreground"
						@click="logout"
					>
						{{ $t('layout.header.logout') }}
					</Button>
				</template>
				<Button
					v-else
					as-child
					variant="outline"
					class="border-input text-foreground hover:bg-accent hover:text-accent-foreground"
				>
					<NuxtLink to="/login">{{ $t('layout.header.login') }}</NuxtLink>
				</Button>
			</div>

			<div class="md:hidden flex items-center gap-1 shrink-0">
				<NuxtLink
					v-if="user"
					to="/notifications"
					class="relative p-1.5 rounded-md text-foreground hover:bg-accent"
					:aria-label="
						notifications.length
							? $t('notifications.openUnread', {
									count: notifications.length,
								})
							: $t('notifications.open')
					"
				>
					<Bell
						class="w-4 h-4"
						aria-hidden="true"
					/>
					<span
						v-if="notifications.length"
						class="absolute -top-0.5 -right-0.5 min-w-4 h-4 px-1 rounded-full bg-primary text-primary-foreground text-[10px] font-medium leading-4 text-center"
					>
						{{
							notifications.length > 99
								? '99+'
								: notifications.length
						}}
					</span>
				</NuxtLink>
				<button
					type="button"
					class="p-2 rounded-md text-foreground hover:bg-accent"
					aria-controls="mobile-menu"
					:aria-expanded="menuOpen"
					:aria-label="
						menuOpen
							? $t('layout.header.closeMenu')
							: $t('layout.header.openMenu')
					"
					@click="menuOpen = !menuOpen"
				>
					<X
						v-if="menuOpen"
						class="w-5 h-5"
						aria-hidden="true"
					/>
					<Menu
						v-else
						class="w-5 h-5"
						aria-hidden="true"
					/>
				</button>
			</div>
		</div>

		<nav
			v-if="menuOpen"
			id="mobile-menu"
			:aria-label="$t('layout.header.navMobile')"
			class="md:hidden flex flex-col gap-2 border-t border-border px-4 py-4"
		>
			<Button
				variant="ghost"
				as-child
				class="justify-start"
			>
				<NuxtLink to="/projects">{{ $t('layout.header.catalog') }}</NuxtLink>
			</Button>
			<Button
				as-child
				class="bg-primary text-primary-foreground hover:bg-primary/90 justify-start"
			>
				<NuxtLink to="/projects/create">{{
					$t('layout.header.publish')
				}}</NuxtLink>
			</Button>
			<template v-if="user">
				<Button
					variant="ghost"
					as-child
					class="justify-start"
				>
					<NuxtLink to="/notifications">{{
						$t('layout.header.notifications')
					}}</NuxtLink>
				</Button>
				<Button
					variant="ghost"
					as-child
					class="justify-start"
				>
					<NuxtLink to="/me">{{
						$t('layout.header.profile', { login: user.login })
					}}</NuxtLink>
				</Button>
				<Button
					variant="outline"
					class="justify-start"
					@click="logout"
				>
					{{ $t('layout.header.logout') }}
				</Button>
			</template>
			<Button
				v-else
				variant="outline"
				as-child
				class="justify-start"
			>
				<NuxtLink to="/login">{{ $t('layout.header.login') }}</NuxtLink>
			</Button>
			<div class="flex items-center gap-3">
				<div
					class="flex items-center gap-0.5"
					role="radiogroup"
					:aria-label="$t('layout.header.theme')"
				>
					<button
						v-for="option in themes"
						:key="option.value"
						type="button"
						class="p-1.5 rounded-md"
						:class="
							theme === option.value
								? 'bg-accent text-foreground'
								: 'text-muted-foreground hover:text-foreground'
						"
						role="radio"
						:aria-checked="theme === option.value"
						:aria-label="$t(`settings.theme.${option.value}`)"
						:disabled="saving"
						@click="setTheme(option.value)"
					>
						<component
							:is="option.icon"
							class="w-4 h-4"
							aria-hidden="true"
						/>
					</button>
				</div>
				<div
					class="flex items-center gap-1"
					role="group"
					:aria-label="$t('layout.header.language')"
				>
					<button
						type="button"
						class="px-2 py-1 text-xs font-medium rounded-md"
						:class="
							locale === 'en'
								? 'bg-accent text-foreground'
								: 'text-muted-foreground'
						"
						:aria-pressed="locale === 'en'"
						@click="setLocalePreference('en')"
					>
						EN
					</button>
					<button
						type="button"
						class="px-2 py-1 text-xs font-medium rounded-md"
						:class="
							locale === 'uk'
								? 'bg-accent text-foreground'
								: 'text-muted-foreground'
						"
						:aria-pressed="locale === 'uk'"
						@click="setLocalePreference('uk')"
					>
						UK
					</button>
				</div>
			</div>
			<Button
				as-child
				variant="ghost"
				class="justify-start"
			>
				<NuxtLink to="/settings">{{ $t('layout.header.settings') }}</NuxtLink>
			</Button>
		</nav>
	</header>
</template>
