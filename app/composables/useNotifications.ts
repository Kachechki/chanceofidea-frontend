import { errorMessage } from '~/lib/errors'
import type { NotificationEntity } from '~/types/notification'

export const useNotifications = () => {
	const { user } = useAuth()
	const { t } = useI18n()
	const items = useState<NotificationEntity[]>('notifications', () => [])
	const loading = useState('notifications-loading', () => false)
	const error = useState('notifications-error', () => '')
	// drops a list response that returns after a newer load or a mark-read
	const generation = useState('notifications-generation', () => 0)

	const fetchAll = async () => {
		if (!user.value) {
			items.value = []
			error.value = ''
			return
		}

		const current = ++generation.value
		loading.value = true
		error.value = ''
		try {
			const data = await $fetch<NotificationEntity[]>('/api/notification/all')
			if (current !== generation.value) return
			items.value = data ?? []
		} catch (err) {
			if (current !== generation.value) return
			error.value = errorMessage(err, t('notifications.loadError'))
		} finally {
			if (current === generation.value) loading.value = false
		}
	}

	const markRead = async (id: string) => {
		await $fetch('/api/notification/read', {
			method: 'DELETE',
			query: { id },
		})
		generation.value++
		items.value = items.value.filter((item) => item.id !== id)
	}

	const markAllRead = async () => {
		await $fetch('/api/notification/read-all', { method: 'DELETE' })
		generation.value++
		items.value = []
	}

	const clear = () => {
		generation.value++
		items.value = []
		error.value = ''
		loading.value = false
	}

	return {
		items,
		loading,
		error,
		fetchAll,
		markRead,
		markAllRead,
		clear,
	}
}
