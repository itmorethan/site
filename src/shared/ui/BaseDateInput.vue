<script setup lang="ts">
import AppIcon from './AppIcon.vue'
import { computed, ref, useTemplateRef, watch } from 'vue'

const model = defineModel<string>({ default: '' })

const {
  label = undefined,
  mode = 'date',
  error = null,
  disabled = false,
  required = false,
} = defineProps<{
  label?: string
  mode?: 'date' | 'datetime'
  error?: string | null
  disabled?: boolean
  required?: boolean
}>()

const dayRef = useTemplateRef<HTMLInputElement>('dayRef')
const monthRef = useTemplateRef<HTMLInputElement>('monthRef')
const yearRef = useTemplateRef<HTMLInputElement>('yearRef')
const hourRef = useTemplateRef<HTMLInputElement>('hourRef')
const minuteRef = useTemplateRef<HTMLInputElement>('minuteRef')
const nativePicker = useTemplateRef<HTMLInputElement>('nativePicker')

const day = ref('')
const month = ref('')
const year = ref('')
const hour = ref('')
const minute = ref('')
const formatError = ref<string | null>(null)

const displayError = computed(() => error ?? formatError.value)
const pad = (n: number, len = 2) => String(n).padStart(len, '0')

function daysInMonth(y: number, m: number): number {
  return new Date(y, m, 0).getDate()
}

function isValidDate(d: number, m: number, y: number): boolean {
  if (y < 1900 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return false
  return d <= daysInMonth(y, m)
}

function buildIso(): string | null {
  const emptyAll =
    !day.value && !month.value && !year.value && (mode === 'date' || (!hour.value && !minute.value))
  if (emptyAll) return ''

  if (!day.value || !month.value || year.value.length !== 4) return null
  const d = Number(day.value)
  const m = Number(month.value)
  const y = Number(year.value)
  if (!isValidDate(d, m, y)) return null

  if (mode === 'datetime') {
    if (!hour.value || !minute.value) return null
    const h = Number(hour.value)
    const min = Number(minute.value)
    if (h < 0 || h > 23 || min < 0 || min > 59) return null
    return `${pad(y, 4)}-${pad(m)}-${pad(d)}T${pad(h)}:${pad(min)}`
  }
  return `${pad(y, 4)}-${pad(m)}-${pad(d)}`
}

function syncFromIso(iso: string) {
  if (!iso) {
    day.value = ''
    month.value = ''
    year.value = ''
    hour.value = ''
    minute.value = ''
    return
  }
  if (mode === 'datetime') {
    const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/.exec(iso)
    if (!match) return
    year.value = match[1]
    month.value = match[2]
    day.value = match[3]
    hour.value = match[4]
    minute.value = match[5]
  } else {
    const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso)
    if (!match) return
    year.value = match[1]
    month.value = match[2]
    day.value = match[3]
  }
}

watch(
  model,
  (val) => {
    if (buildIso() === val) return
    syncFromIso(val)
    formatError.value = null
  },
  { immediate: true },
)

type SegmentKey = 'day' | 'month' | 'year' | 'hour' | 'minute'

const segmentOrder = computed<SegmentKey[]>(() =>
  mode === 'datetime' ? ['day', 'month', 'year', 'hour', 'minute'] : ['day', 'month', 'year'],
)

function getSegmentRef(key: SegmentKey): HTMLInputElement | null {
  if (key === 'day') return dayRef.value
  if (key === 'month') return monthRef.value
  if (key === 'year') return yearRef.value
  if (key === 'hour') return hourRef.value
  return minuteRef.value
}

function getSegmentValue(key: SegmentKey): string {
  if (key === 'day') return day.value
  if (key === 'month') return month.value
  if (key === 'year') return year.value
  if (key === 'hour') return hour.value
  return minute.value
}

