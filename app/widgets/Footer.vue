<script setup lang="ts">
import { Mail } from '@lucide/vue'
</script>

<template>
	<footer class="w-full border-t border-border bg-card mt-auto">
		<div
			class="max-w-7xl mx-auto px-4 md:px-8 py-12 flex flex-col md:flex-row items-start md:items-center justify-between gap-8"
		>
			<div class="flex flex-col gap-2 max-w-sm">
				<p class="font-bold text-lg text-foreground flex items-center gap-2">
					<span
						class="text-primary"
						aria-hidden="true"
						>💡</span
					>
					{{ $t('layout.footer.brand') }}
				</p>
				<p class="text-sm text-muted-foreground leading-relaxed">
					{{ $t('layout.footer.tagline') }}
				</p>
			</div>

			<div class="flex flex-col md:flex-row gap-8 md:gap-16 text-sm">
				<nav
					aria-labelledby="footer-platform"
					class="flex flex-col gap-3"
				>
					<h2
						id="footer-platform"
						class="font-semibold text-foreground"
					>
						{{ $t('layout.footer.platform') }}
					</h2>
					<NuxtLink
						to="/projects"
						class="text-muted-foreground hover:text-foreground transition-colors"
						>{{ $t('layout.footer.catalog') }}</NuxtLink
					>
					<NuxtLink
						to="/projects/create"
						class="text-muted-foreground hover:text-foreground transition-colors"
						>{{ $t('layout.footer.publish') }}</NuxtLink
					>
					<NuxtLink
						to="https://t.me/kachechki_support_bot"
						target="_blank"
						class="text-muted-foreground hover:text-foreground transition-colors"
						>{{ $t('layout.footer.telegramBot') }}</NuxtLink
					>
				</nav>
				<nav
					aria-labelledby="footer-legal"
					class="flex flex-col gap-3"
				>
					<h2
						id="footer-legal"
						class="font-semibold text-foreground"
					>
						{{ $t('layout.footer.legal') }}
					</h2>
					<NuxtLink
						to="/privacy"
						class="text-muted-foreground hover:text-foreground transition-colors"
						>{{ $t('layout.footer.privacy') }}</NuxtLink
					>
					<NuxtLink
						to="/terms"
						class="text-muted-foreground hover:text-foreground transition-colors"
						>{{ $t('layout.footer.terms') }}</NuxtLink
					>
				</nav>
			</div>

			<div class="flex flex-col items-start md:items-end gap-4">
				<div class="flex items-center gap-3 text-muted-foreground">
					<a
						href="https://github.com"
						target="_blank"
						rel="noopener noreferrer"
						class="p-2 hover:text-foreground hover:bg-accent rounded-md transition-colors"
						:aria-label="$t('layout.footer.github')"
					>
						<svg
							class="w-5 h-5 fill-current"
							viewBox="0 0 24 24"
							xmlns="http://www.w3.org/2000/svg"
							aria-hidden="true"
							focusable="false"
						>
							<path
								d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"
							/>
						</svg>
					</a>
					<a
						href="mailto:kachechki@protonmail.com"
						class="text-xs text-muted-foreground hover:text-foreground transition-colors flex items-center gap-1.5"
					>
						<span aria-hidden="true"><Mail class="w-4 h-4" /></span>
						kachechki@protonmail.com
					</a>
				</div>
				<p class="text-xs text-muted-foreground">
					{{ $t('layout.footer.copyright') }}
				</p>
			</div>
		</div>
	</footer>
</template>
