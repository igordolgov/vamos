#!/bin/bash
# qa-conj-formref.sh — проверка новых правок «Спряжений» (запросы пользователя):
# 1) чип оси под заданием кликабелен: модалка со справкой о форме
#    (тема справочника: «Настоящее время» с таблицей спряжения);
# 2) ось «Императив: вы» — подлежащее «ustedes», форма «hablen/lean»
#    (impU + «-n»), ответ принимается, глосс — «вы»-форма («говорите»);
# 3) автопереход при верном ответе — через 2 секунды, не сразу
#    («чтобы можно было успеть прочитать и запомнить»).
cd /home/z/my-project/vamos
PORT=3100
export PORT
node .output/server/index.mjs > /tmp/vamos-server.log 2>&1 &
SRV=$!
sleep 3
trap "kill $SRV 2>/dev/null" EXIT
curl -s -o /dev/null -w "server: %{http_code}\n" http://localhost:$PORT/ || exit 1
AB="agent-browser"
$AB set device "iPhone 14"

# Карта форм: present-лица (conjugate) + impU-форма «ustedes» (impUForm)
npx tsx - <<'TS' > /tmp/qa-conj-formref-forms.json 2>/dev/null || { echo "FORMS FAILED"; exit 1; }
import { ALL_WORDS } from './shared/data/words'
import { conjugate } from './shared/phrases/es'
import { impUForm } from './shared/conj'
const out: Record<string, Record<string, string>> = {}
for (const w of ALL_WORDS) {
  if (w.pos === 'verb' && w.verb && w.lesson <= 80) {
    const inf = w.verb.refl ?? w.es
    out[inf] = {
      yo: conjugate(w, '1s'), tu: conjugate(w, '2s'), usted: conjugate(w, '3s'),
      nosotros: conjugate(w, '1p'), ustedes: conjugate(w, '3p'),
      impU: impUForm(w), ruImpU: w.verb.ruImpU ?? '',
    }
  }
}
console.log(JSON.stringify(out))
TS

npx tsx scripts/qa-conj-seed.ts > /tmp/qa-conj-seed.json 2>/dev/null || { echo "SEED FAILED"; exit 1; }
python3 - <<'PY'
import json
d = json.load(open('/tmp/qa-conj-seed.json'))
open('/tmp/qa-conj-progress.json','w').write(json.dumps(d['progress'], ensure_ascii=False))
PY

$AB open http://localhost:$PORT/practice > /dev/null
sleep 2
$AB storage local set vamos.progress "$(cat /tmp/qa-conj-progress.json)" > /dev/null
$AB reload > /dev/null
sleep 3

$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'drill open' : 'TILE NOT FOUND' })()"
sleep 2.5

echo "=== 1. СПРАВКА О ФОРМЕ: клик по чипу оси открывает модалку ==="
$AB eval "(() => { const chip = [...document.querySelectorAll('button.btn-xs')].find(x => x.textContent.trim() === 'Настоящее'); chip?.click(); return chip ? 'present pinned' : 'CHIP NOT FOUND' })()"
sleep 1.5
$AB eval "(() => { const badge = document.querySelector('button.badge'); if (!badge) return 'BADGE NOT FOUND'; badge.click(); return 'badge clicked: ' + badge.textContent.trim() })()"
sleep 1
$AB eval "(() => { const d = document.querySelector('dialog'); if (!d) return 'DIALOG NOT FOUND'; return JSON.stringify({ open: d.open, hasTitle: d.textContent.includes('Настоящее время'), hasTable: d.textContent.includes('hablamos') }) })()"
$AB eval "(() => { const d = document.querySelector('dialog'); const x = d?.querySelector('button'); x?.click(); return x ? 'closed' : 'NO CLOSE BTN' })()"
sleep 0.5
$AB eval "(() => { const d = document.querySelector('dialog'); return JSON.stringify({ open: !!d && d.open, emptied: !d || !d.textContent.includes('hablamos'), scrollRestored: document.documentElement.style.overflow === '' }) })()"

echo "=== 2. ОСЬ «ИМПЕРАТИВ: ВЫ»: ustedes + форма ustedes ==="
$AB eval "(() => { const chip = [...document.querySelectorAll('button.btn-xs')].find(x => x.textContent.trim() === 'Императив: вы'); chip?.click(); return chip ? 'impU pinned' : 'CHIP NOT FOUND' })()"
sleep 1.5
python3 - <<'PY'
import json, subprocess, time
forms = json.load(open('/tmp/qa-conj-formref-forms.json'))
ab = ['agent-browser']
def run(*args):
    return subprocess.run(ab + list(args), capture_output=True, text=True).stdout.strip()