function setSegmentValue(key: SegmentKey, val: string) {
  if (key === 'day') day.value = val
  else if (key === 'month') month.value = val
  else if (key === 'year') year.value = val
  else if (key === 'hour') hour.value = val
  else minute.value = val
}

function focusSegment(key: SegmentKey) {
  const el = getSegmentRef(key)
  if (!el) return
  el.focus()
  el.select()
}

function moveSegment(current: SegmentKey, delta: -1 | 1) {
  const order = segmentOrder.value
  const next = order[order.indexOf(current) + delta]
  if (next) focusSegment(next)
}

function commitIfValid() {
  const iso = buildIso()
  if (iso !== null) {
    formatError.value = null
    model.value = iso
  }
}

function onSegmentInput(key: SegmentKey, maxLen: number, event: Event) {
  const input = event.target as HTMLInputElement
  const digits = input.value.replace(/\D/g, '').slice(0, maxLen)
  setSegmentValue(key, digits)
  if (input.value !== digits) input.value = digits
  formatError.value = null
  commitIfValid()

  if (digits.length === maxLen) {
    moveSegment(key, 1)
  }
}

function clampSegment(key: SegmentKey, min: number, max: number, len = 2) {
  const raw = getSegmentValue(key)
  if (!raw) return
  const num = Math.min(max, Math.max(min, Number(raw)))
  setSegmentValue(key, pad(num, len))
}

function onSegmentBlur(key: SegmentKey) {
  if (key === 'month') clampSegment('month', 1, 12)
  else if (key === 'day') {
    const y = year.value.length === 4 ? Number(year.value) : 2026
    const m = month.value ? Math.min(12, Math.max(1, Number(month.value))) : 1
    clampSegment('day', 1, daysInMonth(y, m))
  } else if (key === 'year' && year.value.length > 0 && year.value.length < 4) {
    const num = Number(year.value)
    year.value = pad(num < 100 ? 2000 + num : Math.min(2100, Math.max(1900, num)), 4)
  } else if (key === 'hour') clampSegment('hour', 0, 23)
  else if (key === 'minute') clampSegment('minute', 0, 59)

  // Re-clamp day if month/year changed to a shorter month
  if ((key === 'month' || key === 'year') && day.value && month.value) {
    const y = year.value.length === 4 ? Number(year.value) : 2026
    const m = Number(month.value)
    if (m >= 1 && m <= 12) clampSegment('day', 1, daysInMonth(y, m))
  }

  const iso = buildIso()
  if (iso !== null) {
    formatError.value = null
    model.value = iso
  } else if (day.value || month.value || year.value || hour.value || minute.value) {
    // Only show error if focus left the entire widget
    requestAnimationFrame(() => {
      const active = document.activeElement
      const inside = segmentOrder.value.some((k) => getSegmentRef(k) === active)
      if (!inside && buildIso() === null) {
        formatError.value = mode === 'datetime' ? 'Заполните дату и время полностью' : 'Заполните дату полностью'
      }
    })
  }
}

function stepSegment(key: SegmentKey, delta: -1 | 1) {
  const y = year.value.length === 4 ? Number(year.value) : new Date().getFullYear()
  const m = month.value ? Math.min(12, Math.max(1, Number(month.value))) : new Date().getMonth() + 1

  if (key === 'day') {
    const maxD = daysInMonth(y, m)
    const cur = day.value ? Number(day.value) : 1
    const next = cur + delta > maxD ? 1 : cur + delta < 1 ? maxD : cur + delta
    day.value = pad(next)
  } else if (key === 'month') {
    const cur = month.value ? Number(month.value) : 1
    const next = cur + delta > 12 ? 1 : cur + delta < 1 ? 12 : cur + delta
    month.value = pad(next)
    if (day.value) clampSegment('day', 1, daysInMonth(y, next))
  } else if (key === 'year') {
    const cur = year.value.length === 4 ? Number(year.value) : new Date().getFullYear()
    year.value = pad(Math.min(2100, Math.max(1900, cur + delta)), 4)
    if (day.value && month.value) clampSegment('day', 1, daysInMonth(Number(year.value), m))
  } else if (key === 'hour') {
    const cur = hour.value ? Number(hour.value) : 0
    const next = (cur + delta + 24) % 24
    hour.value = pad(next)
  } else {
    const cur = minute.value ? Number(minute.value) : 0
    const next = (cur + delta + 60) % 60
    minute.value = pad(next)
  }
  commitIfValid()
}

