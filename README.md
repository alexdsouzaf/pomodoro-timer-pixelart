# 🍅 Pomodoro Pixel Timer

A pixel-art Pomodoro timer built with **Next.js 16**, **React 19**, **TypeScript**, and **Tailwind CSS v4**. Fully internationalized (PT-BR / EN), SEO-optimized with static site generation, and ready for Google AdSense.

---

## Features

### ⏱️ Pomodoro Timer
- Three configurable modes: **Focus** (work), **Short Break**, **Long Break**
- SVG circular progress ring with animated color-coded stroke
- Configurable durations via settings modal (1–120 min for focus, 1–60 min for breaks)
- Completed pomodoro counter
- Automatic suggestion for a long break after every 4 pomodoros

### 📋 To-Do List
Located between the timer card and the Pomodoro method explanation.

**Task management:**
- **Add** tasks via text input (button click or `Enter` key)
- **Edit** tasks with inline editing (confirm with `Enter`, cancel with `Escape`)
- **Mark as complete** with a pixel-art checkbox (strikethrough visual feedback)
- **Delete** tasks individually
- **Clear completed** button to bulk-remove finished tasks
- Progress counter in header: "N completed of M"

**Pomodoro Estimate Spinner:**

Each task shows a spinner `[-] [N] [+]` with a 🍅 icon, plus the estimated time in parentheses:
- The number represents how many Pomodoro cycles the task is expected to take (min: 1, max: 20)
- Time is computed as: `pomodoros × workMinutes`
- If total time < 60 min → displayed as `"50 min"`
- If total time ≥ 60 min → displayed as `"1h 15min"` or `"2h"` (no trailing zero)
- **Estimates update automatically** when the timer duration is changed in the settings modal

**UX/UI best practices applied:**
- Add button is disabled when the input is empty
- Edit button is disabled for completed tasks
- Checkbox `aria-pressed` attribute for accessibility
- `aria-live="polite"` on the estimate number for screen reader support
- Keyboard-friendly (Enter to add/save, Escape to cancel)
- "Clear completed" only appears when there are completed tasks

### 🌐 Internationalization (i18n)
- Portuguese (PT-BR) and English (EN) locales
- All UI text in JSON dictionaries — zero hardcoded strings in components
- Automatic language detection via `Accept-Language` header
- Language switcher button in the top-right corner

---

## Architecture

```
components/
├── PomodoroApp.tsx     # Wrapper — lifts workMinutes state shared between timer and todo list
├── PomodoroTimer.tsx   # Timer UI (tabs, SVG ring, controls, config modal)
├── TodoList.tsx        # To-do list with task CRUD and pomodoro estimate spinner
└── LanguageSwitcher.tsx

app/[lang]/
├── page.tsx            # Server component — loads dictionary and renders layout
├── layout.tsx          # SSG route generation + SEO metadata
└── dictionaries.ts     # i18n loader (server-only)

dictionaries/
├── pt.json             # Portuguese translations
└── en.json             # English translations
```

**State sharing pattern:**
`PomodoroApp` elevates `workMinutes` so that when a user changes the focus duration in the timer's settings modal, all task estimates in the `TodoList` are recalculated immediately.

---

## Getting Started

```bash
npm install
npm run dev
```

Open [http://localhost:3000/pt](http://localhost:3000/pt) or [http://localhost:3000/en](http://localhost:3000/en).

## Available Scripts

| Command | Description |
|---------|-------------|
| `npm run dev` | Start development server (Turbopack) |
| `npm run build` | Build for production (SSG) |
| `npm run start` | Start production server |
| `npm run lint` | Run ESLint |

## Deploy on Vercel

The easiest way to deploy is via the [Vercel Platform](https://vercel.com/new). Both `/pt` and `/en` routes are pre-rendered as static HTML at build time.

