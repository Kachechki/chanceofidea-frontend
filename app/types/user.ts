import type { ProjectEntity } from './project'
import type { SettingsEntity } from './settings'

export interface UserEntity {
	id: string
	bio: string
	login: string | undefined
	createdAt: string | Date
	avatarUrl: string
	projects?: ProjectEntity[]
	email: string | undefined
	settings: SettingsEntity | undefined
	onboardingPassed: boolean
	githubVerified: boolean
	//githubId: number
}
