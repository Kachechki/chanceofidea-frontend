<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, reactive, ref, watch } from 'vue'
import { onBeforeRouteLeave } from 'vue-router'
import { storeToRefs } from 'pinia'
import { Button } from '~/widgets/ui/button'
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '~/widgets/ui/card'
import { Input } from '~/components/ui/input'
import { useProjectsStore } from '~/stores/projectsStore'
import GitHubRepoPicker from '~/components/GitHubRepoPicker.vue'
import FieldError from '~/components/FieldError.vue'
import { errorMessage } from '~/lib/errors'
import {
    LIMITS,
    focusFirstInvalid,
    hasErrors,
    parseRepoInput,
    validateProjectForm,
    type ProjectFormErrors,
    type ProjectFormValues,
} from '~/lib/validation'

const { user, ready } = useAuth()
const { canAccessRepo } = useGithubConnection()
const { t } = useI18n()

useHead({ title: computed(() => t('projectForm.createTitle')) })

const projectsStore = useProjectsStore()
const { selectableCategories, tags, loading } = storeToRefs(projectsStore)

const form = reactive({
    title: '',
    repositoryName: '',
    description: '',
    categoryId: '',
    tags: [] as string[],
    readinessPercent: 50,
})

const errors = ref<ProjectFormErrors>({})
const attempted = ref(false)
const serverError = ref('')

const values = computed<ProjectFormValues>(() => ({
    title: form.title,
    repository: form.repositoryName,
    description: form.description,
    categoryId: form.categoryId,
    tags: form.tags,
}))

// after the first submit attempt, errors follow the fields as the user types
watch(
    values,
    () => {
        if (attempted.value) errors.value = validateProjectForm(values.value, user.value?.login)
    },
    { deep: true }
)

// unsaved changes: compare the form with the state it started from
const snapshot = ref('')
const currentState = () => JSON.stringify({ ...values.value, readiness: form.readinessPercent })
const isDirty = computed(() => snapshot.value !== '' && snapshot.value !== currentState())
let allowLeave = false

onBeforeRouteLeave(() => {
    if (allowLeave || !isDirty.value) return true
    return window.confirm(t('common.unsavedLeave'))
})

const warnOnUnload = (event: BeforeUnloadEvent) => {
    if (!isDirty.value || allowLeave) return
    event.preventDefault()
    event.returnValue = ''
}

onMounted(() => {
    projectsStore.fetchCategories()
    projectsStore.fetchTags()
    snapshot.value = currentState()
    window.addEventListener('beforeunload', warnOnUnload)
})

onBeforeUnmount(() => window.removeEventListener('beforeunload', warnOnUnload))

const toggleTag = (id: string) => {
    form.tags = form.tags.includes(id)
        ? form.tags.filter((t) => t !== id)
        : [...form.tags, id]
}

const publishRepo = computed(() => {
    const parsed = parseRepoInput(form.repositoryName)
    if (!parsed) return ''
    const owner = parsed.owner || user.value?.login || ''
    return owner ? `${owner}/${parsed.name}` : parsed.name
})

const submit = async (publish: boolean) => {
    if (loading.value) return
    if (publish && !canAccessRepo(publishRepo.value)) return

    attempted.value = true
    errors.value = validateProjectForm(values.value, user.value?.login)
    if (hasErrors(errors.value)) {
        await nextTick()
        focusFirstInvalid()
        return
    }

    serverError.value = ''
    try {
        await projectsStore.createProject({
            title: form.title.trim(),
            description: form.description.trim(),
            repositoryName: parseRepoInput(form.repositoryName)?.name ?? '',
            categoryId: form.categoryId,
            tags: form.tags,
            publish,
            readiness: form.readinessPercent / 100,
        })
        allowLeave = true
        await navigateTo('/me')
    } catch (err) {
        serverError.value = errorMessage(err, t('errors.saveProject'))
    }
}

const fieldClass =
    'w-full px-3 py-2 text-sm bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-2 focus:ring-primary/50'
</script>

