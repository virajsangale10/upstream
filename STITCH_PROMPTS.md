# Stitch prompts: Upstream v3 (easy to use, details when you want them)

**How to use this file**
1. In Stitch, choose **Web**. Paste **prompt 0**.
2. Paste one screen prompt at a time, in order. If the style drifts, paste prompt 0 again above it.
3. For each screen, export the picture and the code into `design/`, using the name shown in the heading.

All names and numbers come from the app's demo data, so please keep them.

| Must have | Nice to have |
|---|---|
| 1 To do · 2 Fix a problem · 3 Write a reason · 4 Must fix · 5 Ready and done · 6 New pay change · 7 Law changes · 8 Pay gaps | 9 Rule book · 10 Welcome · 11 Send back · 12 Help · 13 Phone |

---

## 0. Style (paste first)

```
Design a desktop web app called Upstream, 1440px wide. It checks every pay change (a raise or a job offer) against the law before it reaches payroll. Users are HR and payroll people who are not lawyers. A first-time user must know what to do within 5 seconds.

RULES FOR EVERY SCREEN
- One main question per screen and only one solid button.
- Short, plain words. No law codes, ticket numbers or short forms in the main view. Write "level 4", not "L4". Write "Germany", not "DE".
- Order: first the answer, then what you can do, then details.
- Details (law name, maths, history) sit in closed rows with a small arrow at the bottom of the screen.
- Never show a greyed-out button without a sentence next to it saying what is missing.
- Use an icon and a word for every status, never colour alone.

LOOK
Calm, light, lots of space. Page #F7FAF8, cards #FFFFFF, thin lines #DDE5E2, text #181C1C, secondary text #3E4947. Main colour teal #005C55, soft teal #E3F2EF. Orange for "decide" (#B45309 on #FEF3C7). Red for "must fix" (#B91C1C on #FEF2F2). Rounded corners 12px. No gradients, almost no shadows.
Text: Inter, body 15px, never smaller than 13px. Page titles and big numbers: Instrument Serif, 32px. JetBrains Mono only for law codes inside open details.

TOP BAR ON EVERY SCREEN (no sidebar)
Left: teal shield logo and "Upstream". Then four links: To do (with a small count "4"), Law changes, Pay gaps, Rule book. Right: a switch "Show details" (off), a "?" Help button.
Content is centred, at most 960px wide. Screens about one pay change are 760px wide.
```

---

## 1. To do (home) → `01-todo`

```
Screen: To do. This is the home page. Highlight "To do" in the top bar.

Title: "4 pay changes need you". Below: "Northwind Labs. 1 more is ready to approve." Top right solid teal button: "+ Check a pay change".

Filter pills: "All 5", "Must fix 2", "Decide 2", "Ready 1", "Waiting 0", "Done 0". "All" is on. A small search box on the right.

A list of 5 wide rows, most urgent first. Each row: status icon and word on the left; person's name in bold with job and country below; pay in the middle (old → new); one short sentence saying what is wrong; an arrow on the right. The whole row can be clicked.
1. Must fix (red) | Jonas Hartmann, Warehouse Associate, Germany | €28,912 → €29,201 | "Below the legal minimum wage" | Starts 1 Jan 2027
2. Must fix (red) | Elena Pérez, Account Manager, Spain | €36,500 → €37,960 | "Two extra payments are missing" | Starts 1 Dec 2026
3. Decide (orange) | Lena Fischer, Senior Engineer, Germany | €72,000 → €84,000 | "Pushes the pay gap to 6.2%" | Starts 1 Jan 2027
4. Decide (orange) | Meera Patel, Product Designer, India | ₹15,59,000 → ₹16,21,360 | "Basic pay is under half of total pay" | Starts 1 Dec 2026
5. Ready (teal) | Ruben Jansen, Senior Product Manager, Netherlands | €74,600 → €76,092 | "All checks passed" | Starts 1 Dec 2026

Under the list, heading "Coming up" with two quiet cards side by side:
- "German minimum wage goes up on 1 Jan 2027. 22 people need a look." link "See who"
- "2 job groups have a pay gap with no written reason." link "Add reasons"
```

## 2. Fix a problem (main screen) → `02-fix`

