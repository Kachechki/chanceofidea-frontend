import { ThemeEnum } from '~/types/settings'
import { applyThemeClass } from '~/lib/theme'

export default defineNuxtPlugin(() => {
	const theme = useThemeCookie()
	const media = window.matchMedia('(prefers-color-scheme: dark)')

	const apply = () => applyThemeClass(theme.value || ThemeEnum.LIGHT)
	apply()

	media.addEventListener('change', () => {
		if ((theme.value || ThemeEnum.LIGHT) === ThemeEnum.SYSTEM) apply()
	})

	watch(theme, apply)
})
