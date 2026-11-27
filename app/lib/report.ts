import { errorMessage } from '~/lib/errors'
import { httpStatus } from '~/lib/transferDocument'
import {
	REPORT_REASON_TITLE,
	type CreateReportInput,
	type ReportReason,
} from '~/types/report'

// POST /report/create. title is the reason, body is the description, projectId is required.
export const submitProjectReport = (input: CreateReportInput) =>
	$fetch('/api/report/create', { method: 'POST', body: input })

export const projectReportBody = (
	reason: ReportReason,
	description: string,
	projectId: string,
): CreateReportInput => ({
	title: REPORT_REASON_TITLE[reason],
	body: description.trim(),
	projectId,
})

export const reportErrorMessage = (err: unknown) => {
	const { $i18n } = useNuxtApp()
	const status = httpStatus(err)
	switch (status) {
		case 401:
			return $i18n.t('errors.reportUnauthorized')
		case 403:
			return $i18n.t('errors.reportForbidden')
		case 409:
			return $i18n.t('errors.reportDuplicate')
		case 400:
		case 422:
			return errorMessage(err, $i18n.t('errors.reportInvalid'))
		case 429:
			return $i18n.t('errors.reportRateLimit')
		case 500:
			return $i18n.t('errors.reportFailed')
		default:
			return errorMessage(err, $i18n.t('errors.reportFailed'))
	}
}
