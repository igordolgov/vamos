// ============================================================
// test/components/concept-schema.spec.ts — адаптивные схемы
// концептов (ConceptSchema.vue): все схемы реестра рисуются
// (SVG + двуязычные подписи), неизвестный id — компонент молчит.
// ============================================================
import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import ConceptSchema from '../../app/components/ConceptSchema.vue'
import { CONCEPT_SCHEMAS } from '../../shared/phrases/concept'

describe('ConceptSchema: все схемы реестра', () => {
  it('каждая схема рисуется: заголовок, SVG и примечание', () => {
    for (const def of CONCEPT_SCHEMAS) {
      const w = mount(ConceptSchema, { props: { id: def.id } })
      expect(w.find('svg').exists(), `svg для ${def.id}`).toBe(true)
      expect(w.text()).toContain(def.ru)
      expect(w.text()).toContain(def.noteRu)
      w.unmount()
    }
  })

  it('неизвестный id — компонент не рисуется (v-if по резолверу)', () => {
    const w = mount(ConceptSchema, { props: { id: 'нет-такой' } })
    expect(w.find('svg').exists()).toBe(false)
    expect(w.text()).toBe('')
    w.unmount()
  })
})
