# Upstream

**Checks a raise or job offer against the law on the day it starts, while someone is still typing it.**

**[Live demo](https://virajsangale10.github.io/upstream/)** · works on phone and laptop, no login · **[Product doc](PRD.md)** · **[Laws and sources](docs/LAWS_AND_DATA.md)**

Product and design by Viraj Sangale. Code written with Claude Code. All people and pay are made up. No payroll team has tested it yet, and it is not legal advice.

## The idea in one example

Tom gives Jonas, a warehouse worker in Germany, a 1% raise: €28,912 to €29,201 a year, starting 1 January 2027.

- That is €14.04 an hour. Today's minimum wage is €13.90, so it looks fine.
- On 1 January the minimum becomes €14.60. The raise is illegal on its first day.
- Upstream checks the law **on the start date**, says what is wrong, and offers the lowest pay that works: €30,368.

![Upstream checking a UK salary against the minimum wage on its start date](docs/home.jpg)

## What it checks

| Where | Check | What happens |
|---|---|---|
| 20 countries | Minimum pay on the start date, with the next announced rate | Must fix |
| Your own law | Upload a PDF or Word file and check the amounts it finds | Must fix |
| Germany | Minijob limit, €603 a month in 2026 and €633 from 2027 | Warning |
| India | Basic pay under half of total pay (no national minimum wage figure, so this is checked instead) | Warning |
| EU offices with 100+ people | Raise moves the pay gap in a job group to 5% or more | Needs a decision |

The 20 countries are Australia, Belgium, Brazil, Canada (federal), France, Germany, Greece, India, Ireland, Japan (Tokyo), Mexico, Netherlands, New Zealand, Poland, Portugal, South Africa, South Korea, Türkiye, United Kingdom and United States (federal). Each rate was checked on 27 December 2026 and has a source link. They do not update by themselves. State, province, sector and youth rates are not included, and the app says so for each country.

**Reading a law file uses fixed patterns, not AI.** It looks for minimum pay amounts, start dates and a weekly hours limit, shows the sentence each one came from, and waits for you to confirm. It does not understand the rest of the law. Scans do not work. The file stays in your browser.

**A pay-gap warning does not mean the raise is wrong.** The person can explain it, plan raises for the lower-paid group, or change the amount. Cutting the raise is listed last on purpose.

EU countries write this law into their own rules, and many are late. The demo uses the EU text, not each country's version.

## What is real and what is not

| Real | Made up |
|---|---|
| Published laws, from government pages where I could, otherwise news and law firms | The company, its 330 people and their pay |
| The rules and the pay-gap maths, which run in your browser | Sending to payroll, and messages to managers |

There is **no AI in the app**. Every sentence is a template and every decision comes from a rule.

## Tests, and what they do not prove

```bash
cd app
npm install
npm test          # laws, reading a law, fixes, reasons, pay-gap maths
npm run eval      # 32 planted mistakes
npm run dev
```

The rules catch all 32 mistakes I planted. A simpler checker that ignores start dates, the direction of the gap and company size misses 2 and raises 7 false alarms.

**Do not read that as 100% accurate.** I wrote both the rules and the answers. That already hid one real mistake: the first version flagged pay gaps in a 40-person office, though the EU rule starts at 100 people. My test had the same mistake, so it passed. The next step is test cases written by someone who runs payroll.

## Files

```
app/src/rules/laws.ts       minimum pay in 20 countries
app/src/rules/findLaw.ts    finds pay amounts in a law file
app/src/rules/packs.ts      the other laws: value, start date, source
app/src/engine/             the checks and the fixes
app/tests/, app/scripts/    tests and planted mistakes
PRD.md                      problem, choices, risks, what I would test
```
