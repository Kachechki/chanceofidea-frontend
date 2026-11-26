import { ThemeEnum } from '~/types/settings'

export const THEME_COOKIE = 'coi-theme'

export const isTheme = (value: string): value is ThemeEnum =>
	value === ThemeEnum.LIGHT ||
	value === ThemeEnum.DARK ||
	value === ThemeEnum.SYSTEM

// explicit Light and Dark ignore the OS. System follows it.
export const prefersDark = (theme: ThemeEnum, systemDark: boolean) => {
	if (theme === ThemeEnum.DARK) return true
	if (theme === ThemeEnum.LIGHT) return false
	return systemDark
}

export const applyThemeClass = (theme: ThemeEnum) => {
	if (!import.meta.client) return
	const dark = prefersDark(
		theme,
		window.matchMedia('(prefers-color-scheme: dark)').matches,
	)
	document.documentElement.classList.toggle('dark', dark)
	document.documentElement.style.colorScheme = dark ? 'dark' : 'light'
}
