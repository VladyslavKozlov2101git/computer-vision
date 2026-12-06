# CV Atlas

Vue 3 + Vite reader for the personal computer-vision course. All nine lessons are live;
the glossary (103 terms) is shared by every lesson through inline term links.

## Run

```powershell
npm install
npm run dev
```

Production build:

```powershell
npm run build
npm run preview
```

The app uses hash routing (`/#/lesson/pytorch-training-loop`), so the `dist/` folder
can be opened from any static host without rewrite rules.

## Structure

```
src/
├── data/
│   ├── glossary.js          # terms, definitions, categories, relations
│   └── lessons/
│       ├── lesson-01.js     # theory + practice blocks
│       ├── lesson-02.js
│       ├── ...
│       ├── lesson-09.js
│       └── index.js         # lesson registry + 01–09 roadmap
├── components/              # TermLink, RichText, CodeBlock, Quiz, Checklist, drawer
├── views/                   # Home, Lesson, Glossary
└── style.css                # design tokens + layout
```

## Adding content

- **Term:** append an entry to `src/data/glossary.js` and reference it in lesson text
  as `{{term-id}}` or `{{term-id|display text}}`.
- **Lesson:** add a `lesson-XX.js` with `theory` / `practice` block arrays and register
  it in `src/data/lessons/index.js`. Available block types: `h2`, `h3`, `p`, `ul`, `ol`,
  `callout`, `code`, `quiz`, `checklist`, `table`.

Inline syntax inside `p`, `ul`, `ol`, callouts, quiz and table cells:
`{{term}}`, `**bold**`, `` `code` ``, `[label](https://url)`.

## Design

- Type: Unbounded (display), Manrope (body), JetBrains Mono (labels/code).
- Palette: radar-paper background, deep slate rail, teal primary, amber accent.
- Glossary terms are dotted-underlined: hover shows a specimen-card tooltip,
  click opens the side drawer.
