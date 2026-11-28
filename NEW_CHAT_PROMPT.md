# Prompt to start the build in a new chat

Open a new chat **in this folder** (`Desktop\JOB PLAN\upstream`) and paste everything below the line.

---

I'm building **Upstream**, a PM portfolio project for a GitHub portfolio. Read `PRD.md` and `docs/LAWS_AND_DATA.md` in this folder first. Do not change the PRD.

**What Upstream is:** "Fix payroll at the source, not on payday." It checks every pay change (raise, offer, new hire) **at the moment it's entered**, against **real labour laws**, and warns if it widens the gender pay gap under the **EU Pay Transparency Directive**.

**Build the MVP with these rules:**
- **Stack:** React + TypeScript + Vite + Tailwind v4 + **shadcn/ui** (set up with the shadcn CLI, "new-york" style, lucide icons). **No backend.** The rule engine runs in the browser. Deploy target: Vercel. Python is not installed; use Node only.
- **Put the app in `app/`.** Keep `PRD.md` and `docs/` where they are.
- **Real laws only**, exactly as in `docs/LAWS_AND_DATA.md`. Each rule stores: country, value, effective date, source URL, status (in force / notified, rules pending).
  - EU PTD: Art. 10 gap ≥ 5% per category triggers a justification; Art. 9 reporting bands (250+ from 7 Jun 2027, 150–249, 100–149 from 2031)
  - Germany: minimum wage €13.90/h (2026), €14.60/h (1 Jan 2027); minijob limit €603/month
  - Spain: ET Art. 31, two extra payments/year; spreading them over 12 months only if the collective agreement allows
  - India: Code on Wages 50% wages rule (basic + DA + retaining allowance ≥ 50% of remuneration for statutory calculations); PF ceiling unchanged, marked "rules pending"
- **Data:** synthetic company "Northwind Labs", ~300 employees across DE, ES, NL, IN. Use a seeded, repeatable generator. Calibrate the pay gaps to public statistics. Plant ~30 known errors for evals. No real people.
- **AI is stubbed:** put the explanations behind a `Narrator` interface (templates now, an LLM later). No API keys.

**Screens (MVP):**
1. **Pay Change Check (hero):** pick an employee and enter a new salary or offer. Live findings show severity, rule, law citation and fix. Includes a pay-gap before/after meter for the employee's category, a justification box when the 5% trigger fires, and "Approve / Send back to owner".
2. **Rule-Change Radar:** upcoming law changes (e.g. DE €14.60 on 1 Jan 2027) with the list of affected employees and the cost impact.
3. **Pay-Gap Readiness:** each EU entity's Art. 9 band, gap per category, % of gaps justified, and a mock report.
4. **Rule Packs:** every rule with value, effective date, status and source link.

**Quality bar:**
- Vitest unit tests for every rule + the gap maths.
- An eval script that replays the planted errors and prints recall / precision.
- A README with problem → demo GIF → how it works → real laws used → evals → what's next.

**How to work:**
- Give a short plan first, then build step by step.
- Keep my token and credit use low. Don't use Firecrawl unless I ask.
- **Designs to match:** look in `design/` for Stitch exports (screenshots `*.png` + exported `*.html` code). If a Figma link is given and the Figma connector is available, read it with the Figma tools. Rebuild each screen with shadcn components (don't paste Stitch's HTML in), then run the app, screenshot it and compare it with the design until spacing, fonts and colours match.
- **Design system:** follow the style prompt (section 0) in `STITCH_PROMPTS.md`. That means a Linear-style light theme and a slate monochrome palette, with muted amber as the only colour.
  - **Fonts:** **Inter** is the main font everywhere (tabular numbers for money). **Instrument Serif** is for all page titles and section headlines (regular, 26–28px, names in italic, e.g. "Raise for *Lena Fischer*") and for key numbers (gap %, €79,500, scores). Titles are never in Inter. **JetBrains Mono** is for law citations and IDs. Load them from Google Fonts.
  - **Theme tokens:** map the palette into the shadcn CSS variables in `index.css`:
    - `--background` #FBFCFD · `--foreground` #0E1726
    - `--card` #FFFFFF · `--muted` #F1F4F8 · `--muted-foreground` #5B6578
    - `--border` / `--input` #E3E8EF · `--primary` #0E1726 · `--primary-foreground` #FFFFFF
    - `--secondary` / `--accent` #F1F4F8 · `--ring` #8A93A6 · `--radius` 0.625rem
    - `--sidebar` #F3F6F9 (sidebar tokens to match)
    - add `--warning` #C2780A / `--warning-foreground` #A35F06
  - **Use shadcn components for everything; don't hand-roll UI.** Map them like this:
    - App shell: `Sidebar` (workspace switcher, Inbox count, Checks and Entities groups, shift-left score card), `Breadcrumb`, `Separator`, `Command` (⌘K to search employees and rules)
    - Pay Change Check: `Card`, `Badge` (status, `DE · L4`, mono citation chips), `Avatar`, `Select` + `Input` for the change form, a custom 3px gap meter built on `Progress`, `Textarea` + `Select` for the justification, `Button`, `Tooltip` on citations, and a floating assistant panel built from `Card` + `ScrollArea`
    - Rule-Change Radar: `Tabs`, `Table`, `Badge`, a `Sheet` for change details
    - Pay-Gap Readiness: `Card` grid, a `Table` heatmap (amber cells ≥ 5%), `Dialog` for the mock Art. 9 report
    - Rule Packs: `Tabs` per country, `Table`, a `Sheet` drawer with version history
    - Feedback: `Sonner` toasts ("Sent back to Tom", "Approved with justification")
  - Only build a custom component when shadcn has none (e.g. the gap meter), and style it with the same tokens.
