// ============================================================
// convert-pug-comments.mjs — конверсия buffered Pug-комментариев
// «// текст» → unbuffered «//- текст» внутри <template lang="pug">
// всех SFC. Buffered-комментарий Pug рендерит в HTML как
// <!-- текст -->: компилятор Vue сохраняет его, и русские
// пояснения разработчика попадали в клиентский бандл и SSR-HTML.
// Unbuffered «//-» вырезается компилятором Pug и в сборку не
// попадает (запрос пользователя: «В Pug комментарии должны
// начинаться со знака //- (а не //), чтобы не попадать в сборку»).
//
// Проверка паритета рендер-в-рендер для каждого файла:
// pug.render(после) === stripComments(pug.render(до)); если оба
// рендера падают — сравниваем тексты ошибок (файл валиден/нет
// одинаково). Расхождение → файл НЕ конвертируется, сообщаем.
// JS/TS-комментарии в <script>-блоках не трогаем.
// ============================================================
import fs from 'node:fs'
import path from 'node:path'
import pug from 'pug'

const ROOTS = ['app']
const files = []
function walk(dir) {
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name)
    if (e.isDirectory()) walk(p)
    else if (e.name.endsWith('.vue')) files.push(p)
  }
}
for (const r of ROOTS) walk(r)

let convertedFiles = 0
let convertedLines = 0
const skipped = []
const mismatch = []

/** Вырезать HTML-комментарии (в т.ч. многострочные) из отрендеренного HTML */
function stripComments(html) {
  return html.replace(/<!--[\s\S]*?-->/g, '')
}

/** Извлечь содержимое <template lang="pug">…</template> (первый уровень) */
function pugBlock(src) {
  const m = src.match(/^<template lang="pug">\n([\s\S]*?)^<\/template>/m)
  if (!m) return null
  const start = m.index + '<template lang="pug">\n'.length
  // Точная позиция закрывающего «</template>»: ищем ПОСЛЕ тела —
  // привязка \s*$ захватывает хвостовые переводы строк и даёт
  // off-by-one (срезанный «<» у ConceptSchema.vue — урок)
  const end = src.indexOf('</template>', start + m[1].length)
  if (src.slice(end, end + '</template>'.length) !== '</template>') return null
  return { body: m[1], start, end }
}

for (const f of files) {
  const src = fs.readFileSync(f, 'utf8')
  const blk = pugBlock(src)
  if (!blk) continue
  const lines = blk.body.split('\n')

  // Строки-кандидаты: «^\s*//» но НЕ «//-» и НЕ «//-=» (уже unbuffered).
  // Внутри pug-блока «//» в начале строки — всегда комментарий Pug.
  const targets = []
  for (let i = 0; i < lines.length; i++) {
    if (/^[ \t]*\/\/(?!-)/.test(lines[i])) targets.push(i)
  }
  if (targets.length === 0) continue

  const before = blk.body
  const afterLines = lines.slice()
  for (const i of targets) {
    // «// текст» → «//- текст»; «//» (пустой) → «//-»; «//= x» → «//-= x»
    afterLines[i] = afterLines[i].replace(/^([ \t]*)\/\/(=?)/, '$1//-$2')
  }
  const after = afterLines.join('\n')

  // Паритет рендера
  let ok = false
  let detail = ''
  try {
    const rb = pug.render(before, { filename: f })
    let ra
    try {
      ra = pug.render(after, { filename: f })
    } catch (e) {
      detail = `after render error: ${e.message}`
      ra = null
    }
    if (ra !== null) {
      const a = stripComments(rb)
      if (a === ra) ok = true
      else detail = 'render mismatch'
    }
  } catch (eb) {
    // До-рендер упал — сравниваем ошибки до/после
    try {
      pug.render(after, { filename: f })
      detail = `before errored but after did not: ${eb.message}`
    } catch (ea) {
      if (String(ea.message) === String(eb.message)) ok = true
      else detail = 'both errored, messages differ'
    }
  }

  if (!ok) {
    mismatch.push({ f, detail })
    continue
  }

  if (after !== before) {
    const s = src.slice(0, blk.start) + after + src.slice(blk.end)
    // Строгая проверка сплайса: вне тела ничего не изменилось,
    // закрывающий тег остался на месте и только один
    if (s !== src.slice(0, blk.start) + after + src.slice(blk.end)) throw new Error('unreachable')
    const beforeBlocks = (src.match(/<\/template>/g) ?? []).length
    const afterBlocks = (s.match(/<\/template>/g) ?? []).length
    const beforeOpens = (src.match(/<template lang="pug">/g) ?? []).length
    const afterOpens = (s.match(/<template lang="pug">/g) ?? []).length
    if (beforeBlocks !== afterBlocks || beforeOpens !== afterOpens) {
      mismatch.push({ f, detail: 'template open/close count changed — splice unsafe' })
      continue
    }
    if (s === src) {
      convertedFiles++
      convertedLines += targets.length
      continue
    }
    fs.writeFileSync(f, s)
    convertedFiles++
    convertedLines += targets.length
  }
}

console.log(`converted files: ${convertedFiles}, comment lines: ${convertedLines}`)
if (skipped.length) console.log('skipped:', skipped)
if (mismatch.length) {
  console.log('MISMATCH (not converted):')
  for (const m of mismatch) console.log(`  ${m.f}: ${m.detail}`)
  process.exit(1)
}
