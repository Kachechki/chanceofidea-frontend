export const GITHUB_GATE_STATES = [
	'NEEDS_GITHUB_LINK',
	'NEEDS_GITHUB_APP',
	'PENDING_APPROVAL',
	'APP_LIMITED',
	'READY',
	'SUSPENDED',
] as const

export type GithubGateState = (typeof GITHUB_GATE_STATES)[number]

export interface GithubGateStatus {
	state: GithubGateState
	repositories: string[]
}
