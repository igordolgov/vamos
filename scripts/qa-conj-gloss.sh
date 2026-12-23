#!/bin/bash
# qa-conj-gloss.sh — проверка «внизу показывало "usted gana — Вы выигрываете",
# а не "gana — выигрывает"» (запрос пользователя):
# 1) ось «Настоящее» закреплена чипом; верная форма введена честно;
# 2) жирная строка ответа — С ПОДЛЕЖАЩИМ (местоимение + форма);
# 3) строка перевода — русский глосс С ЛИЦОМ (Я/Ты/Вы/Мы + форма),
#    не голая он-форма («выигрывает») и не дубль испанской формы.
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

# Карта es-инфинитив → формы по лицам (тот же conjugate(), что в дрилле)
npx tsx - <<'TS' > /tmp/qa-conj-forms.json 2>/dev/null || { echo "FORMS FAILED"; exit 1; }
import { ALL_WORDS } from './shared/data/words'
import { conjugate } from './shared/phrases/es'
const out: Record<string, Record<string, string>> = {}
for (const w of ALL_WORDS) {
  if (w.pos === 'verb' && w.verb && w.lesson <= 80) {
    const inf = w.verb.refl ?? w.es
    out[inf] = {
      yo: conjugate(w, '1s'), tu: conjugate(w, '2s'), usted: conjugate(w, '3s'),
      nosotros: conjugate(w, '1p'), ustedes: conjugate(w, '3p'),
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

echo "=== 1. ЗАПУСК ДРИЛЛА + ОСЬ «НАСТОЯЩЕЕ» ==="
$AB eval "(() => { const b = [...document.querySelectorAll('button.glass-card')].find(x => x.textContent.includes('Спряжения')); b?.click(); return b ? 'clicked' : 'NOT FOUND' })()"
sleep 2.5
$AB eval "(() => { const chip = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Настоящее'); chip?.click(); return chip ? 'axis pinned' : 'CHIP NOT FOUND' })()"
sleep 1.5

echo "=== 2. 5 ВОПРОСОВ: верный ввод → жирная строка + перевод ==="
python3 - <<'PY'
import json, subprocess
forms = json.load(open('/tmp/qa-conj-forms.json'))
ab = ['agent-browser']
def run(*args):
    return subprocess.run(ab + list(args), capture_output=True, text=True).stdout.strip()

pron_key = {'yo':'yo','tú':'tu','usted':'usted','nosotros':'nosotros','ustedes':'ustedes'}
results = []
for i in range(5):
    q = run('eval', "(() => { const h2 = document.querySelector('h2'); const p = [...document.querySelectorAll('p')].find(x => x.className.includes('font-semibold')); return JSON.stringify({ inf: h2?.textContent?.trim(), pron: p?.textContent?.trim() }) })()")
    try:
        qd = json.loads(json.loads(q))
    except Exception:
        results.append({'step': i, 'error': 'parse question', 'raw': q}); break
    inf, pron = qd.get('inf',''), qd.get('pron','')
    key = pron_key.get(pron)
    form = forms.get(inf, {}).get(key) if key else None
    if not form:
        results.append({'step': i, 'error': 'no form', 'inf': inf, 'pron': pron}); break
    run('eval', f"(() => {{ const inp = document.querySelector('input.input-lg'); if (!inp) return 'NO INPUT'; const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set; setter.call(inp, '{form}'); inp.dispatchEvent(new Event('input', {{ bubbles: true }})); return 'typed {form}' }})()")
    run('eval', "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Проверить'); b?.click(); return b ? 'checked' : 'NO BTN' })()")
    import time; time.sleep(1.2)
    r = run('eval', "(() => { const big = document.querySelector('span.text-2xl.font-bold.text-primary'); const ps = [...document.querySelectorAll('p')].map(x => x.textContent?.trim() ?? ''); return JSON.stringify({ big: big?.textContent?.trim(), lines: ps }) })()")
    try:
        rd = json.loads(json.loads(r))
    except Exception:
        results.append({'step': i, 'error': 'parse reveal', 'raw': r}); break
    big = rd.get('big','')
    lines = rd.get('lines',[])
    expl = [x for x in lines if x and ('Я ' in x or 'Ты ' in x or 'Вы ' in x or 'Мы ' in x)]
    ok_big = big == f"{pron} {form}"
    ok_expl = len(expl) == 1
    results.append({'step': i, 'pron': pron, 'typed': form, 'big': big, 'bigOk': ok_big, 'expl': expl, 'explOk': ok_expl})
    run('eval', "(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Дальше'); b?.click(); return 'next' })()")
    time.sleep(1.0)

print(json.dumps(results, ensure_ascii=False, indent=1))
bad = [r for r in results if r.get('error') or not r.get('bigOk') or not r.get('explOk')]
print('RESULT:', 'FAIL ' + json.dumps(bad, ensure_ascii=False) if bad else 'ALL OK')
PY
