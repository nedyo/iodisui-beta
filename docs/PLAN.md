# iodisUI — инженерен анализ и план за работеща система

**Дата:** 7 декември 2026
**Анализирано:** локалното копие `E:\Dev Vibe\iodisUI-beta`, `master` @ `14c9dd6` (77 commit-а, 2–7 декември 2026), Figma файл iodisUI Beta `VJL5k5tsvOXUysEA3pgVNC` (само четене), двата качени handoff файла.
**Не е анализирано:** legacy репото `E:\Dev Vibe\iodisUI` и `.references/`. GitHub репото е private и не беше достъпно отвън, затова работих с локалното копие.

---

## 0. Изводът накратко

Проектът не е блокиран технически. Блокиран е от **процес, който произвежда доказателства вместо продукт**.

- За 5 дни и 77 commit-а са създадени **~870 KB документация** (34 одита, 8 брифа, регистър на решенията с 63 KB, история с 67 KB), **~700 KB тестов и проб код** и **~10 MB evidence файлове**.
- Реалният продукт е **един CSS файл от 3,3 KB** (`packages/css/src/components/link.css`) плюс генерираните токени.
- 50 от 77 commit-а са записи на одити, ревюта и приемания. Само 2 commit-а доставят компонент (`feat` за Link и `fix` за шрифта).
- Изборът на behavior engine за Button отне **4 дни, 8 одита (024–031, ~250 KB) и 41 критерия за приемане**. Заключението е „използвай нативния `<button>`", а системният избор на engine е отложен за бъдещ „Dialog pilot".

**Активът, който си струва да се запази, е токен слоят.** Той е качествен: 17 DTCG файла, 205 CSS custom properties, осите mode, brand, density и surface, Style Dictionary build и CI. Figma Beta също е добра основа: foundations и 6 компонента.

**Какво трябва да се промени:** правилата на работа, не дизайна. Решенията, които вече си взел (Base UI, shadcn като дистрибутор, независимост от framework), са правилни и съвпадат с посоката на индустрията. shadcn от юли 2026 използва Base UI по подразбиране. HeroUI v3 е построен по същия модел, който описваш: самостоятелен CSS пакет плюс отделен behavior слой. Липсва скелет на продукта и процес, който позволява да се доставя.

---

## 1. Инвентар: какво има в репото

### 1.1 Обем по категории

| Категория | Обем | Файлове | Коментар |
|---|---|---|---|
| Документация (`docs/`) | ~871 KB | 51 MD | 34 одита = 588 KB |
| Evidence (PNG/JSON) | ~10,4 MB | ~150 | 7 MB само за Button preflight |
| Тестов, проб и harness код | ~700 KB | ~45 | `experiments/*/scripts`, `tooling/tokens/{browser,independent,media,tests}` |
| Канонични токени (`tokens/`) | 257 KB | 17 JSON + provenance | **добро** |
| Генерирани токени (`packages/tokens/generated/`) | 45 KB | 3 | **добро** |
| **Компоненти (`packages/css/src/components/`)** | **3,3 KB** | **1 CSS** | Link inline |
| Примери (`examples/`) | 20 KB | 4 + шрифт | 1 страница с 2 линка |
| Root `package.json`, build, пакет, docs сайт, registry, React слой | **няма** | 0 | |

### 1.2 Хронология (от git reflog)

- **2 дек.:** bootstrap → legacy одит → Link пилот (одити 002–005) → оценка на токен pipeline (006–010) → миграция на DTCG.
- **3 дек.:** Phase 2 токени (011–018) → lean context (Task 005) → CI (019) → Figma Link mapping (020–021) → пълна variable parity (022–023) → договор за Button pilot (024) → browser preflight (025–026).
- **3–6 дек.:** emulation, clock, render clock, accessible name, React runtime, candidate capabilities (027–030). Всичко е за Button и нито един Button не е доставен.
- **6 дек.:** правила PD-1…PD-7, затворени същия ден като „superseded, not accepted".
- **7 дек.:** решение „нативен button" (031) → roadmap → Link доставен (032) → HOLD от Codex заради рендерирането на Sofia Sans → корекция.

