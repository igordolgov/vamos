<script setup lang="ts">
// ============================================================
// ConceptSchema.vue — адаптивная схема концепта (SVG по образу):
// ser/estar «ядро/оболочка», imperfecto/indefinido «фон и точка»,
// subjuntivo «реальный и желаемый мир»… Показывается в разборе
// ошибки по триггеру «2 ошибки подряд в шаблоне контрастной
// группы» (shouldShowConceptSchema) — картинка догоняет то, что
// не дошло словами (мультимедийный принцип Mayer).
//
// Все SVG — контурные (stroke="currentColor"), цвета наследуются
// от текстовых классов Tailwind: работают в обеих темах и не
// спорят с плитками сборки. Подписи — минимальные (ES-форма +
// короткая RU-метка), полный смысл — в подписи под схемой.
// ============================================================
import { computed } from 'vue'
import { useLocale } from '~/composables/useI18n'
import { schemaById } from '#shared/phrases/concept'

const props = defineProps<{ id: string }>()

const locale = useLocale()
const def = computed(() => schemaById(props.id))
const title = computed(() => def.value?.[locale.value === 'es' ? 'es' : 'ru'] ?? '')
const note = computed(() => def.value?.[locale.value === 'es' ? 'noteEs' : 'noteRu'] ?? '')
</script>