```
Screen: one pay change that needs a decision. One column, 760px wide.

Top: link "← To do". On the right: "3 of 5" with small previous and next arrows.

Title: "Raise for Lena Fischer" (name in italic). Below: "Senior Engineer, Berlin. Entered by Tom Becker."

Card "The change", three parts in one row: "Now €72,000" → "New" editable box with "€84,000" (small "+16.7%") → "Starts" editable date "1 Jan 2027". Small text: "Change a number and the checks run again."

Orange banner, the most visible thing on the page. Icon, big title "This pushes the pay gap to 6.2%", then "In level 4 jobs in Germany, women earn more than men on average. This raise moves the gap from 4.6% to 6.2%. At 5% or more, EU law expects a fair reason that has nothing to do with gender."
Inside the banner, a simple gap bar from 0% to 10%: dot "Now 4.6%", dot "After 6.2%", dashed line "5% limit".

Heading "What do you want to do?" Three large option cards with radio buttons. None is chosen yet:
1. "Change pay to €73,900 a year". Small: "The gap becomes 4.9%. No written reason needed."
2. "Keep €84,000 and write a reason". Small: "We save it as evidence. Takes about a minute."
3. "Send it back to Tom". Small: "We write the message. You can edit it."

Then three closed rows with arrows: "All 3 checks (2 passed)", "How the gap is worked out", "History". Then a small line "Ask a question" with two chips: "What is the most I can pay?" and "What happens if we do nothing?"

Fixed bar at the bottom: left text "1 thing left to decide". Right: button "Approve", not active, with "Pick an option above first" beside it.
```

## 3. Write a reason → `03-reason`

```
Same screen as before (Raise for Lena Fischer). Option 2 "Keep €84,000 and write a reason" is now chosen and open. The other two options are smaller and closed. The orange banner is one line: "This pushes the pay gap to 6.2%".

Inside the open option:
- "Why is this raise fair?" Four chips with icons: "Performance" (chosen), "Market pay", "Bigger job", "Time in the job".
- Question: "What rating or result, and for which period?" Empty text box with grey hint "For example: rated 'exceeds' in the 2026 review".
- Soft teal box "What we will save": "Pay for Lena Fischer is based on performance: ______. The same test applies to everyone in this group, whatever their gender."
- Small text with an info icon: "Only write what you can prove. Lena may ask to see how pay is decided."
- Button "Save reason".

Bottom bar: "1 thing left: save your reason" and "Approve", not active.

Also show the closed row "All 3 checks" opened: "Pay gap crosses 5%" (orange), "Above the minimum wage: €40.38 an hour, the minimum is €14.60" (check), "Raise is within company policy: 16.7%, the limit is 25%" (check). Each row has a small law name, such as "Directive (EU) 2023/970, Art. 10", and a "Source" link. The company policy row says "Company policy, not a law" and has no link.
```

## 4. Must fix → `04-must-fix`

```
Same layout as the pay change screen, but the change breaks the law.

Title: "Raise for Jonas Hartmann". Below: "Warehouse Associate, Germany. 40 hours a week. Entered by Tom Becker."
Card "The change": Now €28,912 → New €29,201 (+1.0%) → Starts 1 Jan 2027.

Red banner: "This is below the legal minimum wage". Text: "It works out to €14.04 an hour. On 1 Jan 2027 the minimum in Germany is €14.60 an hour." Below, a small two-bar picture: "This pay €14.04" and "Minimum €14.60".
A soft note: "It would be fine today (€13.90). The rule changes on the day this raise starts."

Heading "How do you want to fix it?" Two option cards:
1. "Change pay to €30,368 a year", with a small "Quickest fix" tag. Small: "The lowest amount that meets the minimum wage."
2. "Send it back to Tom". Small: "We write the message. You can edit it."

There is no "approve anyway" option. Closed rows: "All 3 checks (2 passed)", "History".
Bottom bar: "Must be fixed before you can approve" and "Approve", not active.
```

## 5. Ready and done → `05-ready-done`