### 1.3 Figma Beta

Страници: Cover, Changelog, Color, Typography, Spacing & Layout, Radius/Elevation/Motion, Iconography. Компоненти: **Icon, Spinner, Button, IconButton, Link, TextField**. Има още Explorations, Preview и Deprecated. По записите в репото Link и шестте variable collections не са публикувани и няма Code Connect mapping. 553 променливи, 6 колекции и 17 modes са доказано еднакви с DTCG (Audit 022).

---

## 2. Какво е добро и се запазва

1. **Токен архитектурата.** Primitive → Brand → Semantic → Surface context, имената `--io-*`, глобалните оси `data-mode`, `data-brand` и `data-density` на `<html>` и контекстът `data-surface` на произволен предшественик. Това е по-зряло от темите на повечето open-source системи. Контекстните повърхности (info, success, warning, danger), които сами пренастройват link и focus цветовете, са истинско конкурентно предимство.
2. **Style Dictionary 5.8.0 + DTCG.** Правилен избор и стандарт.
3. **`link.css` като образец на качество.** Двулентов focus ring с `box-decoration-break: clone`, forced-colors, hover само при `(hover: hover)`, всички стойности идват от токени. Това е нивото, което трябва да имат всички компоненти.
4. **Манифестът.** 13-те принципа са верни. Проблемът е, че принцип 9 („Reuse before invention") и принцип 13 (делегиране на механиката към браузъра и зрели библиотеки) системно се нарушават от собствения процес.
5. **`DESIGN.md` като концепция.** Структурата е правилна: setup, правила за агенти, компонент с markup и Figma ID-та. Демонстрацията, в която нов агент намира и преизползва Link, доказва, че подходът работи.
6. **Figma Beta foundations и шестте компонента.** Не се рисуват наново.

---

## 3. Диагноза: защо проектът е в задънена улица

### 3.1 Процесът е проектиран да спира

В `PROJECT_STATE.md` и `AGENTS.md` всяка задача завършва със „Stop and await acceptance". Всяка стъпка минава през 4 участника: ChatGPT пише бриф, Claude Code имплементира, Codex ревюира (често с HOLD), а ти приемаш. Всеки цикъл ражда одит, запис в регистъра, запис в историята и обновяване на state и roadmap. Handoff файлът казва „No subsequent implementation phase is currently authorized", т.е. системата по подразбиране стои.

**Ефект:** всяко решение струва часове. AI не ускорява работата, а генерира бюрокрация с машинна скорост. Агентите оптимизират за това, което процесът награждава: доказателства и бездефектни одити. Работещ UI не се награждава.

### 3.2 Проверяват се браузърите, а не продуктът

Button preflight (Task 009B) измерва неща, които Base UI, React Aria и браузърите вече гарантират и тестват: render clock в `requestAnimationFrame`, кой React commit е източник на мутация в `MutationObserver`, `SubmitEvent.submitter` в 4 браузъра, 41 критерия с кодове C0–C7, AD1–AD7, NC1–NC5, PD-1–PD-7, Q1–Q8 и K2. Токените са покрити от **5 840 726 browser assertions** и **313 733 проверки** на независим resolver.

Това е верификация от ниво браузърен вендор. За дизайн система е нужно друго: компонентът изглежда като във Figma, минава axe, работи с клавиатура, а агентът го намира и използва.

### 3.3 Решенията не се затварят

Behavior engine: „unresolved, pending Dialog pilot". Reference implementation, package boundaries, migration sequence, input-change workflow, Figma-to-code mapping и registry също са „unresolved". **Ти вече си ги решил:** Base UI, shadcn като дистрибутор, независимост от framework. Процесът не ги приема за решени, защото изисква „доказателство" преди всяко решение. Индустрията вече е доказала тези неща (вж. §4).

### 3.4 Няма скелет на продукт

Няма root `package.json`, build, npm пакет, React слой, Storybook или docs сайт, shadcn registry, Tailwind bridge, Bootstrap bridge, `llms.txt`, MCP или agent skill. Без скелет всяка задача е изследване от нулата, а не „добави компонент №N по шаблона".

### 3.5 За AI/ML отдела системата днес е безполезна

`DESIGN.md` казва „Anything not listed here is not delivered in code yet", а там има само Link. Агент, който прави продукт днес, няма какво да използва и се връща към generic shadcn и Tailwind по подразбиране. Получава се **точно еднаквият AI вид, който искаш да избегнеш**.

### 3.6 Контекстът на агентите е токсичен

Задължителното стартово четене е `AGENTS.md` (5,5 KB), `PROJECT_STATE.md` (25 KB) и `ROADMAP.md` (12 KB). `PROJECT_STATE.md` е плътен с кодове на одити и вътрешен жаргон. Всяка сесия плаща десетки хиляди токени, за да разбере процеса, преди да направи нещо. Целта „по-малко токени и по-малко повтарящо се мислене" е постигната обратно.

### 3.7 Figma е заключена

„Figma writes need an approved task…" и такава задача никога не е разрешена. Затова рисуването е ръчно и бавно, а Figma MCP (`use_figma`, генериране на библиотека, Code Connect) не се използва, макар че е налице.

### 3.8 Неизказано противоречие: „framework agnostic" срещу Base UI

Base UI работи само с React. Трябва да се каже ясно: **framework-agnostic е стилът (CSS + токени + HTML договор)**, а **поведението на сложните компоненти е React (Base UI)**. Така е при HeroUI v3: стиловете са в самостоятелен CSS пакет, който се ползва с React, с чист HTML и Tailwind или с друг framework, а поведението е в отделния React пакет. Не е нужно да се доказва „пълна agnostic-ност" на Dialog, преди да има Button.

### 3.9 Разминаване между качените файлове и репото

Качената roadmap (7 дек.) казва „Link proposed, no active task". Репото на `14c9dd6` казва, че Link е доставен, корекцията след HOLD е приложена и се чака само твоето приемане. **Репото е актуалното състояние.**

---

## 4. Еталонът: какво правят HeroUI и Chakra (и какво да вземем)

**HeroUI v3** (март 2026, rewrite):
- Поведение и достъпност идват от React Aria Components, стилът е Tailwind v4.
- Пакетът `@heroui/styles` е самостоятелен CSS с BEM класове, отделен от `@heroui/react`.
- Темата се задава с CSS променливи в OKLCH.
- Има 75+ компонента в compound архитектура.
- За агенти има MCP сървър, agent skills и Markdown документация, версионирана заедно с пакета.

**Chakra UI v3:**
- Тънък стилов слой върху Ark UI, а Ark UI стъпва на Zag.js state machines. Логиката и достъпността се делегират изцяло.
- Стилът е в recipes и slot recipes, по един файл на компонент с всички слотове, варианти и състояния върху семантични токени.
- Има MCP сървър, agent skills и `llms.txt`.

**shadcn (декември 2025 – юли 2026):**
- CLI-то работи с namespaced регистри от типа `@acme/button`, включително private регистри с auth.
- Base UI е официално поддържан и от юли 2026 е **изборът по подразбиране** за нови проекти.
- shadcn MCP сървърът работи с **всеки** съвместим регистър без допълнителна работа.

**Какво следва за iodisUI:**
1. Моделът „самостоятелен CSS + тънък React слой върху headless библиотека" е доказан. Не е нужен собствен preflight.
2. Base UI + shadcn registry вече е стандартният път. Твоето решение е правилно и трябва само да се изпълни.
3. AI-first днес означава: регистър + MCP + agent skill + версионирани Markdown docs + `llms.txt`. Всичко това се генерира от кода, не се пише на ръка.
4. Една от причините HeroUI и Chakra да изглеждат „цели" е **количеството**: 50–75 компонента плюс блокове и шаблони. Агентът не измисля, защото има готово.

---

## 5. Целева архитектура

### 5.1 Слоеве

```
             ┌─────────────── Figma (iodisUI Beta, публикувана библиотека) ───────────────┐
             │ Variables  ⇄  DTCG          Components  ⇄  Code Connect        Prototypes    │
             └──────────────┬──────────────────────┬──────────────────────────┬───────────┘
                            │                      │                          │ (Figma MCP)
L0  tokens/ (DTCG) ──Style Dictionary──▶ @iodisui/tokens   tokens.css · media.css · tokens.json
                                                         tailwind.css (Tailwind v4 @theme)
                                                         bootstrap.css (bridge --bs-* → --io-*)
L1  @iodisui/css     framework-agnostic CSS: .io-button, .io-field, .io-dialog …
                     стилизира нативни pseudo-класове И Base UI data-атрибути
L2  @iodisui/react   тънки React компоненти: native HTML за прости, Base UI за сложни
L3  registry (@iodis) shadcn registry: ui items, theme item, blocks, templates
L4  AI слой          DESIGN.md (генериран) · llms.txt · agent skill · shadcn MCP · Figma MCP + Code Connect
L5  apps/            docs + Storybook · templates (AI/ML продукти) · playground
```

### 5.2 Ключов технически договор: един CSS, два вида свързване

Компонентният CSS стилизира едновременно нативните състояния и атрибутите, които Base UI слага. Така един и същ файл работи:
- в чист HTML и Bootstrap (нативен елемент);
- в React с Base UI;
- в Tailwind проект (класовете са в `@layer components`, Tailwind utilities могат да ги допълват).

```css
/* @iodisui/css/button.css — илюстрация на договора, не финален код */
.io-button { /* база от токени */ }
.io-button:where(:hover, [data-hovered]) { … }
.io-button:where(:active, [data-pressed]) { … }
.io-button:where(:disabled, [data-disabled], [aria-disabled="true"]) { … }
.io-button:focus-visible { /* двулентов focus ring, както в link.css */ }
.io-button[data-variant="secondary"] { … }
.io-button[data-size="sm"] { … }
```

Вариантите се задават с `data-variant` и `data-size`, не с отделни класове. Така Figma variant properties се превеждат 1:1 в атрибути, което прави Code Connect и DESIGN.md механични.

### 5.3 Структура на репото (pnpm monorepo)

```
iodisui/
  tokens/                     # DTCG, както сега
  packages/
    tokens/                   # @iodisui/tokens (build от сегашния tooling/tokens)
    css/                      # @iodisui/css  (по един файл на компонент + index.css)
    react/                    # @iodisui/react (Base UI, TypeScript)
  registry/                   # registry.json → shadcn build → public/r/*.json
  apps/
    docs/                     # Storybook (all states × light/dark × surfaces × density)
    templates/                # готови AI/ML приложения: chat, dashboard, data explorer, settings
  figma/                      # *.figma.tsx (Code Connect), скриптове за sync на variables
  skills/iodisui/SKILL.md     # agent skill
  DESIGN.md                   # генериран от метаданни + ръчно авторски дизайн intent
  AGENTS.md                   # кратък (≤ 2 KB)
  docs/archive/               # всичко от сегашния docs/, замразено
```

### 5.4 Как всеки потребител получава системата

| Потребител | Как | Резултат |
|---|---|---|
| React + Tailwind (основният случай за AI/ML) | `npx shadcn add @iodis/theme @iodis/button …` или MCP: „add iodis dialog" | Base UI компоненти, iodisUI стил, Tailwind само с iodis токени |
| React + Bootstrap | `@iodisui/css` + `bootstrap.css` bridge + `@iodisui/react` | Bootstrap layout, iodis компоненти и цветове |
| Чист HTML, Python шаблони, други frameworks | `<link>` към `tokens.css` + `iodisui.css`, нативен markup по DESIGN.md | Прости компоненти напълно; сложните чрез нативни `<dialog>`, `popover` и `<details>`, където браузърът ги поддържа |
| AI агент | shadcn MCP + Figma MCP (Code Connect) + agent skill + `llms.txt` | Агентът намира, инсталира и използва, без да измисля |

### 5.5 Behavior: правилото, затворено веднъж

- **Нативен HTML**, когато браузърът дава пълното поведение: Button, Link, Input, Textarea, Checkbox, Radio, Progress и Disclosure (`<details>`).
- **Base UI** за всичко с focus management, overlay, позициониране, roving focus или typeahead: Dialog, Popover, Tooltip, Menu, Select, Combobox, Tabs, Slider, Switch, Toast, Accordion, NumberField.
- **Изключения** (TanStack Table, react-day-picker и др.) само с кратко ADR.
- React Aria не се използва. Не се правят повече сравнителни пилоти.

---

## 6. AI-first: как системата чупи еднаквите AI шаблони

AI продуктите изглеждат еднакво по 3 причини: (1) агентът по подразбиране тегли Tailwind палитрата и стоковия shadcn вид; (2) няма готови композиции и агентът сглобява същия „sidebar + cards + hero" layout; (3) нищо не проверява резултата. Срещу всяка причина има конкретен механизъм.

1. **Затворен речник.** Tailwind bridge-ът нулира стандартната палитра, spacing и radius скалите (Tailwind v4 позволява да се изчистят namespace-ите в `@theme`) и ги заменя с iodis токени. `bg-blue-500` просто не съществува. Stylelint забранява литерални цветове и размери, а ESLint забранява импорт на стокови `components/ui` и чужди UI библиотеки. **Агентът физически не може да излезе от езика.**
2. **Композиции, не само атоми.** Регистърът съдържа `registry:block` и шаблони: chat с streaming и цитати, dashboard с данни, data explorer, settings, auth, onboarding, empty и error състояния. Те са построени в твоя визуален език (Warm Ground, Ink & Signal, редакторски ритъм), а не в стоковия. Агентът започва от тях, не от празна страница.
3. **Дизайн intent в DESIGN.md и agent skill.** Освен API съдържат: принципите от legacy `brief/DIRECTOR-TASTE.md`, кога коя повърхност и плътност, layout архетипи, анти-модели („никога…") и примерни страници. Тази част я пишеш ти. Механичната част (компоненти, props, Figma ID-та) се генерира.
4. **Вариация в системата, не извън нея.** Осите brand, density и surface плюс 4–6 layout архетипа позволяват продуктите да се различават помежду си и пак да са iodisUI.
5. **Проверка на изхода.** Във всяко приложение от AI/ML отдела се добавя CI стъпка: lint на токените и импортите, axe и screenshot. Резултатът е доклад колко от UI-я е iodis компоненти. Това е и KPI.
6. **Figma → код без превод.** Code Connect mapping за всеки компонент кара Figma MCP да дава на агента точния iodis snippet, а не generic div-ове. Прототипът ти става директно вход за агента.

---

## 7. Нов работен процес

### 7.1 Роли

- **Ти (Creative Director):** дизайн intent, Figma, визуално приемане в Storybook и preview. Не четеш одити.
- **Claude Code:** единствен изпълнител. Работи на PR-и, по един компонент или блок на PR.
- **Codex:** автоматично review на PR diff (коментари в PR). Не пише одити и не дава HOLD извън PR-а.
- **ChatGPT:** по желание, само за дизайн критика. **Не е в пътя на доставката.** Брифът е issue от 10 реда по шаблон.
- **CI:** реалният gate (build, lint, unit, axe, визуални snapshots).

### 7.2 Definition of Done за компонент (единственият „одит")

1. Figma компонентът съществува (или е генериран чрез Figma MCP) с варианти, които съвпадат с API-то.
2. `@iodisui/css/<name>.css` използва само `--io-*` и стилизира и нативните състояния, и data-атрибутите.
3. `@iodisui/react/<Name>.tsx` е нативен елемент или Base UI, с типизирани props, които съвпадат с Figma variants.
4. Stories покриват всички състояния × light/dark × page и 1 цветна повърхност × default/compact.
5. Storybook test-runner: axe без нарушения. За интерактивните компоненти има 3–5 Playwright клавиатурни теста.
6. Визуален snapshot е одобрен от теб (едно кликване).
7. Registry item `@iodis/<name>` е билднат и `npx shadcn add` работи в чист проект.
8. Записът в DESIGN.md и `llms.txt` е регенериран от метаданните.
9. Code Connect mapping е публикуван.
10. PR описание до 15 реда. **Без одит файл.**

### 7.3 Какво спира веднага

- Одит файлове за задачи. Остават само ADR за архитектурни решения, до 1 страница.
- `PROJECT_HISTORY.md`, регистърът на решенията с task acceptances, дублирането между state и roadmap.
- Независими resolver-и, browser probes, render clocks и многомилионните assertion suites за токени. Остават `npm run check` + `npm test` в CI. Browser suite-ът става nightly или се изключва.
- „Stop and await acceptance" след всяка стъпка. Приемането е merge на PR.
- Забраната за Figma писане. Агентите пишат в Beta (на Figma branch), ти одобряваш merge-а.

### 7.4 Стартовият контекст на агента (новият `AGENTS.md`, ≤ 2 KB)

Какво е iodisUI (3 реда), структурата на репото, Definition of Done, командите, правилото за behavior (§5.5) и линк към DESIGN.md. Нищо повече. `PROJECT_STATE.md` се заменя от GitHub Project board или issue списък.

---

## 8. План за изпълнение

Сроковете са ориентировъчни. Предполагат Claude Code като основен изпълнител всеки ден, твоето визуално одобрение веднъж дневно и паралелна работа във Figma.

### Етап 0 — Нулиране (1–2 дни)

- Приемаш Link (Audit 032) и затваряш всички отворени „unresolved" решения с едно ADR-0003 „Product architecture": слоевете от §5, правилото за behavior, shadcn registry, Tailwind и Bootstrap bridges, новият процес.
- `docs/` → `docs/archive/` (нищо не се трие). Нов кратък `AGENTS.md`.
- Скелет: pnpm workspaces, `packages/{tokens,css,react}`, Vite library build, TypeScript, Storybook, Vitest, Playwright + axe, Stylelint и ESLint правилата от §6.1.
- `@iodisui/tokens`: преместване на сегашния pipeline плюс нови изходи `tailwind.css` и `bootstrap.css`.
- Registry скелет с `@iodis/theme` и `@iodis/link`. Проверка: `npx shadcn add` в чист Next.js проект и shadcn MCP намира регистъра.
- **Изход:** Link минава през целия pipeline (CSS → React → Storybook → registry → DESIGN.md) и служи като шаблон за всички следващи компоненти.

### Етап 1 — Компонентите, които вече са във Figma (≈ 1 седмица)

Button, IconButton, Icon (Tabler pipeline от legacy), Spinner, Link (standalone и newTab варианти), TextField + Textarea + Field (label, helper, error). Плюс layout примитиви като CSS utilities: Stack, Cluster, Grid и Container от `--io-space-layout-*`. Code Connect за всичките шест.

### Етап 2 — Форми и избор (≈ 1–2 седмици)

Checkbox, Radio Group, Switch, Select, Combobox, NumberField, Slider, Form layout. **Figma паралелно:** ако имаш лиценза за Practical UI, ползваш неговите компоненти като структурен старт и ги преобличаш в iodis токени. Не рисуваш от нулата. Агентът генерира variant матриците през Figma MCP по API-то, а ти дизайнваш базовото състояние и ключовите детайли.

### Етап 3 — Overlays и обратна връзка (≈ 1–2 седмици)

Dialog, Drawer, Popover, Tooltip, Menu, Tabs, Accordion, Toast, Alert/Callout (върху surface контекстите), Badge, Avatar, Progress, Skeleton.

### Етап 4 — Данни, навигация и AI-специфични (≈ 2 седмици)

Table (TanStack + io стил), Card, Pagination, Breadcrumbs, Sidebar/AppShell, Empty state. AI компоненти: Chat message, Prompt input, streaming текст, Code block, Citation/Source, Model selector. **Блокове и шаблони:** chat, dashboard, data explorer, settings, auth.

### Етап 5 — Пилот с AI/ML отдела (≈ 1 седмица, след това постоянно)

Един реален продукт на отдела се прави само с агент + регистъра + шаблон. Мерят се: дял на iodis компоненти в UI-я, брой lint нарушения, време до работещ екран и колко ръчни корекции на дизайна са били нужни. Пропуските стават следващите компоненти.

**Ориентир:** за около 6–8 седмици ~45–50 компонента и 5 шаблона. Това е обхватът, при който системата е използваема като HeroUI или Chakra за вътрешни продукти. Темпото е възможно само ако §7 се приложи. Със сегашния процес един компонент отнема около седмица.

### Метрики (вместо одити)

Брой компоненти по DoD. Време от Figma до registry за компонент. Дял на iodis UI в AI продуктите. Брой нарушения на токените. Брой твои визуални корекции на компонент.

---

## 9. Figma: как да спре мъката с рисуването

1. **Публикуваш Beta като библиотека.** Без публикуване няма Code Connect UI и няма реално преизползване.
2. **Code е източникът на истина за матриците от варианти, Figma е източникът за дизайн intent.** Ти дизайнваш анатомията, ключовите състояния и детайлите. Агентът генерира пълната матрица (размер × вариант × състояние × mode) във Figma чрез `use_figma` и официалния skill `figma-generate-library`, свързана с променливите. Ти правиш ревю, не рисуваш 84 комбинации на ръка.
3. **Variables ⇄ DTCG.** Едната посока става авторитетна. Предлагам Figma variables → export скрипт (legacy вече има `figma-read-variables.js` и `export-tokens.py`) → PR с diff и contrast отчет → Style Dictionary. Това затваря „input-change workflow", който сега е „unresolved".
4. **Code Connect** за всеки компонент (CLI файлове `*.figma.tsx` в репото). Тогава Figma MCP дава на агентите реален iodis код от твоите прототипи.
5. **Code → Figma за блоковете.** Готовите шаблони се връщат във Figma (`html_to_figma`, `send_code_to_figma`) като стартови рамки за прототипи.

---

## 10. Рискове и честни ограничения

- **Base UI е само за React.** Vue, Svelte и Python потребителите получават CSS + нативен HTML. Ако в отдела има сериозен не-React stack, трябва отделно решение (Ark UI има Vue и Svelte, или web components за 5–6 сложни компонента). Решава се, когато се появи реален потребител, не предварително.
- **shadcn моделът копира код в проекта на потребителя.** Затова стилът остава в npm пакета `@iodisui/css` (един източник, обновява се), а в проекта се копира само тънката React обвивка.
- **Достъпността не се „доказва" веднъж.** axe + клавиатурни тестове в CI покриват около 60–70%. Ръчна проверка с екранен четец е нужна периодично (на всеки етап), не на всеки компонент.
- **Code Connect UI изисква Organization или Enterprise план с Dev или Full seat.** CLI вариантът също изисква подходящ план. Трябва да се провери.
- **Изтриването на процеса е твое решение.** Без него планът не работи.

---

## 11. Първата задача за Claude Code (готова за копиране)

```text
Context: iodisUI design system repo. Read only AGENTS.md and DESIGN.md.
Goal: Stage 0 skeleton. Do not change tokens/ inputs or generated token values.

1. Move docs/ to docs/archive/ (git mv, no deletions). Replace AGENTS.md with a ≤2 KB version:
   repo layout, Definition of Done (below), commands, behavior rule
   (native HTML for simple controls, Base UI for overlays/focus-managed widgets), link to DESIGN.md.
2. Create a pnpm workspace: packages/tokens (move tooling/tokens + src/tokens build; add outputs
   tailwind.css with Tailwind v4 @theme that clears default color/spacing/radius namespaces and
   maps them to --io-* tokens, and bootstrap.css mapping --bs-* variables to --io-*),
   packages/css (move src/components/link.css), packages/react (Link component, TypeScript).
3. apps/docs: Storybook with Link stories for default/hover/pressed/focus × light/dark × page/info
   × default/compact; @storybook/addon-a11y; test-runner with axe in CI.
4. registry/: registry.json with @iodis/theme (tokens + Sofia Sans setup) and @iodis/link;
   `shadcn build`. Prove `npx shadcn add` works in a fresh Next.js + Tailwind v4 app (apps/smoke).
5. Lint: stylelint rule rejecting literal colors/lengths in packages/css; ESLint rule for apps
   rejecting non-iodis UI imports.
6. CI: build, lint, unit, storybook test-runner, existing token check+test. Remove nothing else.

Definition of Done: all CI green; Storybook builds; smoke app renders Link from the registry;
PR description ≤15 lines. No audit files.
```

---

## 12. Въпроси, които определят плана

1. **На какво правят продуктите в AI/ML отдела?** React или Next.js с Claude Code или Cursor, Python UI (Streamlit, Gradio) или нещо друго? От това зависи дали React + Base UI покрива 90% или 30%.
2. **Какъв е Figma планът ви** (Professional, Organization или Enterprise) и има ли Dev seats? Това решава Code Connect и публикуването на библиотеката.
3. **Съгласен ли си процесът от §7 да замени сегашния** (без ChatGPT и Codex като отделни стъпки, без одити, PR + CI като gate)?
4. **Има ли човек-инженер, който да е owner на репото,** или работата е 100% агенти + ти?

---

## Източници

- Локалното репо `iodisUI-beta` @ `14c9dd6`: `AGENTS.md`, `DESIGN.md`, `docs/PROJECT_STATE.md`, `docs/DECISIONS.md`, `docs/MANIFESTO.md`, `docs/adr/*`, `docs/audits/001, 024, 031, 032`, `src/`, `tokens/`, `.git/logs/HEAD`
- Figma iodisUI Beta `VJL5k5tsvOXUysEA3pgVNC` — списък на страниците
- [HeroUI v3.0.0 release notes](https://heroui.com/docs/react/releases/v3-0-0)
- [InfoQ — HeroUI v3 rewrite](https://infoq.com/news/2026/07/heroui-v3-rewrite)
- [Chakra UI — architecture (contributing)](https://chakra-ui.com/docs/get-started/contributing)
- [Chakra UI — slot recipes](https://chakra-ui.com/docs/theming/slot-recipes)
- [shadcn — Base UI default (юли 2026)](https://ui.shadcn.com/docs/changelog/2026-07-base-ui-default)
- [shadcn — registry namespaces](https://ui.shadcn.com/docs/registry/namespace)
- [shadcn — MCP за регистри](https://ui.shadcn.com/docs/registry/mcp)
- [Figma — Code Connect](https://developers.figma.com/docs/code-connect)
- [Figma — Code Connect UI setup](https://developers.figma.com/docs/code-connect/code-connect-ui-setup)