function onSegmentKeydown(key: SegmentKey, event: KeyboardEvent) {
  const input = event.target as HTMLInputElement
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    stepSegment(key, 1)
    return
  }
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    stepSegment(key, -1)
    return
  }
  if (event.key === '.' || event.key === '/' || event.key === ':' || event.key === ' ') {
    event.preventDefault()
    moveSegment(key, 1)
    return
  }
  if (event.key === 'ArrowRight' && input.selectionStart === input.value.length) {
    event.preventDefault()
    moveSegment(key, 1)
    return
  }
  if (event.key === 'ArrowLeft' && input.selectionStart === 0 && input.selectionEnd === 0) {
    event.preventDefault()
    moveSegment(key, -1)
    return
  }
  if (event.key === 'Backspace' && !input.value) {
    event.preventDefault()
    moveSegment(key, -1)
  }
}

function onSegmentFocus(event: FocusEvent) {
  ;(event.target as HTMLInputElement).select()
}

function openPicker() {
  const el = nativePicker.value
  if (!el || disabled) return
  if (typeof el.showPicker === 'function') {
    el.showPicker()
  } else {
    el.focus()
    el.click()
  }
}

function onPickerChange(event: Event) {
  const value = (event.target as HTMLInputElement).value
  model.value = value
  syncFromIso(value)
  formatError.value = null
}
</script>

<template>
  <div class="ui-field">
    <span v-if="label" class="ui-field__label" @click="focusSegment('day')">
      {{ label }}
      <span v-if="required" class="ui-field__req" aria-hidden="true">*</span>
    </span>

    <div class="ui-date-box" :data-invalid="Boolean(displayError)" :data-disabled="disabled">
      <div class="ui-date-segments">
        <input
          ref="dayRef"
          type="text"
          inputmode="numeric"
          class="seg seg--2"
          placeholder="ДД"
          aria-label="День"
          maxlength="2"
          :value="day"
          :disabled="disabled"
          @input="onSegmentInput('day', 2, $event)"
          @keydown="onSegmentKeydown('day', $event)"
          @focus="onSegmentFocus"
          @blur="onSegmentBlur('day')"
        />
        <span class="sep" aria-hidden="true">.</span>
        <input
          ref="monthRef"
          type="text"
          inputmode="numeric"
          class="seg seg--2"
          placeholder="ММ"
          aria-label="Месяц"
          maxlength="2"
          :value="month"
          :disabled="disabled"
          @input="onSegmentInput('month', 2, $event)"
          @keydown="onSegmentKeydown('month', $event)"
          @focus="onSegmentFocus"
          @blur="onSegmentBlur('month')"
        />
        <span class="sep" aria-hidden="true">.</span>
        <input
          ref="yearRef"
          type="text"
          inputmode="numeric"
          class="seg seg--4"
          placeholder="ГГГГ"
          aria-label="Год"
          maxlength="4"
          :value="year"
          :disabled="disabled"
          @input="onSegmentInput('year', 4, $event)"
          @keydown="onSegmentKeydown('year', $event)"
          @focus="onSegmentFocus"
          @blur="onSegmentBlur('year')"
        />

        <template v-if="mode === 'datetime'">
          <span class="sep sep--space" aria-hidden="true" />
          <input
            ref="hourRef"
            type="text"
            inputmode="numeric"
            class="seg seg--2"
            placeholder="ЧЧ"
            aria-label="Часы"
            maxlength="2"
            :value="hour"
            :disabled="disabled"
            @input="onSegmentInput('hour', 2, $event)"
            @keydown="onSegmentKeydown('hour', $event)"
            @focus="onSegmentFocus"
            @blur="onSegmentBlur('hour')"
          />
          <span class="sep" aria-hidden="true">:</span>
          <input
            ref="minuteRef"
            type="text"
            inputmode="numeric"
            class="seg seg--2"
            placeholder="ММ"
            aria-label="Минуты"
            maxlength="2"
            :value="minute"
            :disabled="disabled"
            @input="onSegmentInput('minute', 2, $event)"
            @keydown="onSegmentKeydown('minute', $event)"
            @focus="onSegmentFocus"
            @blur="onSegmentBlur('minute')"
          />
        </template>
      </div>

      <button
        type="button"
        class="ui-date-btn"
        :disabled="disabled"
        title="Выбрать в календаре"
        aria-label="Выбрать в календаре"
        @click="openPicker"
      >
        <AppIcon name="calendar" :size="16" />
      </button>

      <input
        ref="nativePicker"
        :type="mode === 'datetime' ? 'datetime-local' : 'date'"
        class="ui-date-native"
        tabindex="-1"
        aria-hidden="true"
        :value="model"
        @change="onPickerChange"
      />
    </div>

    <span v-if="displayError" class="ui-field__error"><AppIcon name="alertCircle" :size="16" />{{ displayError }}</span>
  </div>