```
Show two states of the pay change screen, side by side.

State A, ready: "Raise for Lena Fischer". Now €72,000 → New €73,900 (+2.6%). A small line under the card: "You changed pay from €84,000 to €73,900." with a link "Put back". Teal banner with a check: "Good to go. Nothing is stopping this pay change." Row "All 3 checks passed" (closed). Bottom bar: left "Send it back instead" link, right solid teal "Approve".

State B, approved: the number boxes are plain text. Soft teal banner: "Approved. The level 4 pay gap in Germany is now 4.9%." Row "History" is open with a short timeline: "Tom Becker entered a raise, 09:14", "Upstream ran 3 checks", "You changed pay to €73,900", "You approved it". Solid button "Next: Meera Patel". Link "Back to To do". At the bottom, a dark pop-up message: "Approved: Lena Fischer" with an "Undo" button.
```

## 6. New pay change → `06-new`

```
Screen: Check a pay change. Two columns: form on the left (60%), live result on the right (40%).

Title: "Check a pay change". Below: "We check it while you type. Nothing is saved until you press Save."

Form: two big tabs "Raise" (on) and "New hire or offer".
Raise tab: step 1 "Who?" search box "Type a name", with a result chosen: "Lena Fischer, Senior Engineer, Berlin. Now €72,000". Step 2 "New yearly pay": box "€84,000", with quick chips "+2%", "+5%", "+10%". Step 3 "When does it start?": date box "1 Jan 2027". A closed row "More options: entered by".

Right, card that stays in view, title "Live result": orange icon, "This pushes the pay gap to 6.2%", one sentence "You can still go ahead. You will pick an option on the next page.", then a list: orange "Pay gap", check "Minimum wage", check "Company policy".

Solid button below the form: "Save and continue". Link: "Cancel".

Also show a small second picture of the "New hire or offer" tab: Name, Country, Level, Job title, Weekly hours, Yearly pay, Start date, and "Gender (optional)" with the help text "Only used for the group average. You can leave this blank."
```

## 7. Law changes → `07-law-changes`

```
Screen: Law changes. Title: "What's changing, and who it affects". Below: "3 changes are coming up."

Three large stacked cards, soonest first. The first is open.

Card 1 (open): left, date block "1 Jan 2027". Title "German minimum wage goes up". Big numbers "€13.90 → €14.60 an hour". Tag "Confirmed". Three short facts in a row: "22 people are below it", "+€21,704 a year", "4 of them have minijobs". Solid button: "Create 18 raises". Below it: "The other 4 have minijobs. A raise would take them over the €603 monthly limit, so decide each one." with a link "Decide 4 minijobs".
Below, a small table with 4 rows and "Show all 22": Name | Now | Needs | Cost a year | action link.
Maximilian Koch | €13.17 | €14.60 | €2,967 | "Create raise"
Mia Klein | €13.44 | €14.60 | €2,421 | "Create raise"
Katharina Wolf | €13.70 | €14.60 | €1,864 | "Create raise"
Jonas Hartmann | €13.90 | €14.60 | €1,456 | "Open, already on your list"
The first three also have a small red tag "Too low today" (today's minimum is €13.90).

Card 2 (closed): "7 Jun 2027. First EU pay-gap report is due". "1 of our 3 EU offices must report: Germany. 2 job groups still need a written reason." link "Go to Pay gaps".
Card 3 (closed): "Date not set. India: basic pay counts as at least half of total pay". Tag "Rules not final". "5 people affected." link "See who".
```

## 8. Pay gaps → `08-pay-gaps`

```
Screen: Pay gaps. Title: "2 job groups still need a reason". Below: "4 groups have a gap of 5% or more between men and women. 2 already have a written reason."

Section "Do these first", two cards:
Card 1: "Level 5 jobs in Germany". Big "6.2%". Sentence: "Men earn more. 9 men average €47.40 an hour, 7 women average €44.46." Two choices next to each other: solid "Write a reason"; outlined "Close the gap, about €9,006 a year". Small text: "Estimate: raises women's average pay until the gap is 4.9%."
Card 2: "Level 2 jobs in the Netherlands". Big "7.3%". Sentence: "Men earn more. Average pay is hidden because a group has fewer than 3 people." Outlined buttons: "Write a reason" and "Close the gap, about €3,309 a year".

Section "All groups": simple table. Rows level 1 to level 6, columns Germany, Spain, Netherlands. Plain numbers; only cells of 5% or more have a colour, an icon and a word.
Level 1: 0.5% | 2.8% | 4.6% women ahead
Level 2: 0.2% women ahead | 1.2% women ahead | 7.3% Needs a reason
Level 3: 2.9% | 5.3% Has a reason | 3.6%
Level 4: 4.6% women ahead | 0.8% | 3.2% women ahead
Level 5: 6.2% Needs a reason | 3.0% women ahead | 0.3% women ahead
Level 6: 0.2% | 1.3% women ahead | 5.3% Has a reason
Text under it: "Men earn more unless it says 'women ahead'."

Section "When do we report?": three small cards. "Germany, 151 people: first report by 7 Jun 2027". "Spain, 103 people: first report by 7 Jun 2031". "Netherlands, 40 people: no report needed". Outlined button: "Preview report".
Closed row: "How is a pay gap worked out?"
```

