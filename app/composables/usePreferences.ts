import { PrefferedLocaleEnum, ThemeEnum, type SettingsEntity } from '~/types/settings'
import { THEME_COOKIE, applyThemeClass, isTheme } from '~/lib/theme'

export type AppLocale = 'en' | 'uk'

export const toAppLocale = (value: PrefferedLocaleEnum): AppLocale =>
	value === PrefferedLocaleEnum.UK ? 'uk' : 'en'

export const toPreferredLocale = (code: string): PrefferedLocaleEnum =>
	code === 'uk' ? PrefferedLocaleEnum.UK : PrefferedLocaleEnum.EN

export const useThemeCookie = () =>
	useCookie<ThemeEnum>(THEME_COOKIE, {
		path: '/',
		sameSite: 'lax',
		maxAge: 60 * 60 * 24 * 365,
		default: () => ThemeEnum.LIGHT,
		// store the enum raw so the boot script can read it before the app loads
		encode: (value) => value,
		decode: (value) => {
			const raw = value.replaceAll('"', '')
			return isTheme(raw) ? raw : ThemeEnum.LIGHT
		},
	})

export const usePreferences = () => {
	const { user } = useAuth()
	const { locale, setLocale, t } = useI18n()
	const theme = useThemeCookie()
	const saving = useState('preferences-saving', () => false)
	const error = useState('preferences-error', () => '')
	const saved = useState('preferences-saved', () => false)

	const persist = async (previousTheme: ThemeEnum, previousLocale: string) => {
		if (!user.value) {
			saved.value = false
			error.value = ''
			return
		}

		saving.value = true
		error.value = ''
		saved.value = false
		try {
			const nextTheme = theme.value
			const nextLocale = toPreferredLocale(locale.value)
			await $fetch('/api/settings/update', {
				method: 'PATCH',
				body: {
					theme: nextTheme,
					prefferedLocale: nextLocale,
				},
			})
			user.value = {
				...user.value,
				settings: {
					id: user.value.settings?.id ?? '',
					theme: nextTheme,
					prefferedLocale: nextLocale,
				},
			}
			saved.value = true
		} catch {
			theme.value = previousTheme
			applyThemeClass(previousTheme)
			if (locale.value !== previousLocale)
				await setLocale(previousLocale as AppLocale)
			error.value = t('settings.saveError')
			saved.value = false
		} finally {
			saving.value = false
		}
	}

	const setTheme = async (next: ThemeEnum) => {
		if (theme.value === next || saving.value) return
		const previousTheme = theme.value
		const previousLocale = locale.value
		theme.value = next
		applyThemeClass(next)
		await persist(previousTheme, previousLocale)
	}

	const setLocalePreference = async (next: AppLocale) => {
		if (locale.value === next || saving.value) return
		const previousTheme = theme.value
		const previousLocale = locale.value
		await setLocale(next)
		await persist(previousTheme, previousLocale)
	}

	// logged-in settings replace the guest cookie after the session loads
	const applyFromServer = async (settings: SettingsEntity) => {
		if (saving.value) return
		theme.value = settings.theme
		applyThemeClass(settings.theme)
		const code = toAppLocale(settings.prefferedLocale)
		if (locale.value !== code) await setLocale(code)
	}

	return {
		theme,
		saving,
		error,
		saved,
		setTheme,
		setLocalePreference,
		applyFromServer,
	}
}