</template>

<style scoped>
.ui-field__label {
  cursor: pointer;
}

.ui-date-box {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-xs);
  height: 36px;
  padding: 0 var(--space-xs) 0 var(--space-sm);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-m);
  background: var(--color-surface);
  color: var(--color-text);
  transition:
    border-color var(--duration-fast) var(--ease-out),
    box-shadow var(--duration-fast) var(--ease-out);
}

.ui-date-box:hover:not([data-disabled='true']) {
  border-color: var(--color-text-muted);
}

.ui-date-box:focus-within {
  border-color: var(--color-primary);
  box-shadow: 0 0 0 3px var(--color-primary-soft);
}

.ui-date-box[data-invalid='true'] {
  border-color: var(--color-danger-strong);
  background: var(--color-danger-soft);
}

.ui-date-box[data-disabled='true'] {
  background: var(--color-surface-subtle);
  border-color: var(--color-border);
  color: var(--color-text-disabled);
}

.ui-date-segments {
  display: inline-flex;
  align-items: center;
  min-width: 0;
}

.seg {
  font: inherit;
  font-variant-numeric: tabular-nums;
  text-align: center;
  border: none;
  border-radius: var(--radius-xs);
  background: transparent;
  color: inherit;
  padding: 2px 1px;
  outline: none;
}

.seg:focus {
  background: var(--color-primary-soft);
  color: var(--color-primary-text);
}

.seg::placeholder {
  color: var(--color-text-muted);
}

.seg--2 {
  width: 2.3ch;
}

.seg--4 {
  width: 4.3ch;
}

.sep {
  color: var(--color-text-muted);
  user-select: none;
  padding: 0 1px;
}

.sep--space {
  width: var(--space-s);
}

.ui-date-btn {
  display: inline-grid;
  place-items: center;
  width: 28px;
  height: 28px;
  flex-shrink: 0;
  border: none;
  border-radius: var(--radius-m);
  background: transparent;
  color: var(--color-icon);
  cursor: pointer;
}

.ui-date-btn:hover:not(:disabled) {
  background: var(--color-surface-hover);
  color: var(--color-text);
}

.ui-date-btn:disabled {
  color: var(--color-text-disabled);
  cursor: not-allowed;
}

.ui-date-native {
  position: absolute;
  right: 6px;
  width: 1px;
  height: 1px;
  opacity: 0;
  pointer-events: none;
}
</style>