## 9. Rule book → `09-rule-book`

```
Screen: Rule book. Title: "Every rule we check". Below: "Real laws with a source. Last checked 28 Nov 2026. This is not legal advice."

Big search box "Search, for example: minimum wage". Filter pills: All, EU, Germany, Spain, India, Netherlands.

A list grouped by country. Each row: rule name, value, one plain sentence, status word, arrow. Germany is first with "Minimum wage" open:
- Minimum wage | €13.90 an hour | In force. Open part: "Yearly pay divided by hours must not be below this." Small timeline: "€13.90 since 1 Jan 2026" (now) → "€14.60 from 1 Jan 2027" (coming). "Used in: Pay changes, Law changes." Law code and a link "Read the source".
- Minijob limit | €603 a month | In force
EU: Pay gap that needs a reason | 5% | In force. Time to fix a gap | 6 months | In force. Right to ask about pay | Every company | In force.
Spain: Extra payments | 2 a year | In force. Spreading them over 12 months | Only if the collective agreement allows it | In force.
India: Basic pay share | 50% | Rules not final.
Netherlands: one line "No rules of its own here yet. EU rules apply."
```

## 10. Welcome → `10-welcome`

```
Screen: Welcome, shown only on the first visit. No top bar. Centred, at most 640px wide, fits in one screen without scrolling.

Logo. Big title: "Catch pay mistakes before payday." One sentence: "Upstream checks every raise and job offer against the law while you enter it, and shows you how to fix it."
Three small steps in a row with icons: "1 Enter a pay change", "2 See what's wrong", "3 Fix it and approve".
Solid button "Start with 5 examples". Outlined button "Check my own change". Link: "About this project".
Small text: "Demo with made-up people. The laws are real."
```

## 11. Send back → `11-send-back`

```
A window on top of the dimmed pay change screen for Jonas Hartmann. Title: "Send back to Tom Becker". A text box you can edit: "Hi Tom, The pay change you entered for Jonas Hartmann can't go to payroll yet: This is below the legal minimum wage. It works out to €14.04 an hour. On 1 Jan 2027 the minimum in Germany is €14.60 an hour. How to fix it: add at least €1,167 a year, or correct the weekly hours. Thanks, Payroll". Small text: "It never shows what a colleague earns. Demo: no email is sent." Buttons: "Cancel" and solid "Send back".
Below it, show the pay change after sending: grey banner "Waiting for Tom", with the message and a link "Reopen".
```

## 12. Help and about → `12-help`

```
Screen: Help. Two tabs: "How it works" (on) and "About this project".
How it works: title "Spell-check, but for pay changes." Three short steps with pictures using Lena's raise: "Tom enters €84,000", "Upstream sees the gap would be 6.2%", "You pick a fix and approve. Upstream never changes pay by itself." Then a "Words to know" list with a search box: Pay gap, Level, Reason, Minijob, Start date.
About this project: four short cards: Problem, Users, Why now, What I chose and why. Then a results strip: "32 of 32 planted mistakes caught", "0 false alarms", "A simple checker caught 30". Small text: "Test data is clean and made up, so real data will be harder."
At the bottom of both: outlined button "Reset the demo".
```

## 13. Phone (390px wide) → `13-phone`

```
Design the To do screen and the "Raise for Lena Fischer" screen for a phone, 390px wide. Top bar: logo and Help only. Bottom tab bar with icons and words: To do, Law changes, Pay gaps, Rules. To do rows become cards. On the pay change screen the order is: the change, orange banner, options, closed rows. The Approve bar is fixed just above the tab bar.
```