for i in range(4):
    q = run('eval', "(() => { const h2 = document.querySelector('h2'); const p = [...document.querySelectorAll('p')].find(x => x.className.includes('font-semibold')); const badge = document.querySelector('button.badge'); return JSON.stringify({ inf: h2?.textContent?.trim(), pron: p?.textContent?.trim(), badge: badge?.textContent?.trim() }) })()")
    try:
        qd = json.loads(json.loads(q))
    except Exception:
        print(json.dumps({'step': i, 'error': 'parse question', 'raw': q}, ensure_ascii=False)); break
    inf, pron = qd.get('inf',''), qd.get('pron','')
    form = forms.get(inf, {}).get('impU') if inf else None
    ok_pron = pron == 'ustedes'
    if not form:
        print(json.dumps({'step': i, 'error': 'no impU form', 'inf': inf, 'pron': pron, 'pronOk': ok_pron}, ensure_ascii=False)); break
    run('eval', f"(() => {{ const inp = document.querySelector('input.input-lg'); if (!inp) return 'NO INPUT'; const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(inp, '{form}'); inp.dispatchEvent(new Event('input', {{ bubbles: true }})); return 'typed {form}' }})()")
    run('eval', "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return b ? 'checked' : 'NO BTN' })()")
    time.sleep(1.0)
    r = run('eval', "(() => { const big = document.querySelector('span.text-2xl.font-bold.text-primary'); const ps = [...document.querySelectorAll('p')].map(x => x.textContent?.trim() ?? ''); return JSON.stringify({ big: big?.textContent?.trim(), lines: ps }) })()")
    try:
        rd = json.loads(json.loads(r))
    except Exception:
        print(json.dumps({'step': i, 'error': 'parse reveal', 'raw': r}, ensure_ascii=False)); break
    big, lines = rd.get('big',''), rd.get('lines',[])
    # глосс императивной оси — «вы»-форма из ruImpU («говорите», «подождите»)
    ru_imp = forms.get(inf, {}).get('ruImpU', '')
    expl = [x for x in lines if x and ru_imp and ru_imp in x]
    ok_big = big == form  # императив — жирная строка без подлежащего
    ok_expl = len(expl) >= 1
    print(json.dumps({'step': i, 'pron': pron, 'pronOk': ok_pron, 'typed': form, 'big': big, 'bigOk': ok_big, 'expl': expl, 'explOk': ok_expl}, ensure_ascii=False))
    run('eval', "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()")
    time.sleep(1.0)
PY

echo "=== 3. АВТОПЕРЕХОД: через 2 секунды, не сразу ==="
$AB eval "(() => { const p = JSON.parse(localStorage.getItem('vamos.progress')); p.settings.autoNext = true; localStorage.setItem('vamos.progress', JSON.stringify(p)); return 'autoNext on' })()"
$AB reload > /dev/null
sleep 3
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return 'drill open' })()"
sleep 2.5
$AB eval "(() => { const chip = [...document.querySelectorAll('button.btn-xs')].find(x => x.textContent.trim() === 'Настоящее'); chip?.click(); return 'present pinned' })()"
sleep 1.5
python3 - <<'PY'
import json, subprocess, time
forms = json.load(open('/tmp/qa-conj-formref-forms.json'))
ab = ['agent-browser']
def run(*args):
    return subprocess.run(ab + list(args), capture_output=True, text=True).stdout.strip()

q = run('eval', "(() => { const h2 = document.querySelector('h2'); const p = [...document.querySelectorAll('p')].find(x => x.className.includes('font-semibold')); return JSON.stringify({ inf: h2?.textContent?.trim(), pron: p?.textContent?.trim() }) })()")
qd = json.loads(json.loads(q))
key = {'yo':'yo','tú':'tu','usted':'usted','nosotros':'nosotros','ustedes':'ustedes'}.get(qd.get('pron',''))
form = forms.get(qd.get('inf',''), {}).get(key)
if not form:
    print('RESULT: FAIL no form', q); raise SystemExit
run('eval', f"(() => {{ const inp = document.querySelector('input.input-lg'); const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(inp, '{form}'); inp.dispatchEvent(new Event('input', {{ bubbles: true }})); return 'typed' }})()")
run('eval', "(() => { [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить')?.click(); return 'checked' })()")
time.sleep(0.5)
next_btn = "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); return b ? 'yes' : 'no' })()"
at_05 = run('eval', next_btn)
time.sleep(1.0)  # ~1.5s после ответа — «сразу» было бы уже gone (старый таймер 1.1s)
at_15 = run('eval', next_btn)
time.sleep(1.2)  # ~2.7s — автопереход уже случился
at_27 = run('eval', next_btn)
check_btn = run('eval', "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); return b ? 'yes' : 'no' })()")
# agent-browser печатает скаляры с кавычками — сравниваем с ними
yes = ('"yes"', 'yes')
no = ('"no"', 'no')
ok = at_05 in yes and at_15 in yes and at_27 in no and check_btn in yes
print(json.dumps({'t0.5s': at_05, 't1.5s': at_15, 't2.7s': at_27, 'newQuestion': check_btn}))
print('RESULT:', 'ALL OK' if ok else 'FAIL')
PY
