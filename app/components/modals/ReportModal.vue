<template>
  <div
    v-if="isOpen"
    class="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4"
  >
    <div
      ref="dialog"
      role="dialog"
      aria-modal="true"
      aria-labelledby="report-title"
      aria-describedby="report-description"
      tabindex="-1"
      class="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-xl bg-card text-card-foreground p-5 md:p-6 shadow-xl border border-border focus:outline-none"
      @keydown.esc="emit('close')"
    >
      <div class="flex items-center justify-between pb-4 border-b border-border">
        <h2 id="report-title" class="text-xl font-bold">{{ $t('modals.report.title') }}</h2>
        <button
          type="button"
          class="text-muted-foreground hover:text-foreground"
          :aria-label="$t('common.close')"
          @click="emit('close')"
        >
          <span aria-hidden="true">✕</span>
        </button>
      </div>

      <p id="report-description" class="mt-4 text-sm text-muted-foreground">
        {{ $t('modals.report.body', { title: subject }) }}
      </p>

      <form novalidate class="mt-4 flex flex-col gap-4" @submit.prevent="handleSubmit">
        <fieldset class="flex flex-col gap-2">
          <legend class="text-sm font-medium">{{ $t('modals.report.reason') }}</legend>
          <label
            v-for="reason in REPORT_REASONS"
            :key="reason"
            class="flex items-center gap-2 text-sm"
          >
            <input
              v-model="selected"
              type="radio"
              name="report-reason"
              :value="reason"
              :aria-invalid="!!reasonError"
              :aria-describedby="reasonError ? 'report-reason-error' : undefined"
              class="border-input text-primary focus:ring-ring"
            />
            {{ $t(`modals.report.reasons.${reason}`) }}
          </label>
          <FieldError id="report-reason-error" :message="reasonError" />
        </fieldset>

        <div class="flex flex-col gap-1.5">
          <label for="report-body" class="text-sm font-medium">{{ $t('modals.report.description') }}</label>
          <textarea
            id="report-body"
            ref="input"
            v-model="description"
            rows="4"
            :maxlength="LIMITS.reportBody"
            :placeholder="$t('modals.report.placeholder')"
            :aria-invalid="!!descriptionError"
            :aria-describedby="descriptionError ? 'report-body-error' : undefined"
            class="w-full rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          />
          <FieldError id="report-body-error" :message="descriptionError" />
        </div>

        <p v-if="error" role="alert" class="text-sm text-destructive">{{ error }}</p>

        <div class="flex justify-end gap-3 pt-4 border-t border-border">
          <button
            type="button"
            class="px-4 py-2 text-sm font-medium rounded-md bg-secondary text-secondary-foreground hover:opacity-80"
            @click="emit('close')"
          >
            {{ $t('common.cancel') }}
          </button>
          <button
            type="submit"
            :disabled="isLoading"
            :aria-busy="isLoading"
            class="px-4 py-2 text-sm font-medium rounded-md bg-primary text-primary-foreground hover:opacity-90 disabled:opacity-50"
          >
            {{ isLoading ? $t('modals.report.submitting') : $t('modals.report.submit') }}
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import FieldError from '~/components/FieldError.vue'
import { LIMITS, validateText } from '~/lib/validation'
import { REPORT_REASONS, type ReportReason } from '~/types/report'

const props = defineProps<{
  isOpen: boolean
  subject: string
  isLoading?: boolean
  error?: string
}>()

const emit = defineEmits<{
  close: []
  submit: [payload: { reason: ReportReason; description: string }]
}>()

const dialog = ref<HTMLElement | null>(null)
const input = ref<HTMLTextAreaElement | null>(null)
const selected = ref<ReportReason | ''>('')
const description = ref('')
const attempted = ref(false)

const { t } = useI18n()

const reasonError = computed(() =>
  attempted.value && !selected.value ? t('modals.report.reasonRequired') : ''
)

const descriptionError = computed(() =>
  attempted.value
    ? validateText(
        description.value,
        t('modals.report.description'),
        LIMITS.reportBody,
        t('modals.report.descriptionRequired')
      )
    : ''
)

watch(
  () => props.isOpen,
  async (open) => {
    if (!open) return
    selected.value = ''
    description.value = ''
    attempted.value = false
    await nextTick()
    dialog.value?.focus()
  }
)

const handleSubmit = () => {
  attempted.value = true
  if (reasonError.value || descriptionError.value || props.isLoading || !selected.value) return
  emit('submit', { reason: selected.value, description: description.value.trim() })
}
</script>
