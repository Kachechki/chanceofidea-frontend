
export const errorMessage = (err: unknown, fallback: string) => {
	const data = (err as { data?: { message?: string | string[] } })?.data
	const message = Array.isArray(data?.message)
		? data?.message.join(', ')
		: data?.message
	return message || (err instanceof Error ? err.message : fallback)
}
