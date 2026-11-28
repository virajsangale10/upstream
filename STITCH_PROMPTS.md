# Google Stitch prompts: Upstream

Use them in order. Paste the **style prompt** first (or add it to each screen prompt), then one prompt per screen. Choose **Web** (desktop, 1440px).

---

## 0. Style prompt (paste first)
Design a desktop web app called **Upstream**, a B2B SaaS tool for global payroll and HR teams. Tagline: "Fix payroll at the source, not on payday." Style: premium, quiet and minimal, like **Linear's interface in a light theme**, with the restraint of Mercury or Stripe. No bright colours, no gradients, no heavy shadows.

**Palette (light slate monochrome, finance-grade):**
- Page frame #E8ECF2 · app canvas #FBFCFD · sidebar #F3F6F9 · cards #FFFFFF
- Hairline borders #E3E8EF (dividers #EEF1F5)
- Ink text #0E1726 · secondary #4A5468 / #5B6578 · muted #8A93A6
- Chips / tags: background #F1F4F8, border #E3E8EF
- Primary button / brand mark: solid ink #0E1726 with white text
- The **only** colour is a muted amber (#C2780A, text #A35F06) for "needs attention". Success is shown with a grey check mark, not green.

**Typography:**
- Main font everywhere: **Inter** (400 / 500 / 600), 13px body, 12px secondary, slight negative letter-spacing on headings (−0.01em). Use Inter's tabular numbers for money and percentages.
- **All page titles and section headlines: Instrument Serif**, regular weight, 26–28px, with the person's name in *italic*, e.g. "Raise for *Lena Fischer*". Key numbers (e.g. "3.8% → 6.1%", "€79,500", "82%") also use Instrument Serif. Titles must never be in Inter.
- Law citations, IDs and codes: **JetBrains Mono**, 11px, inside small grey chips (e.g. `2023/970 Art.10`, `PC-1042`)

**Components:** build every screen from **shadcn/ui** components in its default "new-york" look: Sidebar, Breadcrumb, Badge, Button, Card, Table, Tabs, Select, Textarea, Avatar, Tooltip, Separator, Sheet (side drawer), Dialog, Command palette (⌘K), Progress, Toast. Use the components' default shapes and spacing, recoloured with the palette above.

**Layout patterns:** a Linear-style left sidebar (workspace switcher "Northwind", Inbox with count, My reviews; section "Checks": Pay changes, Rule radar, Gap readiness, Rule packs; section "Entities": DE, ES, NL, IN as mono chips; a small "Shift-left score 82%" card at the bottom). Each pay change is shown like a ticket: breadcrumb "Pay changes / PC-1042", serif title, pill-shaped property tags (status with a small dot, owner avatar, "DE · L4"), a quiet list of checks, and an activity timeline. A floating **Upstream assistant** panel sits bottom-right (white, 12px radius, soft shadow), like Linear's agent panel. 8–12px radius everywhere, 1px hairlines, generous whitespace. Use realistic data, not lorem ipsum.

---

## 1. Pay Change Check (hero screen)
> **Preferred layout (matches the approved mockup):** a ticket-style detail page for "PC-1042 · Raise for *Lena Fischer*". Pill tags: "Needs justification" (amber dot), "Tom Becker", "DE · L4". A "Checks · 6 run · 1 open" list: one amber row "Gender pay gap in L4 crosses 5%" with chip `2023/970 Art.10`; grey-check rows "Minimum wage €13.90/h" `MiLoG`, "Rate on 1 Jan 2027 €14.60/h" `upcoming`, "Raise within 25% band" `internal`. A thin 3px gap meter card "Gap · L4 Germany 3.8% → 6.1%" with a dashed line at "5% · Art.10 trigger". An activity feed (entered via Personio, Upstream ran 6 checks, comment from Meera Shah "@Upstream what would keep L4 under 5%?"). A floating assistant panel answers: "Capping the raise at €79,500 keeps the L4 gap at 4.7%…", with a "Draft justification" card, a "Preview" button and a reply box. The older two-column version below is an alternative.

Screen: **Pay Change Check**. Two-column layout.
**Left column (input card):** "New pay change". Fields: Employee (searchable select showing "Lena Fischer · Senior Engineer · Level L4 · Berlin, DE"), Change type (segmented control: Raise / Offer / New hire / Bonus), Current salary "€72,000 / year", New salary input "€84,000 / year", Effective date "1 Jan 2027", Entered by "Tom Becker (Manager)". Primary button "Run checks".
**Right column (results):** a summary strip: "3 findings · 1 needs justification". Then a list of finding cards, each with a severity pill, rule name, plain-English explanation, a law citation chip (e.g. "EU Directive 2023/970 · Art. 10") and a suggested fix:
1. Amber, "Pay gap trigger: Level L4, Germany": "This raise widens the gender pay gap in L4 from 3.8% to 6.1%, above the 5% joint-assessment threshold."
2. Green, "Minimum wage (DE) · €13.90/h": "Passes. Hourly rate €43.10."
3. Blue, "Upcoming change": "DE minimum wage rises to €14.60/h on 1 Jan 2027. No impact for this employee."
Below the findings: a **Pay-gap meter** for "L4 · Germany": a horizontal bar with a marker at 3.8% (before) moving to 6.1% (after), a dashed threshold line at 5% labelled "Art. 10 trigger". Then a **Justification** box: dropdown "Objective, gender-neutral reason" (Performance rating / Market data / Scope of role / Tenure), a text area, and a note "Stored as audit evidence for Art. 7 information requests." Footer buttons: "Send back to Tom" (secondary) and "Approve with justification" (primary teal).

## 2. Rule-Change Radar
Screen: **Rule-Change Radar**. Header "Upcoming law changes that affect your next payroll runs." A timeline across the top with markers: "1 Jan 2027 · DE minimum wage €13.90 → €14.60/h", "7 Jun 2027 · EU pay-gap reports due (250+ employees)", "India labour code rules: date pending". Main card for the selected change "Germany minimum wage → €14.60/h": stats row "14 employees affected · +€9,840 annual cost · 3 minijobs exceed €603 limit". Then a table: Employee, Role, Contract hours, Current hourly rate, Required rate, Gap, Action ("Create pay change" button). Right side panel: "Source: Bundesregierung", status pill "Confirmed", and a short plain-English summary of the change.

## 3. Pay-Gap Readiness
Screen: **Pay-Gap Readiness (EU Pay Transparency Directive)**. Top cards, one per EU entity: "Germany · 142 employees · Report every 3 years from 2027", "Spain · 96 employees · First report 2031", "Netherlands · 41 employees · Below threshold (Art. 7 still applies)". Each card shows an overall gap % and a readiness score ring (e.g. 72%). Main area: a heatmap table with rows = job levels (L1–L6) and columns = entities, each cell showing the gender pay gap %. Cells ≥ 5% are highlighted amber with a "justified / not justified" icon. Right panel: "Gaps over 5%: 4 · Justified: 2 · Need action within 6 months: 2", and a button "Generate mock Art. 9 report". Small footnote: "Benchmark: UK Gender Pay Gap Service sector median."

## 4. Rule Packs
Screen: **Rule Packs**. Tabs for countries: EU, Germany, Spain, India, Netherlands. A table of rules with columns: Rule, Value, Effective from, Status (pill: In force / Upcoming / Notified · rules pending), Source (link icon), Last verified. Example rows: "Minimum wage · €13.90/h · 1 Jan 2026 · In force", "Minimum wage · €14.60/h · 1 Jan 2027 · Upcoming", "Minijob earnings limit · €603/month · 1 Jan 2026 · In force", "Extra payments (ET Art. 31) · 2 per year · In force", "Wages ≥ 50% of remuneration (Code on Wages) · 50% · 21 Nov 2025 · Notified · rules pending". A side drawer opens on a rule row, showing the plain-English explanation, which checks use it, and the version history.

## 5. (Optional) Empty / onboarding state
Screen: **Welcome to Upstream**. A centred card: "Catch pay errors before they reach payroll." Three steps with icons: "1. Connect HRIS (demo data loaded)", "2. Pick countries: DE, ES, NL, IN", "3. Run your first pay change check". Primary button "Try a sample pay change". A small trust line: "Rules from real law · every check cites its source."
