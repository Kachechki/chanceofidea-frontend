import type { ProjectEntity } from './project'

export enum PrefferedLocaleEnum {
	EN = 'EN',
	UK = 'UK',
}

export enum ThemeEnum {
	SYSTEM = 'SYSTEM',
	DARK = 'DARK',
	LIGHT = 'LIGHT',
}

export interface SettingsEntity {
	id: string
	prefferedLocale: PrefferedLocaleEnum
	theme: ThemeEnum
}
