# Upstream: product doc

**By** Viraj Sangale · **Status:** working demo with made-up data, not tested with users · December 2026

## 1. The problem

Pay data comes from many people: managers enter raises, recruiters send offers, HR sets up new joiners. Payroll sees mistakes later, when there is less time to fix them.

**What I have:** published surveys and audits, listed in [docs/LAWS_AND_DATA.md](docs/LAWS_AND_DATA.md). Most of the surveys come from companies that sell payroll software.
**What I do not have:** a conversation with a payroll or HR person. So "this happens often enough to pay for" is a guess.

## 2. Who it is for

One person: the **payroll lead at a company with staff in several countries**. Managers and HR enter the change. The payroll lead is the one who pays for the mistake.

## 3. The main choice

| Option | Good | Bad | Decision |
|---|---|---|---|
| Check the whole payroll before payday | No change to how people work | Late, and payroll tools already do it | No |
| **Check each change as it is entered, using the law on its start date** | Time to fix it, and the person who entered it sees why | Must sit inside the tool where pay is entered | **Chosen** |
| Ask an AI model if a change is legal | Handles any law quickly | Can be wrong with confidence, and the answer can change | No |

**What I gave up:** depth. Minimum pay is covered in 20 countries, each with a source, but not state, sector or youth rates. The other rules cover only the EU, Germany and India.

## 4. Rules for the design

1. Say what is wrong first, then the options, then the law.
2. A legal minimum can only be fixed, never waved through.
3. A pay-gap warning is a question, not a "no". Lowering the raise is the last option, because the aim of the law is fair pay, not smaller raises.
4. A written reason must be something another person can check. The app refuses gender, family leave, "they asked for more", and vague text.
5. If a group has fewer than 3 men or 3 women, its average pay is hidden.
6. Nothing changes pay by itself.

## 5. What already exists

Deel, Remote, Rippling, Papaya Global, HiBob and Personio sell payroll or HR tools for several countries. Pay-gap reporting tools exist too. I have read about these but not used them, so I cannot say none of them checks a raise by its start date. Finding out is part of the interviews.

## 6. Not building

- **Full payroll or tax calculation.** Others do it well.
- **AI that decides.** Pay and law need the same answer every time.
- **Leavers, bonuses, bank changes.** Useful, but raises and offers test the idea.
- **Laws that update by themselves.** I check the rates by hand and show the date. Doing this for real needs a paid data source or a legal team.
- **Reading a whole law.** The file upload only finds minimum pay amounts, start dates and a weekly hours limit. A person confirms them.

## 7. What a self-review changed

In December 2026 I checked this project against a strict list of rules. It did badly, so I fixed these:

| Before | What was wrong | After |
|---|---|---|
| Pay-gap rule ran in every EU office | It covers employers with 100+ people. The Dutch office has 40 | Small offices are told it does not apply, and 4 test cases prove it |
| Lead example: cut Lena's raise from €84,000 to €73,900 | It told a manager to pay someone less to meet an equal-pay rule | Lead example is a minimum-wage mistake. Cutting a raise is now the last option |
| Any 10 letters counted as a written reason | "aaaaaaaaaa" was saved as evidence | Reasons need something checkable |
| "100% recall and precision" | I wrote the rules and the answers | Said plainly, next to the result |
| A Spain rule about extra payments, too narrow for a first look | Most visitors do not run payroll in Spain | Minimum pay in 20 countries, plus your own law from a file |
| German minijob limit and Indian pension ceiling were out of date | Both had changed since I first read them | Updated on 27 December, with the new sources |

## 8. How I would know it works

Nothing is measured yet. First step: 5 payroll or HR people.

| Question | I would continue if |
|---|---|
| Did a wrong raise or offer reach payroll in the last 3 months? | 3 of 5 can describe one |
| Can they settle Jonas's raise without help? | 4 of 5, within 2 minutes |
| Do they agree with the rules shown? | No "must fix" is wrong |
| Where would this need to live? | 3 of 5 name the same place |

These limits are my own choice. **I would stop** if they say their HR system already blocks this.

## 9. Risks

| Risk | What I would do |
|---|---|
| A rule is out of date | Each rule has a start date, a source and the date it was last read. A payroll expert must review before real use |
| Too many warnings | Only "must fix" blocks. Count how often warnings are ignored |
| Gender and pay data are sensitive | Show group gaps, never a colleague's pay |
| Managers use the pay-gap warning to refuse raises | Option order, wording, and a review of raises that were lowered |
