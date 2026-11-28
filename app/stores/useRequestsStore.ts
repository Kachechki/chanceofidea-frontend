import { defineStore } from 'pinia'
import { errorMessage } from '~/lib/errors'
import {
	ApplicationStatusEnum,
	canTransition,
	isActiveApplication,
	type ApplicationEntity,
	type CreateApplicationInput,
} from '~/types/application'
import type { AdoptionRequestEntity } from '~/components/RequestCard.vue'
import { applicationStage, stageCopy } from '~/lib/transfer'

const STATUS_LABEL: Record<
	ApplicationStatusEnum,
	AdoptionRequestEntity['status']
> = {
	[ApplicationStatusEnum.PENDING]: 'Pending',
	[ApplicationStatusEnum.ACCEPTED]: 'Accepted',
	[ApplicationStatusEnum.REJECTED]: 'Rejected',
}


const toRequestView = (
	application: ApplicationEntity,
	mode: 'incoming' | 'outgoing',
): AdoptionRequestEntity => {
	const { $i18n } = useNuxtApp()
	const viewer = mode === 'incoming' ? 'owner' : 'applicant'
	const applicantLogin = application.applicant?.login ?? ''
	const ownerLogin = application.project?.owner?.login ?? ''

	return {
		id: application.id,
		repoName:
			mode === 'incoming' ? application.project?.repositoryName : undefined,
		// pending requests already show accept/reject, so only later stages get a banner
		transfer:
			application.status === ApplicationStatusEnum.PENDING
				? undefined
				: stageCopy(applicationStage(application, viewer), {
						viewer,
						applicantLogin,
						ownerLogin,
						reason: application.rejectReason,
					}),
		createdAt: new Date(application.createdAt).toLocaleDateString(
			$i18n.locale.value === 'uk' ? 'uk-UA' : 'en-US',
		),
		status: STATUS_LABEL[application.status],
		whyMe: application.whyMe,
		actionPlan: application.plan ?? '',
		portfolioUrl: application.portflioUrl ?? '',
		applicant:
			mode === 'incoming'
				? {
						id: application.applicant?.id ?? '',
						name: application.applicant?.login ?? $i18n.t('common.unknown'),
						avatar: application.applicant?.avatarUrl,
					}
				: {
						id: application.project?.id ?? '',
						name: application.project?.title ?? $i18n.t('common.unknownProject'),
						avatar: application.project?.owner?.avatarUrl,
					},
	}
}

export const useRequestsStore = defineStore('requests', {
	state: () => ({

		outgoing: [] as ApplicationEntity[],
		incoming: [] as ApplicationEntity[],
		loading: false,
		error: null as string | null,
	}),

	getters: {
		incomingRequests(state): AdoptionRequestEntity[] {
			return state.incoming.map((a) => toRequestView(a, 'incoming'))
		},

		outgoingRequests(state): AdoptionRequestEntity[] {
			return state.outgoing.map((a) => toRequestView(a, 'outgoing'))
		},

		// accepted applications that still wait on the applicant to confirm or decline
		applicantTransfers(state): ApplicationEntity[] {
			return state.outgoing.filter(
				(application) =>
					applicationStage(application, 'applicant') === 'action-needed',
			)
		},

		activeForProject: (state) => (projectId: string) =>
			state.outgoing.find(
				(a) => a.project?.id === projectId && isActiveApplication(a),
			),
	},

	actions: {
		async fetchIncoming() {
			this.loading = true
			this.error = null
			try {
				this.incoming = await $fetch<ApplicationEntity[]>(
					'/api/application/incoming',
				)
			} catch (err) {
				this.incoming = []
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.loadIncoming'))
			} finally {
				this.loading = false
			}
		},

		async fetchOutgoing() {
			this.loading = true
			this.error = null
			try {
				this.outgoing = await $fetch<ApplicationEntity[]>(
					'/api/application/outcoming',
				)
			} catch (err) {
				this.outgoing = []
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.loadOutgoing'))
			} finally {
				this.loading = false
			}
		},

		async fetchRequests() {
			await Promise.all([this.fetchIncoming(), this.fetchOutgoing()])
		},

		async apply(input: CreateApplicationInput) {
			this.error = null
			try {
				await $fetch('/api/application', {
					method: 'POST',
					body: {
						projectId: input.projectId,
						whyMe: input.whyMe,
						plan: input.plan,
						porfolioUrl: input.portfolioUrl,
					},
				})
			} catch (err) {
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.sendApplication'))
				throw err
			}
			await this.fetchOutgoing()
		},

		// the applicant received the repo on github. the backend checks github before it records this
		async confirmReceived(applicationId: string) {
			this.error = null
			try {
				await $fetch('/api/transfer-session/i-have-recieved', {
					method: 'POST',
					query: { applicationId },
				})
			} catch (err) {
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.confirmTransfer'))
				throw err
			}
			await this.fetchOutgoing()
		},

		// the applicant does not want the repo. the project goes back to its owner
		async declineTransfer(applicationId: string) {
			this.error = null
			try {
				await $fetch('/api/transfer-session/i-dont-want', {
					method: 'POST',
					query: { applicationId },
				})
			} catch (err) {
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.declineTransfer'))
				throw err
			}
			await this.fetchOutgoing()
		},

		async acceptRequest(id: string) {
			const application = this.incoming.find((a) => a.id === id)
			if (
				application &&
				!canTransition(application.status, ApplicationStatusEnum.ACCEPTED)
			) {
				throw new Error(useNuxtApp().$i18n.t('errors.alreadyDecided'))
			}

			this.error = null
			try {
				// the deployed guard still reads the project id from the query
				await $fetch('/api/application/accept', {
					method: 'POST',
					query: {
						id,
						//applicationId: id,
						//id: application?.project?.id,
					},
				})
			} catch (err) {
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.acceptApplication'))
				throw err
			}
			await this.fetchIncoming()
		},

		async rejectRequest(id: string, reason: string) {
			const application = this.incoming.find((a) => a.id === id)
			if (
				application &&
				!canTransition(application.status, ApplicationStatusEnum.REJECTED)
			) {
				throw new Error(useNuxtApp().$i18n.t('errors.alreadyDecided'))
			}

			this.error = null
			try {
				await $fetch('/api/application/reject', {
					method: 'POST',
					query: {
						id,
						//applicationId: id,
						//id: application?.project?.id,
					},
					body: { rejectReason: reason },
				})
			} catch (err) {
				this.error = errorMessage(err, useNuxtApp().$i18n.t('errors.rejectApplication'))
				throw err
			}
			await this.fetchIncoming()
		},
	},
})