<template lang="pug">
.rounded-xl.text-left(v-if="def" class="bg-base-200/60 p-2 border border-primary/30")
  p.text-xs.font-semibold.text-primary
    AppIcon(name="puzzle" class="mr-1.5 inline-block align-[-0.15em]")
    | {{ title }}

  //- ===== ser/estar: ядро (ser) + оболочка (estar) =====
  svg(v-if="id === 'core-shell'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    circle(cx="90" cy="48" r="17" class="text-primary" stroke="currentColor" stroke-width="2.5" fill="currentColor" fill-opacity="0.15")
    text(x="90" y="53" text-anchor="middle" class="text-primary" font-size="12" font-weight="700" fill="currentColor") ser
    circle(cx="90" cy="48" r="38" class="text-secondary" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4")
    text(x="90" y="94" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") estar
    text(x="210" y="34" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") ядро — всегда
    text(x="210" y="52" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") оболочка — сейчас
    path(d="M160 44h76" class="text-base-content/40" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3")

  //- ===== tener/haber: владелец или «вообще есть» =====
  svg(v-else-if="id === 'owner-exist'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    circle(cx="55" cy="30" r="10" class="text-primary" stroke="currentColor" stroke-width="2")
    path(d="M42 76c0-14 6-24 13-24s13 10 13 24" class="text-primary" stroke="currentColor" stroke-width="2")
    rect(x="72" y="52" width="20" height="16" rx="2" class="text-primary" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.15")
    text(x="55" y="92" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") tener
    text(x="140" y="40" text-anchor="middle" class="text-base-content/40" font-size="16" fill="currentColor") →
    rect(x="180" y="24" width="20" height="16" rx="2" class="text-secondary" stroke="currentColor" stroke-width="2")
    rect(x="210" y="52" width="20" height="16" rx="2" class="text-secondary" stroke="currentColor" stroke-width="2")
    rect(x="240" y="24" width="20" height="16" rx="2" class="text-secondary" stroke="currentColor" stroke-width="2")
    text(x="222" y="90" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") hay
    text(x="222" y="24" text-anchor="middle" class="text-secondary" font-size="18" fill="currentColor" opacity="0.5") ⌣

  //- ===== hay/estar: облако «вообще есть» → точка на карте =====
  svg(v-else-if="id === 'exist-locate'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    rect(x="24" y="26" width="26" height="18" rx="3" class="text-secondary" stroke="currentColor" stroke-width="2" stroke-dasharray="4 3")
    text(x="37" y="86" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") hay un…
    text(x="110" y="42" text-anchor="middle" class="text-base-content/40" font-size="16" fill="currentColor") →
    path(d="M215 24c-9 0-15 6-15 12 0 9 15 26 15 26s15-17 15-26c0-6-6-12-15-12Z" class="text-primary" stroke="currentColor" stroke-width="2")
    circle(cx="215" cy="37" r="4" class="text-primary" fill="currentColor")
    text(x="215" y="86" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") está en…

  //- ===== ir a / futuro: два пути в будущее =====
  svg(v-else-if="id === 'future-path'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    line(x1="24" y1="60" x2="276" y2="60" class="text-base-content/30" stroke="currentColor" stroke-width="1.5")
    circle(cx="40" cy="60" r="5" class="text-base-content" fill="currentColor")
    text(x="40" y="80" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") ahora
    path(d="M46 60h96" class="text-primary" stroke="currentColor" stroke-width="2.5")
    path(d="M142 60l-8-5v10Z" class="text-primary" fill="currentColor")
    text(x="112" y="46" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") voy a…
    path(d="M46 60c60-26 130-26 210-26" class="text-secondary" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4")
    path(d="M256 34l-9-1 5 8Z" class="text-secondary" fill="currentColor")
    text(x="238" y="22" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") comeré

  //- ===== герундий/настоящее: процесс или факт =====
  svg(v-else-if="id === 'process-fact'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    path(d="M24 52c8-14 16-14 24 0s16 14 24 0 16-14 24 0 16 14 24 0" class="text-primary" stroke="currentColor" stroke-width="2.5")
    circle(cx="148" cy="52" r="5" class="text-primary" fill="currentColor")
    text(x="86" y="84" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") está…ando
    text(x="150" y="84" text-anchor="middle" class="text-primary" font-size="10" fill="currentColor") сейчас
    line(x1="180" y1="52" x2="276" y2="52" class="text-secondary" stroke="currentColor" stroke-width="2.5")
    text(x="228" y="84" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") siempre

  //- ===== imperfecto/indefinido: фон и точка =====
  svg(v-else-if="id === 'backdrop-point'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    rect(x="24" y="38" width="140" height="24" rx="12" class="text-secondary" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.12")
    text(x="94" y="54" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") imperfecto
    text(x="94" y="82" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") фон — «вообще»
    circle(cx="220" cy="50" r="8" class="text-primary" fill="currentColor")
    text(x="220" y="82" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") indefinido
    text(x="238" y="30" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") точка — «вчера»

  //- ===== perfecto/indefinido: открытое и закрытое окно =====
  svg(v-else-if="id === 'open-closed'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    path(d="M30 56v-16c0-4 3-7 7-7h100c4 0 7 3 7 7v16" class="text-primary" stroke="currentColor" stroke-width="2")
    line(x1="30" y1="56" x2="144" y2="56" class="text-primary" stroke="currentColor" stroke-width="2")
    text(x="87" y="34" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") he comido
    text(x="87" y="80" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") окно до «сейчас»
    line(x1="160" y1="56" x2="270" y2="56" class="text-base-content/30" stroke="currentColor" stroke-width="1.5" stroke-dasharray="4 3")
    circle(cx="215" cy="56" r="7" class="text-secondary" fill="currentColor")
    text(x="215" y="34" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") comí
    text(x="262" y="72" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") закрыто

  //- ===== indicativo/subjuntivo: реальный и желаемый мир =====
  svg(v-else-if="id === 'real-wish'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    rect(x="24" y="20" width="110" height="52" rx="10" class="text-primary" stroke="currentColor" stroke-width="2.5")
    text(x="79" y="44" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") indicativo
    text(x="79" y="62" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") факт
    rect(x="166" y="20" width="110" height="52" rx="10" class="text-secondary" stroke="currentColor" stroke-width="2.5" stroke-dasharray="6 4")
    text(x="221" y="44" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") subjuntivo
    text(x="221" y="62" text-anchor="middle" class="text-base-content/70" font-size="10" fill="currentColor") желание, сомнение

  //- ===== quiero/gustaría: прямая и мягкая стрелки =====
  svg(v-else-if="id === 'direct-soft'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    text(x="40" y="56" text-anchor="middle" class="text-base-content" font-size="14" font-weight="700" fill="currentColor") yo
    path(d="M64 44h120" class="text-primary" stroke="currentColor" stroke-width="3")
    path(d="M184 44l-10-6v12Z" class="text-primary" fill="currentColor")
    text(x="124" y="32" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") quiero
    path(d="M64 64c40 14 84 14 120 0" class="text-secondary" stroke="currentColor" stroke-width="2" stroke-dasharray="2 4")
    path(d="M184 64l-10-4v9Z" class="text-secondary" fill="currentColor")
    text(x="126" y="86" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") gustaría

  //- ===== lo/le: что и кому =====
  svg(v-else-if="id === 'object-recipient'" viewBox="0 0 300 96" class="w-full max-w-md mx-auto text-base-content" fill="none" role="img" :aria-label="title")
    circle(cx="42" cy="32" r="10" class="text-base-content" stroke="currentColor" stroke-width="2")
    path(d="M30 76c0-12 5-22 12-22s12 10 12 22" class="text-base-content" stroke="currentColor" stroke-width="2")
    rect(x="118" y="38" width="30" height="20" rx="3" class="text-primary" stroke="currentColor" stroke-width="2" fill="currentColor" fill-opacity="0.15")
    text(x="133" y="28" text-anchor="middle" class="text-primary" font-size="11" font-weight="600" fill="currentColor") lo — что
    circle(cx="232" cy="32" r="10" class="text-base-content" stroke="currentColor" stroke-width="2")
    path(d="M220 76c0-12 5-22 12-22s12 10 12 22" class="text-base-content" stroke="currentColor" stroke-width="2")
    text(x="232" y="28" text-anchor="middle" class="text-secondary" font-size="11" font-weight="600" fill="currentColor") le — кому
    path(d="M90 48h24" class="text-primary" stroke="currentColor" stroke-width="2")
    path(d="M114 48l-7-4v8Z" class="text-primary" fill="currentColor")
    path(d="M152 48h62" class="text-secondary" stroke="currentColor" stroke-width="2")
    path(d="M214 48l-7-4v8Z" class="text-secondary" fill="currentColor")

  p.text-xs.mt-1(class="leading-snug text-base-content/70") {{ note }}
</template>
