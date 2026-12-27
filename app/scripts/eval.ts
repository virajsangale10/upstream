// npm run eval: replays the planted errors and prints recall / precision per rule.
import { generateCompany } from '../src/data/generate'
import { buildScenarios } from '../src/data/scenarios'
import { evaluate } from '../src/engine/evaluate'
import { AS_OF } from '../src/rules/packs'

const co = generateCompany()
const scenarios = buildScenarios(co)
const r = evaluate(co, scenarios)
const pct = (x: number) => `${(x * 100).toFixed(1)}%`

console.log(`\nUpstream eval · ${co.name} · ${co.employees.length} records + ${scenarios.length} pay-change scenarios`)
console.log(`Planted errors: ${r.tp + r.fn}\n`)
console.log('| Rule | Caught | Missed | False positives |')
console.log('|---|---|---|---|')
for (const row of r.rows) console.log(`| ${row.ruleId} | ${row.tp} | ${row.fn} | ${row.fp} |`)
console.log(`\nRecall:    ${pct(r.recall)}  (${r.tp}/${r.tp + r.fn})`)
console.log(`Precision: ${pct(r.precision)}  (${r.tp}/${r.tp + r.fp})`)
if (r.misses.length) console.log('\nMissed:', r.misses.join(', '))
if (r.falseAlarms.length) console.log('False alarms:', r.falseAlarms.join(', '))
console.log('\nCalibration (unadjusted mean hourly gap vs target):', JSON.stringify(co.calibration))

// Baseline: a naive run-time checker (today's rules for every change; any gap ≥ 5% fires).
const b = evaluate(co, scenarios, { ruleDate: AS_OF, naiveGap: true, ignoreHeadcount: true })
console.log('\nBaseline (naive checker: ignores start dates, gap direction and company size)')
console.log('| Rule | Caught | Missed | False positives |')
console.log('|---|---|---|---|')
for (const row of b.rows) console.log(`| ${row.ruleId} | ${row.tp} | ${row.fn} | ${row.fp} |`)
console.log(`Recall ${pct(b.recall)} · Precision ${pct(b.precision)}`)
if (b.misses.length) console.log('Missed:', b.misses.join(', '))
if (b.falseAlarms.length) console.log('False alarms:', b.falseAlarms.join(', '))
