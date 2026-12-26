// ============================================================
// useHintFading — затухающие подсказки (fading guidance, Renkl и
// Atkinson — один из самых надёжных эффектов в обучении): на A1/A2
// служебные скобки-подсказки показываются («вы (вежл.)», «(какой-то)
// автобус», «(la) mesa»), на B1/B2 — скрываются целиком: подсказка
// затухает, остаётся само задание.
//
// Смысловые скобки переводов не трогаются никогда — «курица (мясо)»,
// «быть (постоянный признак)»: там скобка часть значения, а не
// метка (фильтры — в stripRuHints, shared/phrases/ru.ts).
// ============================================================
import { computed } from 'vue'
import { stripRuHints } from '#shared/phrases/ru'
import { useProgress } from './useProgress'

export function useHintFading() {
  const { progress } = useProgress()
  const hintsOn = computed(() => {
    const level = progress.value.settings.level ?? 'a1'
    return level !== 'b1' && level !== 'b2'
  })
  /** Промпт с учётом затухания: на B1/B2 — без служебных скобок */
  function fade(prompt: string): string {
    return hintsOn.value ? prompt : stripRuHints(prompt)
  }
  return { fade, hintsOn }
}
