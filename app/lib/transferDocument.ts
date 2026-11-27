import { errorMessage } from '~/lib/errors'
import type { TransferStage } from '~/lib/transfer'

export const TRANSFER_PAGE_STEPS = [
	'overview',
	'terms',
	'document',
	'github',
	'finalization',
	'completed',
] as const

export type TransferPageStep = (typeof TRANSFER_PAGE_STEPS)[number]

export interface TransferDocument {
	content: string
	version: string
	sha256: string
	createdAt: string
}

export interface TransferPullRequest {
	branch: string
	commit: string
	url: string
}

// the backend message, when it sent one. transport errors stay empty.
export const serverMessage = (err: unknown) => {
	const data = (err as { data?: { message?: string | string[] } })?.data
	if (Array.isArray(data?.message)) return data.message.filter(Boolean).join(', ')
	return typeof data?.message === 'string' ? data.message : ''
}

export const httpStatus = (err: unknown): number | undefined => {
	if (!err || typeof err !== 'object') return undefined
	const row = err as { statusCode?: number; status?: number }
	const status = row.statusCode ?? row.status
	return typeof status === 'number' ? status : undefined
}

// a missing contents permission or repo installation, not a failed session
export const isRepoPermissionError = (err: unknown) => {
	if (httpStatus(err) === 403) return true
	const message = errorMessage(err, '').toLowerCase()
	return (
		message.includes('contents') ||
		message.includes('permission') ||
		message.includes('installation') ||
		message.includes('resource not accessible')
	)
}

// which step the existing application status points at. this does not accept,
// decline, or confirm receipt.
export const transferPageStep = (stage: TransferStage): TransferPageStep => {
	switch (stage) {
		case 'waiting-applicant':
		case 'action-needed':
			return 'github'
		case 'adopted':
			return 'completed'
		default:
			return 'overview'
	}
}

const text = (value: unknown) => {
	if (typeof value === 'string') return value
	if (typeof value === 'number' && Number.isFinite(value)) return String(value)
	return ''
}

const recordOf = (value: unknown) =>
	value && typeof value === 'object'
		? (value as Record<string, unknown>)
		: null

// the server document only. a missing payload stays missing.
export const parseTransferDocument = (
	data: unknown,
): TransferDocument | null => {
	if (typeof data === 'string') {
		const content = data.trim()
		if (!content) return null
		return { content, version: '', sha256: '', createdAt: '' }
	}
	const row = recordOf(data)
	if (!row) return null
	const content = text(row.content ?? row.markdown ?? row.body)
	const version = text(row.version)
	const sha256 = text(row.sha256 ?? row.sha)
	const createdAt = text(row.createdAt)
	if (!content && !version && !sha256 && !createdAt) return null
	return { content, version, sha256, createdAt }
}

export const parseTransferPullRequest = (
	data: unknown,
): TransferPullRequest | null => {
	const row = recordOf(data)
	if (!row) return null
	const branch = text(row.branch)
	const commit = text(row.commit ?? row.sha)
	const url = text(row.url ?? row.prUrl ?? row.htmlUrl)
	if (!branch && !commit && !url) return null
	return { branch, commit, url }
}

export const fetchTransferDocument = async (id: string) => {
	const data = await $fetch<unknown>(`/api/transfers/${id}/document`)
	return parseTransferDocument(data)
}

export const createTransferPullRequest = async (id: string) => {
	const data = await $fetch<unknown>(`/api/transfers/${id}/github-pr`, {
		method: 'POST',
	})
	return parseTransferPullRequest(data)
}
