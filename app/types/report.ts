// Stored as the report title. The create endpoint caps title at 30 characters.
export const REPORT_REASONS = [
	'copyright',
	'fraud',
	'misleading',
	'spam',
	'rules',
	'other',
] as const

export type ReportReason = (typeof REPORT_REASONS)[number]

export const REPORT_REASON_TITLE: Record<ReportReason, string> = {
	copyright: 'Copyright',
	fraud: 'Fraud',
	misleading: 'Misleading info',
	spam: 'Spam',
	rules: 'Rules violation',
	other: 'Other',
}

export interface CreateReportInput {
	title: string
	body: string
	projectId: string
}