<template>
    <div class="max-w-3xl mx-auto px-4 md:px-8 py-10">
        <LoadingSpinner v-if="!ready" />

        <div
            v-else-if="!user"
            class="flex flex-col items-center justify-center py-24 gap-4 border border-dashed border-border rounded-2xl bg-card/50"
        >
            <h2 class="font-semibold text-lg text-foreground">
                {{ $t('projectForm.loginToPublish') }}
            </h2>
            <Button
                class="mt-2"
                as-child
            >
                <NuxtLink to="/login">{{ $t('common.login') }}</NuxtLink>
            </Button>
        </div>

        <Card
            v-else
            class="rounded-2xl"
        >
            <CardHeader>
                <CardTitle class="text-2xl">{{ $t('projectForm.createHeading') }}</CardTitle>
                <CardDescription>
                    {{ $t('projectForm.createDescription') }}
                </CardDescription>
            </CardHeader>
            <CardContent class="flex flex-col gap-6">
                <form
                    class="flex flex-col gap-5"
                    novalidate
                    @submit.prevent
                >
                    <div class="flex flex-col gap-1.5">
                        <label
                            for="title"
                            class="text-sm font-medium text-foreground"
                        >{{ $t('projectForm.title') }}</label>
                        <Input
                            id="title"
                            v-model="form.title"
                            :maxlength="LIMITS.title"
                            :placeholder="$t('projectForm.titlePlaceholder')"
                            :aria-invalid="!!errors.title"
                            :aria-describedby="errors.title ? 'title-error' : undefined"
                        />
                        <FieldError
                            id="title-error"
                            :message="errors.title"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="repository"
                            class="text-sm font-medium text-foreground"
                        >{{ $t('projectForm.repository') }}</label>
                        <GitHubRepoPicker
                            id="repository"
                            v-model="form.repositoryName"
                            :error="errors.repository"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="description"
                            class="text-sm font-medium text-foreground"
                        >{{ $t('projectForm.description') }}</label>
                        <textarea
                            id="description"
                            v-model="form.description"
                            rows="4"
                            :maxlength="LIMITS.description"
                            :placeholder="$t('projectForm.descriptionPlaceholder')"
                            :class="fieldClass"
                            :aria-invalid="!!errors.description"
                            :aria-describedby="errors.description ? 'description-error' : undefined"
                        />
                        <FieldError
                            id="description-error"
                            :message="errors.description"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="category"
                            class="text-sm font-medium text-foreground"
                        >{{ $t('projectForm.category') }}</label>
                        <select
                            id="category"
                            v-model="form.categoryId"
                            :class="fieldClass"
                            :aria-invalid="!!errors.categoryId"
                            :aria-describedby="errors.categoryId ? 'category-error' : undefined"
                        >
                            <option
                                value=""
                                disabled
                            >
                                {{ $t('projectForm.selectCategory') }}
                            </option>
                            <option
                                v-for="cat in selectableCategories"
                                :key="cat.id"
                                :value="cat.id"
                            >
                                {{ cat.name }}
                            </option>
                        </select>
                        <FieldError
                            id="category-error"
                            :message="errors.categoryId"
                        />
                    </div>

                    <div class="flex flex-col gap-2">
                        <span
                            id="create-tags-label"
                            class="text-sm font-medium text-foreground"
                        >{{ $t('projectForm.tags') }}</span>
                        <div
                            class="flex flex-wrap gap-2"
                            role="group"
                            aria-labelledby="create-tags-label"
                            :aria-describedby="errors.tags ? 'tags-error' : undefined"
                        >
                            <button
                                v-for="tag in tags"
                                :key="tag.id"
                                type="button"
                                :aria-pressed="form.tags.includes(tag.id)"
                                :class="[
                                    'px-3 py-1.5 text-xs font-medium rounded-md border transition-colors cursor-pointer',
                                    form.tags.includes(tag.id)
                                        ? 'bg-accent text-accent-foreground border-primary font-semibold'
                                        : 'bg-background text-muted-foreground border-border hover:border-muted-foreground',
                                ]"
                                @click="toggleTag(tag.id)"
                            >
                                {{ tag.name }}
                            </button>
                            <p
                                v-if="tags.length === 0"
                                class="text-xs text-muted-foreground"
                            >
                                {{ $t('projectForm.noTags') }}
                            </p>
                        </div>
                        <FieldError
                            id="tags-error"
                            :message="errors.tags"
                        />
                    </div>

                    <div class="flex flex-col gap-1.5">
                        <label
                            for="readiness"
                            class="text-sm font-medium text-foreground"
                        >
                            {{ $t('projectForm.readiness', { percent: form.readinessPercent }) }}
                        </label>
                        <input
                            id="readiness"
                            v-model.number="form.readinessPercent"
                            type="range"
                            min="0"
                            max="100"
                            step="5"
                        />
                    </div>


                    <p
                        v-if="serverError"
                        role="alert"
                        class="text-sm text-destructive"
                    >
                        {{ serverError }}
                    </p>

                    <GithubConnection
                        v-if="!canAccessRepo(publishRepo)"
                        :repository="publishRepo"
                    />

                    <div class="flex items-center justify-end gap-3 pt-2">
                        <Button
                            type="button"
                            variant="outline"
                            :disabled="loading"
                            @click="submit(false)"
                        >
                            {{ $t('projectForm.saveDraft') }}
                        </Button>
                        <Button
                            type="button"
                            :disabled="loading || !canAccessRepo(publishRepo)"
                            @click="submit(true)"
                        >
                            {{ loading ? $t('projectForm.publishing') : $t('projectForm.publish') }}
                        </Button>
                    </div>
                </form>
            </CardContent>
        </Card>
    </div>
</template>
