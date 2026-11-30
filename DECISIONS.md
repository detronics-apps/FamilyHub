# Decisions

Format: question · decision · why · status. "Open" items need the owner's input before the phase
that depends on them.

## Made (2026-10-25)

**D-001 Stack.** No existing repo. Plain static ES modules + CSS, Node's test runner, no
dependencies — the Detronics app pattern the owner asked for. Simple to host anywhere, nothing to
build or update. *Trade-off:* no TypeScript types; JSDoc and normalisers instead. Approved by the
owner's instruction to use the detronics-app skill.

**D-002 Storage for this release.** Local-only (`localStorage`) behind a storage interface, with
versioned export/import. This is plan §5.2 modes 1 and 2. No cloud, no server.

**D-003 Dashboard preferences are device + profile data**, kept under a separate key and not
exported (plan §4.3). Without real accounts they cannot follow a person across devices.

**D-004 Profiles are not authentication.** Said on the picker, in Settings, the guide and the
privacy notice (plan §4.2).

**D-005 Visual style.** Warm palette (cream, cocoa, terracotta, sage, honey), large touch targets,
rounded shapes — at the owner's request that it feel family-warm rather than the Detronics blues.
The Detronics brand chrome (logo link, coffee button), the Simple/Advanced/Expert levels and the
engineering helpers were deliberately not carried over.

**D-006 Decisions module placement.** Shown as its own (placeholder) dashboard button so it can be
hidden; the model has not committed either way (plan §12, open item 6).

**D-007 Eligibility.** A chore with no one ticked can be done by any adult. Children see only
chores that name them. Conservative default for "a child should see only eligible tasks".

**D-008 Recurrence semantics** (plan open item 8 — a default, reversible):
- One current occurrence per chore. Missing it never creates more (no cascade).
- Next due = day last done or skipped + one interval. Months clamp (31 Jan → 28/29 Feb).
- "Not now → tomorrow / next week" (deferred) and "move to a date" (rescheduled) set the due day of
  the current turn only.
- One-off chores stay ready until done or "no longer needed".
- Review prompt when put off 3 times in a row, or waiting ≥ 2 whole cycles. It only asks.

**D-009 Ranking** (plan open item 9). Filters exclude; nothing is scored. Order: ready before
optional/not-due → importance → longest wait relative to its own cycle → quickest → name. Shown to
the user in words.

**D-010 Energy filter.** Low energy shows only low-effort chores; "Okay" shows low and some;
"Up for something bigger" shows all. Chores with no effort set always pass, labelled.

**D-011 Deleting** a chore removes its history too (confirmation says so and suggests changing
frequency instead). Removing a person keeps their history as "a former member". Removing a room
keeps its chores.

**D-012 No analytics** of any kind (plan open item 12).

## Open — need the owner

**O-1 Product name.** "Family Hub" is used as the working name.

**O-2 Cloud provider** (Google Drive, OneDrive or both) and whether data is one household file or
several. Needs current API research before Phase 7.

**O-3 Sync conflicts.** Last-write-wins, field-level merge, or a conflict screen? The plan forbids
silent overwrites, so the recommendation is a conflict screen for same-record edits.

**O-4 Authentication model** — shared workspace vs individual accounts. Must be settled before
private tickets or any medical/financial data (Phases 6 and 8).

**O-5 Privacy levels** — shared / adult-only / private / child-visible. The `visibility` field is
ready; the rules are not.

**O-6 Reminders/notifications** — none in this release.

## Platform additions (2026-10-25) — workstreams W1 mini-apps, W2 Google Drive, W3 music

Requirements: the owner's "Three Additional Requirements" brief. Work happens on the `platform`
branch; `main` (the live site) is untouched until the owner merges.

**D-013 (W2) No publisher, no sign-in: Drive is reached as a folder.** The owner's rule for every
Detronics app holds: the app talks to no server, nobody signs in to anything of the publisher's,
and each family's data is theirs alone. The Google Drive REST API was considered and rejected — it
requires a registered publisher on every family's consent screen. Instead (the method in the
detronics-app skill, `references/google-drive-sync.md`): Google Drive for Desktop puts the family's
Drive folder on the computer; the person picks it once in the app (File System Access API); the app
reads and writes ordinary files there and Drive for Desktop uploads them. Works in Chrome and Edge
on a computer. The folder handle is remembered in IndexedDB; after a restart the browser may ask
for permission again, which needs one click ("Reconnect").

**D-014 (W2) Phones: manual open/save of a family file, honestly labelled.** Phone browsers cannot
keep a live link to a folder. On a phone the app works fully on its own device copy, and offers
"Save family file to Drive" (the phone's share menu → Drive) and "Open family file from Drive"
(the phone's file picker), which merges using the same rules as below. The phone is never shown as
"synced".

**D-015 (W2) The Drive folder is authoritative; the browser keeps a working copy.** Every change is
saved on the device first and then written to the folder within about a second. Status is always
one of: *Saved to your Drive folder* (with time — Drive for Desktop then uploads it; the app cannot
see the upload itself and says so), *Saving*, *On this device only* (folder not connected or not
reachable), *Reconnect needed*, *Needs your decision*. "This device only" (the v0.1 mode) stays for
anyone without Drive.

**D-016 (W2) Conflicts are resolved by kind of data, never by blanket last-write-wins.** Another
laptop can change the folder at any time (through Drive). Before each write the app re-reads the
files and compares with the copy it last synced (the base):
- Nobody else changed it → write.
- They changed it, I did not → take theirs.
- Both changed → three-way merge per record and per field. Different records or different fields →
  both kept automatically. Completions (an append-only log) → both sides kept. A deletion on one
  side and no change on the other → deleted. The same field changed differently, or an edit against
  a deletion → the person chooses, seeing both values.
- Indexes are derived and merged automatically.

**D-017 (W2) Folder layout and identity.** Inside the folder the person picks:
`familyhub.json` (marks the folder, schema version), `Core/` (household settings, installed
mini-apps), `MiniApps/` (package folders; `ThirdParty/` for other people's), `Data/<app-id>/`
(records), `Data/Media/Music/` (your audio), `Backups/`. Records carry stable ids, a `rev` and the
collection's schema version inside the file; filenames are never the identity. Large collections
are `index.json` (compact summaries) plus one file per record, so a search reads one file, not
thousands.

**D-018 (W1) Starter-pack mini-apps ship with the core; third-party mini-apps load from the
folder.** Chores, Tasks, Tickets, Principles and Decisions are first-party: their code is served
with the app (trusted, versioned with the core). Their manifests are mirrored into
`MiniApps/<Name>/` so they are visible in Drive. *Deviation from "all packages live in Drive"* —
needs the owner's OK; having the core execute first-party code read back from Drive adds risk and
no benefit.

**D-019 (W1) Third-party isolation.** Third-party code runs only in a sandboxed iframe
(`sandbox="allow-scripts"`, no same-origin) with a Content Security Policy that blocks network
requests. It cannot reach the app's storage, the folder, or other apps' data. It talks to the core
only by messages; the core checks every request against the permissions declared in its manifest
and approved by the person at install. Copying a folder in runs nothing: discovery → validation →
the person reviews permissions → Install. The code is fingerprinted (SHA-256) at install; if it
changes on disk it will not run until the change is reviewed. *Residual risk:* a sandboxed app
could still leak data it was granted by navigating its own frame, so the install screen says to
grant only apps you trust.

**D-020 (W1) Uninstall keeps data.** Hide (dashboard only) → Disable (not loaded, still installed)
→ Uninstall (removed, data kept in `Data/<app-id>/`) → Delete data (separate, confirmed).
Reinstall reconnects retained data when its schema version is one the app understands; otherwise
the data is left untouched and the person is told why.

**D-021 (W3) Music = a core media service, offered when a timed activity starts.** One player for
the whole app. Sources: audio files in `Data/Media/Music/` of the connected folder (read one track
at a time, never uploaded anywhere), or files chosen on this device for the session (phones).
Playback starts only from a click (browser autoplay rules). Timer, completion and music are
separate: an audio error can never block Done. Spotify and other streaming services are separate
future work.

**D-022 Sections hold mini-apps (owner, 2026-10-26).** The home screen shows sections of family
life (Chores, Meals, Finance...), which are part of Family Hub and never installed or removed. The
mini-apps inside a section are what get installed, turned off and uninstalled. A manifest names
its section (`section`); a missing or unknown one lands in "More". A section with one mini-app
switched on opens it directly. Existing data keeps its app id (the Meals recipes stay in
`Data/meals`), so nothing moves.

**D-023 Health removed (owner, 2026-10-26).** Its food side became the Meals section and its
activity side is Exercise. A starter app a version no longer ships is uninstalled with its records
kept, like any uninstall (D-020).

**D-024 Nutrition is now in scope (owner, 2026-10-26).** This replaces the earlier "no nutrition
estimates or advice" line (plan 13.4, Phase 9.4-9.6), which waited for a reliable source and a
safety review. The source is USDA FoodData Central (public domain): Foundation, SR Legacy and
FNDDS foods, built into `data/foods.json` by `tools/build_foods.py`; the 2 million US branded
products are left out. Unknown values stay unknown, never zero. The Meal Assistant follows the
owner's specification (docs/MEAL_ASSISTANT.md): suggestions only, no scores, no tracking, no
supplement advice, no suggestions for babies under one, safety rules applied before any benefit.
*Still open:* a review by a registered dietitian before wide release, and South African food
composition data (SAFOODS) - it needs a licence, so USDA stand-ins are used for pap, samp, maas
and the like.

**D-025 Food details on people (owner, 2026-10-26).** Birthday, sex for reference values,
pregnant/breastfeeding, weight, allergies, diet, things to avoid, likes, dislikes and food wishes
are optional fields on each person, edited in Settings › People. They are visible to everyone in
the household (there are no private records yet - O-4/O-5) and are given only to apps granted
`people:food`, which is first-party only. Gender (Male/Female) is chosen on the People list itself; pregnant or
breastfeeding is offered only for a female aged 16 or more (no birthday: an adult), and is ignored
otherwise (owner, 2026-10-26).

**D-026 People is its own page, with dated heights and weights (owner, 2026-10-26).** People
moved out of Settings to a home-screen tile. Each person can have dated height and weight entries
with a note (e.g. "clinic visit"), so the family can say what someone weighed when. Entries are a
household list of their own (`measurements`, `Data/household/measurements.json`), merged by id
like chore history, and kept when a person is removed. The Meals section uses the latest weight.
Visible to everyone in the household, like the rest of People (O-4/O-5).

**D-027 Meal Assistant reads family recipes (owner, 2026-10-26).** It may open a Recipe Book
recipe (`data:meals:read`, read-only) and treat its ingredients as the meal.

**D-028 Meals and recipes are one thing; portions per person (owner, 2026-10-26).** A meal is a
name and its ingredients; adding a method makes it a recipe, at any time. Calorie Checker builds a
family meal or one person's plate and hands it to Meals & Recipes in the link to be saved (only
the owning app writes). Ingredients from Calorie Checker keep a link to the food database, so
calories per serving are worked out for them - and only for them. Each meal shows a portion guide
per person from estimated energy needs (National Academies EER with height and weight, typical
values otherwise), with or without leftovers. An adult may set an energy goal (±250/500 kcal a
day) on the People page that their portion follows; never for children or in pregnancy or
breastfeeding. Free-text personal goals sit beside it.

**D-029 Shopping and This Week are their own mini-apps (owner, 2026-10-26).** Shopping is a
section on the home screen: one family list, grouped Food / Cleaning / Household / Other. Meals &
Recipes, This Week and Chores (each chore's supplies) send items through a link
(`#/shopping/add/<json>`); Shopping shows them and adds only on a yes. Sending from the same place
again replaces its items rather than doubling them. This Week sits in the Meals section beside
Meals & Recipes, Calorie Checker and Meal Assistant. Plans and the list kept by Meals & Recipes
before the split are read in place (read-only) and never moved or deleted; the hub now allows
read-only access to another app's undeclared collections for this.

**D-030 Birthdays decide the stage of life (owner, 2026-10-26).** The birthday sits on each
person's card (not in Food details). From it Family Hub works out baby (under 1), toddler (1-3),
child (4-12), teen (13-17) or adult (18+), and adult-or-child for chores and "Who are you?" -
so a child moves on by themselves as they grow. The adult/child choice is only asked while there
is no birthday. Pregnancy sits on the card too (female, 16 or more), with an optional conception
date: the card then shows clinic weeks and the due date (conception + 38 weeks) beside the age, and
the portion guide adds 0 / 340 / 452 kcal by trimester (340 without a date). Two weeks past the due
date, the card asks to be updated.

**D-031 Age and stage guidance (owner, 2026-10-26).** One list of rules (`js/guidance.js`), each
with an age range or a life stage/diet, a level (warn/info), the foods it is about and a source
(NHS Start for Life, CDC, AAP, DGA 2025-2030, NHS pregnancy). Shown on each person's card, as home
notices for babies and milestones, and as cautions when a meal or plate holds a food it is about
(honey before one, water and juice before six months, cow's milk as a drink, salt, added sugar
under 4, caffeine for children, choking risks under 5, alcohol and food safety in pregnancy).
Further DGA changes that alter how food is weighed are proposed in docs/DGA_SUGGESTIONS.md.

**D-032 Metric or imperial (owner, 2026-10-26).** A device setting. Everything is saved in metric;
weights, heights, food amounts, ingredients and the shopping list are converted for display and
entry (US customary). Nutrients stay in g and mg.

**D-033 Planned meals are occasions, apart from recipes (owner, 2026-10-26).** A plan slot holds
servings, extra portions, leftovers set aside for later meals, its own ingredient changes, a
note, feedback, hand-set portions and guests. Leftovers are stored on the meal that is cooked, so
the food is counted once for preparation and shopping; the later meal is a view of it and adds
only its own additions. Changing a planned meal never changes the recipe: the person chooses to
keep it once, replace the saved recipe, or save a new version (`variantOf`), with its own ratings
and notes. Older plans gain stable slot ids without being rewritten.

**D-034 Feedback on recipes (owner, 2026-10-26).** Tried / not tried, a family rating 1-10 that
only exists once tried, each person's preference (favourite, likes, neutral, dislikes) kept apart
from it, and dated notes (cooking notes from a planned meal are added only when the person says
so). Recipe index version 2 carries facts (protein, carbohydrate, groups, colours, allergens) and
feedback for filtering; an older index is rebuilt once from the meal files, which are not changed.

**D-035 One nutrition calculation (owner, 2026-10-26).** `js/meal-nutrition.js` matches each
ingredient to a food (Calorie Checker link, the food guide, or a short list of exact kitchen
basics - never a loose search), weighs it (grams exactly; volumes and pieces approximately) and
adds up, counting anything unmatched as missing, never zero. Calories round to 10 and say "at
least" when incomplete. The six-type spider chart compares one serving with a reference adult
(National Academies DRIs; EPA+DHA from EFSA): an axis is full at a third of the day's reference;
phytonutrients by plant colour variety. The same numbers feed recipe pages, planned meals,
comparisons, per-person calories and the weekly analysis. Optimise My Week proposes the smallest
change first and applies nothing without a tick.

**D-036 Guests at a meal (owner, 2026-10-26).** Guests are added to a planned meal by kind (adult
man, adult woman, teenager, child, toddler); their typical shares join the portion guide and the
servings follow. No names or details are kept.

**D-037 Ingredients picked, not typed; batches in halves; our own items (owner, 2026-10-26).**
Ingredients are entered row by row: pick a food (our own items, the food guide, or the food
database), the total amount and a unit from a list. A picked food is linked, so it counts towards
calories; typed-only lines are kept and marked as not counted. A recipe can say what one batch
makes (12 pancakes, 300 ml). It is made x1, x1.5, x2... (halves): the smallest batch that is
enough and keeps whole-only ingredients whole (eggs by default; any counted item can be ticked).
A meal can be marked "use as an ingredient" (home-made mayo); other recipes add part of its batch,
and nutrition and shopping open it into its own ingredients (loops and depth are guarded).
Ingredient suggestions can be limited to our own items. Recipe index version 3.

**D-038 "We already have the mayo" (owner, 2026-10-26).** A shopping send from a meal or a week
carries our own items apart from the rest. The Shopping confirmation lists each under "Made at
home" with what it would add; ticking "We already have it" leaves its ingredients off (6 eggs, not
7). The same item from several meals is one line. Only the list changes, never the recipe, the
planned meal or the nutrition.

**D-039 Nothing the app works with depends on spelling (owner, 2026-10-26).** "One batch makes" is
an amount and a unit picked from the same list as ingredients (pieces, g, ml...), with "other..."
for a typed unit. Weighed in g or kg with no amount, an item used as an ingredient takes the
weight of its ingredients (165 + 60 + 8 + 6 g = 239 g), worked out again on every save. A meal's
breakfast / lunch / supper / snack are tick boxes, not typed tags. Every form keeps what was
typed when the page redraws (a list finishing loading, a warning), until you leave the screen.
Names, notes and searches stay free text: nothing is worked out from them.

**D-040 Amounts in what you buy (owner, 2026-10-26).** Once a food is picked, its unit list also
offers the sizes the food database knows for it ("head, medium" 539 g, "cucumber" 301 g, "can,
drained" 298 g), and every line not already in grams shows its weight ("= 270 g", or "≈" where a
cup or a whole one is an estimate). A size the database lacks (a ring of feta) is added once from
the packet as one of the family's own sizes (Meals & Recipes keeps them, collection `sizes`) and is
offered for that food in every recipe; adding the same name again corrects it. A line keeps the
grams in one (`each`), so nutrition and the weight of a batch use it. In metric, the database's
American sizes read in cm and g (8-1/4" -> 21 cm, 1.33 oz -> 38 g). Any of our own meals can be
picked as an ingredient: one not yet set up is marked so, its weight becoming what it makes.

**D-041 A way back at the bottom of every page (owner, 2026-10-26).** Every page but Home ends with
"‹ Back to ...": an inner screen of a mini-app (a recipe, a planned meal) goes to that mini-app's
first screen, a mini-app to its section, and a section or core page to Home. The breadcrumb's
mini-app name is a link on inner screens too. It is drawn by the frame, so every mini-app has it.

**D-042 Every entry is a Meal, a Recipe or an Own ingredient (owner, 2026-10-26).** Replaces "a
method makes it a recipe" and the "use as an ingredient" tick. The type is chosen on the form and
is only for finding things - anything can go into anything. Meals & Recipes filters by All, Meal,
Recipe, Own ingredient; adding an ingredient searches All, Meals, Recipes, Own ingredients or
Ingredients (the food database, which has no type). An own ingredient must say what one batch
makes (weighed from its ingredients when left empty in g); any other entry picked into another is
weighed the same way. Entries saved before were placed once: "use as an ingredient" -> Own
ingredient, a method -> Recipe, else Meal (recipe index version 4).

**D-043 Cookbook, items, and no plates (owner, 2026-10-26).** "Meals & Recipes" is now the
**Cookbook**. An entry is an **item** until it is called a meal, a recipe or an own ingredient; a
new one starts as an item, and older entries without a method or the old tick are items too (not
meals, as D-042 first had it). Calorie Checker builds an item, "for the family" or "for" one
person, and saves it to the Cookbook - the word "plate" is gone from the app. Recipe index
version 5.

**D-044 Ideas applied to a recipe; warnings per person; ingredients from a file (owner,
2026-10-26).** On a recipe opened in the Meal Assistant, each Add, Swap or Try-next-time idea has
"Apply to the recipe"; the applied ones are listed at the bottom with **Replace** (into the recipe)
and **New** ("(our version)", linked to the original), both opening the Cookbook to check before
saving - the Assistant itself writes nothing. Time ideas change no ingredients, so have no button;
there are no Remove ideas. "Worth knowing" is one panel per person. "Paste several lines" is
replaced by "Add from a .csv file" (ingredient, amount, unit, note; any order; a file without a
header is read like typed lines) with an example file to download.

**D-045 Plan, check and note, do (owner, 2026-10-26).** A rule for the whole app: each section
offers its ways in by the time you have - **Plan** (relaxed, time to think), **Check and note** (a
quick look, or capturing something before it is forgotten) and **Do** (20 minutes to an hour,
getting things done). Mini-app manifests name their ways in (`modes`: mode, screen, label, hint),
validated like screens, and each section page groups them. New "Do" screens: Cook today (This
Week) and At the shop (Shopping); Faith's study session is the reading plan. On the section page
the mini-apps come first; the three groups are folded under "Extra help" below them (owner).

**D-046 Explore foods, not only find them (owner, 2026-10-26).** People cannot search for a food
they have never heard of. Calorie Checker browses by type of food (13 plain groups over the
database's ~200 categories), by colour (fruit and vegetables only: a colour in the name, else what
the food usually is) and sorts by fibre, protein, fat or carbs per 100 g, 15 to a page. Browsing
starts in the ~80 everyday foods the Meal Assistant knows (tofu, lentils...); "the whole database"
browses all, with dried and powdered foods left out unless asked for. Words still search everything.

**D-047 Shopping knows what we buy (owner, 2026-10-26).** Kinds: Food (in aisles), Cleaning,
Hygiene, Medical, Stationery, Household, Pets, Other. Everything added or bought is remembered with
the list (how often, when last), so "Ours" can show, say, every hygiene thing the family buys to
see what needs replacing. "Everything" adds common things of each kind and the everyday foods, for
a first purchase. Anything else is added as a new item, in a kind. "At the shop" is the list
alone, big, by aisle.

**D-048 Places to go, apart from trips (owner, 2026-10-26).** Holidays keeps big trips (travel,
itinerary, packing, budget). A new mini-app, Places to go, keeps local outings: area (offered from
earlier ones, one spelling per town), kind of place, tags from a list (great for kids, play area,
pet friendly, free, rainy day...), want to go / been, and how it was.

**D-049 The faith journal and Bible guide (owner, 2026-10-26).** Writing an entry and looking back
are separate screens. An entry has a kind (adds "Message heard"), a heading, questions with
their status (only the question / needs more reading / found a reasonable answer) and answer,
passages picked from lists (version incl. Afrikaans ones, book, chapter, verses - several per
entry), notes, topics from a list and finer terms of your own (offered from earlier ones).
Questions has its own tab to come back to. The Bible guide gives each of the 66 books' who, when,
to whom, why and about (traditional view, with "traditionally" and "c." where it is debated), and
where to start reading on 25 topics. Older entries keep their text as notes and their first line
as the heading.

**D-050 A button is a name, never an explanation (owner, 2026-10-27).** Every button, button-styled
link, chip and confirm button is one word, two at most ("Start shopping", "Save & send", "Restore",
"Ours"). The detail people need once or twice goes in a hover title, an info icon, a hint line
beside it or the page's own text - never in the button. `tests/buttons.test.js` reads every label
in the source, both sides of a ternary, and fails on more than two words. Inline text links in a
sentence are prose and exempt. Page headings keep their full wording.

**D-051 Plan, Check, Do - and no "jotting" (owner, 2026-10-27).** The three ways in (D-045) are
named Plan, Check and Do. "Jot", "jot down" and "jotting" are never used - the word is "write".

**D-052 Phones swap one file, and laptops do the rest (owner, 2026-10-27).** Replaces the by-hand
family-file steps of D-014 for phones. A laptop connected to the Drive folder keeps
`FamilyHub/Phone/Family Hub.json` up to date (rebuilt at most every two minutes, written only when
what it holds changed). A phone has two buttons: "Get latest" (open that file - combined without a
question when it is the same family, or used as-is when the phone has nothing yet) and "Send back"
(share to Drive, into the Phone folder). Any other family file in `Phone/` is combined in by the
next laptop that has Family Hub open, then moved to `Phone/Brought in` (another family's file goes
to `Phone/Not brought in`). A phone's file carries the copy it started from (`base`), so a chore
deleted on the phone stays deleted instead of coming back. First run on a phone offers "Get family".

**D-053 Plan the meals, then put them on days (owner, 2026-10-27).** This Week becomes Meal
Planner, with three views. **Plan**: the planned meals only, by Breakfasts, Lunches, Dinners and
Snacks, not yet on days (one record, `pool`, shaped like a week without days); "Suggest meals" fills
it. **Assign**: those beside a calendar, to drag onto days. **Calendar**: the calendar alone, a week
(a row per meal) or a month (a box per day; a dropped meal keeps its own meal). Dragging onto a day
moves a meal out of the list; dropped on a planned meal, the two swap (from the list, the other goes
back to it). Snacks can be plain items ("Carrots") and a day can have several. Leftovers set aside
move with their meal by the same number of days; a meal in the list has none (they need a day).
Tapping a meal opens it - to change it, remove it, or say how it went and rate it. "To Shopping"
sends what the week or month on screen needs. Drag works by mouse and, after a press and hold, by
finger (`js/ui/drag.js` - native drag and drop does nothing on phones).

**D-054 Drag to reorder the dashboard (owner, 2026-10-27).** Settings > Your dashboard: drag a row
onto another and it takes that place (after it when moving down, before it when moving up), so two
apps go to the top in two drags. The arrows stay for keyboards.

**D-055 Plan in three steps: gather, sort, assign (owner, 2026-10-27).** Refines D-053. Plan
starts with gathering meals with no meal and no day ("what are we in the mood for?" - added, or
suggested); a gathered meal is stored with meal ''. Step two drags each into Breakfasts, Lunches,
Dinners or Snacks (or a planned meal's page has a Meal choice, for anyone who cannot drag). Step
three is Assign. A meal dropped on a day keeps the meal it was sorted into (a lunch stays lunch)
when that meal's row is not showing - with only dinners showing, the day is the target; when its
row is showing, the row it is dropped on decides. Dropped on a month day without a meal, it becomes
dinner. Drag fix: meal chips
are links, and a link has the browser's own drag, which cancelled ours on a real mouse - draggable
items now switch it off.

**D-056 A shop is any run of days; Cook today shows it (owner, 2026-10-27).** Shopping does not
start on a Monday, and not on the same day every week. "To Shopping" asks which days: from a day
(three days back to three weeks ahead) for 2 to 14 days, across week boundaries, and remembers
them (`shop-trip`). Cook today shows today's meals and, in a bar at the bottom, every meal of that
shop (or the next 7 days when today is not in one). Dragging a meal onto today's swaps the two;
dragging today's onto another day does the same. While dragging, every place a thing can be dropped
is outlined and the one under the pointer lights up.

**D-057 Good-for flags travel with a meal (owner, 2026-10-27).** Every meal chip in Meal Planner
carries small B, L, D, S circles for what the Cookbook says it is good for (its "Good for" tags; an
older "supper" counts as dinner), so sorting and assigning is easier and the flags stay on as it is
moved. A planned meal's page shows them with "Change", which opens a Cookbook screen to set them -
often after cooking it ("this was a nice dinner"). The Cookbook writes it; the planner only links.
Alongside: a save in one mini-app now also forgets what other mini-apps had loaded, so a change made
in the Cookbook shows in Meal Planner straight away instead of after a reload.

**D-058 The family's own Faith topics (owner, 2026-10-27).** The 25 guide topics were fixed in
code. Now the family's list is the guide's, plus their own, minus any they hid (one record,
`topics/family`). A new topic is typed right on a journal entry ("+ Topic") and ticked at once; the
same name in any capitals is the same topic (a hidden one is shown again rather than doubled).
Topics (from "Edit topics" on an entry or in the Bible guide) hides and shows any topic and removes
the family's own when no entry uses it. An entry keeps its topics whatever the list does; the
guide's starting passages come only with its own topics, and the family's logged passages and
questions show under every topic.

**D-059 Sending meals to Shopping again adds only what is new (owner, 2026-10-27).** A trip was
replaced by its start day, so overlapping trips counted shared meals twice, a resend after "Done"
asked for everything already bought, and a ticked line whose amount grew looked bought. Now each
planned meal remembers what it went to Shopping as (`sent`: recipe, servings, extra, leftovers,
its own ingredients). A send works out the meals' needs less what each sent before
(`stillToBuy`), so an unchanged meal adds nothing however many trips it falls in, and more people
adds just the difference. Shopping adds that on (`addMore`): onto a line of the same thing not yet
bought, else a line of its own. A meal is marked sent only after Add (Shopping returns through
`#/mealplan/sent/...`), so Cancel leaves it unsent; what was unticked as "already have" counts as
sent. Days of the last trip sent before this change count as sent once. Not covered: a meal sent
alone from the Cookbook ("To Shopping" there) is still its own send.

**D-060 Shop for the planned meals before they are on days (owner, 2026-10-27).** Sorting and
assigning are optional: "To Shopping" in step 1 (Gather) sends what every planned meal needs,
sorted or not, on a day or not, through the same send as a trip (D-059), so a meal later put on a
day is not bought twice. A sent meal shows a ✓ on its chip. Cook today lists sent meals that are
on no day under "Any day", first in the strip, to drag onto today (a meal already there swaps back
into the list); dragging one back to "Any day" takes it off its day.

**D-061 Removing planned meals: a bin while dragging, and Clear (owner, 2026-10-27).** Removing a
meal meant opening it and pressing Remove. Now, while a meal is dragged in Plan, Assign or
Calendar, a bin shows at the right-hand edge; dropping it there takes it off the list or its day.
"Clear" in step 1 empties the planned-meals list after a confirm (meals on days stay, the shopping
list is not touched). Both offer Undo in the notice.

**D-062 Filters and long forms fold away (owner, 2026-10-27).** On a phone, filters and the
Cookbook's item form filled the screen. One helper (`fold` in js/ui/common.js) makes a section
that folds into a single line; folded, its line still says what is on ("Recipe", "2 on",
"Everything"). Filters start folded on a narrow screen and open on a wide one; after that, open or
closed is remembered per section on this device (`familyhub.folds`, cleared with everything
else). Folded now: the filters in Cookbook, Meal Planner (choosing a meal), Faith journal, Places,
Shopping's kinds and Calorie Checker's browsing; the ingredient picker's "Search in"; and the
item form's "About it" and "Ingredients and method". Any record form can group fields the same way
(`group`). Record forms no longer use the browser's own check for required boxes (it cannot show
one inside a folded part and would refuse to save without a word) - they say what is missing. The
Save row stays at the bottom of the screen on a long form.

**D-063 One page with every step for laptops and phones (owner, 2026-10-27).** The setup was
spread over two how-tos and Settings. "Phone and laptop" (#/connect, linked at the bottom of every
page, from Settings › Google Drive, from How to use and from the phone's welcome) has it all in
order: set up a laptop, get Google Drive into the phone's file window (iPhone: the Google Drive app,
then Files › Browse › ⋯ › Edit), put Family Hub on the home screen, get the family onto the phone,
use it day to day - and fourteen things that can go wrong. It opens before a family exists, so a
new phone can read it. The words live in guide.js (CONNECT) and are tested for every part.

**D-064 A phone's Get and Send, one tap each from any page (owner, 2026-10-27).** The owner asked
why a phone cannot swap the file by itself - on opening, or every few minutes. A phone's browser
may read a Drive file only when the person picks it, and save one only through the share or save
window; doing it unattended needs a sign-in to a registered Google app, which D-013 rules out. So
the two taps are made as short as they can be: on a phone that has swapped the file once, the
header has "↓ Get" and "Send" in place of the status. Send lights up (●) while the phone has
something Drive does not - the household, or any mini-app record (each phone write is noted in
`familyhub.phone.changed`, compared with the last Get or Send). Opening the app an hour or more
after the last Get offers "Get latest". Found on the way: the time of the last Get was dropped on
every restart (normaliseDevice did not keep `fileOpenedAt`), so its reminder never worked - fixed
and tested.

**D-065 Sample chores per room (owner, 2026-10-27).** The owner asked for sample chores per room,
to show a new family how the app is meant to be used. Chores › Plan › Samples (also on the empty
Chores screens) offers eight groups - Kitchen, Living room, Bathroom (with a bath), Shower room,
Main bedroom, Baby room, Laundry, Whole house - each with daily, weekly, monthly and longer jobs.
Tick what fits, choose the room under "Into" (a new room, one the family has, or none - so the
laundry can go in the bathroom with the washing machine) and Add. They are the family's own chores,
not examples: nothing marks them, and removing the example family leaves them. A chore already in
that room is not added twice; the same chore may live in two rooms (two toilets). Daily chores
start today; the rest are spread over the coming days so a fresh list does not all come up at once.
How often follows common advice (bedding every two weeks, towels weekly); the family changes it.

**D-066 Finance becomes a set of decision tools (owner, 2026-10-27).** The owner set out a
long-term planning system - not a spending tracker - built from focused tools, each its own
mini-app under Finance, with things saved by name (this car, that house, this job) to compare and
come back to. First release, as the brief asks: the shared parts and two representative tools.
- **Simple / Advanced / Learn** bar on every calculator (Family Hub had no levels before; the
  choice is kept on this device). Inputs are kept while switching, so nothing resets.
- **Every default says where it came from**: Yours, a reference figure with source and date (prime
  10.75%, SARB 23 Sep 2026; CPI 4.5%, Stats SA September 2026), Illustrative, or Assumption.
  Defaults hidden in Simple are listed under the answer ("Also counted"), so no cost is hidden.
- **Saved by name**, with every input (so it can be rebuilt exactly) and the answer as it was.
  Saving under a new name keeps a new one. Tick two or more to compare side by side, with the
  biggest differences said in words.
- **Money calculators › Compound interest**, and **Cars › True cost**: instalment, interest, fees,
  running costs, sale price, what is still owed at an early sale, and the total cost of owning it -
  shown both as cash in and out and as drop in value + interest + fees + running costs, which are
  tested to agree (the loan's capital is not a cost on top of the price). What moves the answer
  most, better and worse resale, and each sum worked out in Learn.
- Maths in finance/maths.js, tested against textbook results. No discounting yet (said in Learn).
- Next, in order: more calculators (loan, savings target, inflation); Homes (bond, rent against buy,
  one house against another with travel to work); Children's future (from the ages already known);
  goals with Holidays' budgets; Job offers (take-home, increases, moving cost and payback); and a
  Money plan that puts every goal on one timeline. They are listed in the Library as coming later.
  (Homes was built next - D-067.)

**D-067 Homes (owner, 2026-10-27).** The second Finance mini-app, in the D-066 shape: three tools
sharing one set of inputs, so a price typed in one is there in the others.
- **A home**: the true cost of living in one home for a chosen time, bought or rented, with the
  trip to work counted (distance × 2 × days × cost per km, plus tolls; hours on the road shown, and
  an hour's worth shown beside it but never added). Total = cash out − what comes back (sale after
  selling costs and the bond, or the rental deposit) + what the money paid up front could have
  earned. Tested to equal value change + duty + fees + moving + selling costs + interest + running
  costs + travel + earnings given up. This is the owner's "closer to work but dearer" and "only
  staying a year" question: save each home by name and compare.
- **Bond**: instalment, interest, cash needed first (deposit, transfer duty, fees), the instalment
  at rates ±1 and +2 points, paying extra, and the 30%-of-income bank guide (labelled as a guide).
- **Rent or buy**: the same home both ways with the same money each month; whoever pays less saves
  the difference; who is ahead after N years, and the year buying gets ahead (if within 30).
- **Reference figures**: transfer duty from the SARS table (from 1 April 2025, confirmed unchanged
  from 1 April 2026 on sars.gov.za); SARS rate per km R4.95 (2026/27). Attorney and bond fees, when
  not entered, are a rough illustrative formula (R10 000 + 1.2% of the price, plus R10 000 + 1% of
  the bond), not the legal tariff - labelled so, with "ask a conveyancer".
- Amounts under R100 keep their cents (R4.95 a km), everything else is shown to the rand.

**D-068 Job offers (owner, 2026-10-27).** The third Finance mini-app. Each job - the one you have
and each offer - is saved by name, then compared.
- **Take-home from a payslip first** (the owner's choice); left empty, it is a SARS estimate,
  labelled as one: 2027 tax year bands, rebates and thresholds, medical credits (R376 / R376 /
  R254 a month), UIF 1% to R177.12, retirement deduction 27.5% up to R350 000; the employer's
  medical and retirement contributions as taxable benefits. Checked against sars.gov.za.
  Allowances are taxed like salary (a car allowance may be taxed less - said so).
- **Four views**: take-home, total package, what is left for the household after the job's own
  costs (travel, living costs that change, costs a benefit saves), and the long term.
- **Increases** are assumptions with a first-review delay; a performance bonus is never counted as
  certain, only shown beside. Today's money, retirement saved, milestones at 1/3/5/10 years.
- **Moving**: cash needed before the move (a refundable deposit counts as cash, not cost; the
  employer's allowance only if paid before), what is missing, months to save it from what can be
  put aside now, and whether that fits before the move. **Payback** from the projected extra each
  month, not one division; moving costs count on whichever side has them; months without pay
  count too. The salary overtaking and the running total overtaking are told apart.
- Compare chooses what to compare with (at first the job saved earliest) and over how many years,
  answers the three questions in words, tests smaller and bigger increases, and lists what is not
  money ("Worth weighing") without pricing it.

**D-069 Children's future (owner, 2026-10-27).** The fourth Finance mini-app. Ages come from the
birthdays in People through a new permission, **people:ages** ("See people's birthdays, to work out
their ages") - names alone (people:read) never carry a birthday. Children are those marked as a
child or under 25 with a birthday; one without a birthday is named, with a link to People.
- Each child's list starts from twelve milestones (day care, primary and high school fees, uniforms
  and devices, activities, tours, university fees, living away, licence, a first car, a deposit, a
  wedding) with illustrative SA costs in today's money. The family ticks, changes, removes (kept,
  marked, so it does not come back) or adds its own.
- **From budget or Save ahead.** Found while testing: saving now for every future year of school
  fees asked a family of two small children for R43 574 a month. School-type costs default to
  "From budget" (paid as they come; shown as the monthly amount they add, year by year); studies
  and starting out default to "Save ahead" (each payment its own savings goal, the saved-already
  and help-expected amounts used for the earliest first). Either can be switched per item.
- A yearly cost falls on the birthday the child turns that age; the year under way is in the budget
  now, not in savings. School fees grow at 8% a year (illustrative), the rest at CPI.
- The family view adds every child: what to put aside now, the budget now and at its highest, the
  biggest year, the years with more than one child's costs (shaded), and starting a year later.

**D-070 The money plan (owner, 2026-10-27).** The fifth Finance mini-app, and the one that joins
them: "if we want all of this, can we afford it, and what do we do now?"
- **Each month**: money coming in after tax, commitments, and a buffer kept back - or taken from
  this month's budget in one tap. Income and commitments rise once a year by their own rate
  (inflation, as an assumption): found while testing, a frozen income against twenty years of
  rising school fees reported a family over a million rand short.
- **Goals** are allocations, never costs counted twice: one or more payments by a month, and
  optionally a change to the monthly commitments from a month (a bond, school fees starting or
  ending). Must or want to. An emergency fund (months of commitments) is a must-have goal.
- **Brought in** (read-only permissions, shown by name): trips with a budget (left to pay + 10%),
  saving goals, saved cars (cash up front, then instalment and running costs), saved homes and
  bonds (cash to move in, then the monthly cost), and each child's save-ahead costs as payments
  with school-type costs as year-by-year changes to the commitments. Copies, with Update.
- **The engine**: each month the free money goes to the goal due soonest; a goal not funded by
  its month is short. Then: the least extra a month that makes everything fit, how many months
  later each short goal would fit, the amount that would fit, whether the must-haves alone fit,
  and when commitments outgrow income.
- **Job what-if**: a saved offer against the job saved first - the change each month (from Job
  offers' projection) and the cash to move go into the plan, and the difference is said in words.

**D-071 Variations of one meal (owner, 2026-10-27).** The owner wanted different versions of the
same meal - a cheese sauce, a pepper sauce, a mushroom sauce from one home-made sauce - "instead
of each one being different". Named **Variations**. A recipe keeps a list: each has a name, the
ingredients it leaves out (tapped from the recipe's own, never typed), the ones it adds (the usual
ingredient search), and steps added after the method; a swap is leave out + add. Ratings, notes and
preferences stay with the one recipe (the older "(our version)" copy, variantOf, remains for a
truly separate recipe). The recipe page shows "As is" and each variation as chips; ingredients,
method, nutrition, "Plan it" and "To Shopping" follow the one shown. A planned meal keeps the
variation's id and its ingredients (the existing per-meal ingredients path, so shopping, leftovers,
cooking and nutrition need no change) and can be switched under "Which way"; it is not shown as a
hand-changed meal. Allergens stay the recipe's, and say so when a variation is shown.

**D-065, more sample rooms (owner, 2026-10-27).** Kids' room (no beds: toys and floors), Steps,
and Workshop (a work or company room: tools, parts, the floor and the bench).

**D-072 Own or rent, as like for like as it gets (owner, 2026-10-27).** Replaces D-067's Rent or
buy. The owner: it is situational; colleagues swear by renting while rents climb; calculators assume
2 to 5% of the value on maintenance a year when the real figure has been small; upgrades (a R30 000
bathroom) add more to the price (R50-60 000) than they cost, and only an owner can do them. The app's
purpose (saved): show people what they have not thought of, and let them put their own values in.
- **Two starting points**: buying against renting (different places, each its own rent or price
  and travel), and keeping the home we own against selling it and renting (value now, bond owed,
  years left; the sale now after costs, bond and tax is what the renter invests).
- **Their own figures first**: maintenance as a rand amount (a % only if chosen), upgrades with
  cost, year and value added, house growth from their own home's history (bought for, when, worth
  now - "Use it"), the renter's investments before tax with the share lost to tax, and how much of
  the monthly difference really gets invested.
- **SARS**: the primary residence exclusion is **R3 million** of gain (not R2 million, as first said
  in conversation - corrected from sars.gov.za), plus the R50 000 annual exclusion, 40% included,
  at the person's rate. Transfer duty as D-067.
- **Shown**: who is ahead after the chosen years, when owning gets ahead, where it changes sides,
  "What it hangs on" (the house growth and investment growth at which they come out level - what
  each side is assuming), "Did you think of…" (each forgotten factor ticked with its value or
  marked not counted), what moves the answer most, and year by year.
- Tested: a home growing exactly as fast as after-tax investments, with no costs, comes out level.

**D-091 Creators and video links (owner, 2026-11-01).** One household list of creators - a name,
one channel or site link, a note - kept with People in the household (so phones get it in the
family file, and two devices' additions merge like people). Faith journal entries, Cookbook items,
Exercise plans and activities, and Finance goals keep `creators` (ids) and `videos` ({url, title}).
Only http(s) links are kept; they show as plain links opening in a new tab - nothing is embedded or
fetched. Apps get `hub.creators` through the first-party permission `household:creators`; the list
is edited (renamed, relinked, removed) on the People page. This is also the "sources" of the Faith
design agreed on 2026-10-27. Parenting will use the same list once it exists. Not built: a
creator's page listing everything that names them across the apps (each app's index would need it).

**D-092 Importing a recipe from its text (owner, 2026-11-01).** Cookbook › Import: paste a recipe;
it is split into a name, "Serves", the ingredients and the method (by "Ingredients"/"Method"
lines, or else by which lines start with an amount); a video link becomes a video, another link
the source. Each ingredient line is matched to our foods: what the family matched those words to
before (kept in the Cookbook's settings as `aliases`, words cleaned of "chopped", "large" and
plurals), then our own items by name, then the nutrition's careful matcher (D-035) - never a loose
search. Units: oz, lb to g and fl oz, tsp, tbsp to ml, exactly; a cup (250 ml, or 240 ml chosen)
becomes grams only from a known density - the family's own "cup"/"tbsp" size for the food first,
then the food database's measures - and never for liquids; otherwise ml. It opens the recipe form
filled in, each row showing what the recipe said and how it was matched; changing a match there is
remembered on Save. Nothing is saved before Save.

**D-093 Starter meals; fillings and sauces that go with meals (owner, 2026-11-01).** The owner: "I
don't want 50 different items of the same meal" - burgers, pasta, stew, pizza, porridge are one meal
each with versions (D-071 variations). Three additions:
- **Goes with**: a filling or sauce (an own ingredient, with what a batch makes) ticks the meals it
  goes in. Each ticked meal gets it as one of its variations (`from` the item, id `with_<item id>`,
  a whole batch scaled to the meal's servings); unticking takes it away. Kept on the meal itself, so
  This Week, Shopping and nutrition need nothing new. One variation is chosen at a time, so a meal
  with both its own versions and fillings offers them side by side, not combined.
- **A version of a version**: a line using one of our own items can name which of its variations
  (`variation`) - the pepper steak burger uses the Sauce's pepper version; shopping, nutrition and the
  ingredients opened up all follow it. Own ingredients can now have variations; chosen under Variations.
- **Samples** (Cookbook › Samples): Sauce (pepper, garlic, mushroom, cheese), Burgers, Pasta
  (bolognese, creamy chicken, mac & cheese, tuna bake), Stew (lamb, chicken, bean & lentil),
  Pancakes, Toasted sandwiches, six fillings, Pizza dough and Pizza (six toppings), Flapjacks,
  Porridge (peanut butter, berries, kids', white pap), Cooked rice (yellow) and Fried rice; then
  Lasagne (on the cheese sauce; chicken & mushroom, spinach & butternut), Vetkoek (every pancake
  filling goes with it too) and Plate of food - a balanced plate (protein, starch, vegetables,
  something fresh) whose versions swap the parts: steak/sweet potato, fish/potatoes, yellow rice,
  mince/pap. Fixed ids
  (`rec_s_…`), so adding twice changes nothing and what one needs (the sauce, the dough, the rice)
  comes along. Every ingredient is linked to a food in the food list (water apart; a test checks).
  Amounts are for 4 and are a starting point, not tested recipes. Rice is not linked to Stew: with
  one variation at a time it would have replaced the lamb or chicken choice.

**D-094 Medical: outstanding medical accounts (owner, 2026-11-02).** Not a medical history - no
diagnoses, only the money and the paperwork. Its own section and Home tile. One entry is an account,
invoice or quote from any doctor or provider, for one family member (or the family): its date,
amount and due date; what we paid (any number of payments, each with a day, amount, reference and
who was paid); medical aid and gap cover each with a status (not claimed, to send, sent, paid, part
paid, declined), the day sent, what they paid and whether they paid the provider or us; a follow-up
day and note; and where the proof is - the invoice, our payment and the claim statement - as a file
name, a folder in the family's own Drive folder, or a link. Nothing is uploaded or opened. Owed =
amount less our payments and anything paid to the provider for us; a quote owes nothing until
"Now owed". Out of pocket = what we paid less what came back to us. Lists: Outstanding, Follow-up,
Medical aid, Gap cover, All, by person. The Home tile says "2 due this week · 1 follow-up" (due
within 7 days, follow-ups on or before today), and nothing when nothing waits - the first app to put
a line under its tile, through `tileNote(hub)` in its module (`tile: true` in the catalogue).
**Tax year** (SARS, 1 March - end of February, named by the year it ends): per person and the
family, charged, paid by us, medical aid, gap cover, out of pocket and still owed; proof still to
note; claims not settled; and paid accounts never sent to medical aid (they will not be on the
scheme's tax certificate). A list of what to gather, and plainly not tax advice. An entry counts in
the year of its own date, not of each payment (marked to split by payment day if that matters).

**D-116 Homes and Cars in the order you go through them (owner, 2026-11-12).** The owner: the
sections felt the wrong way round. The Story is the hub where the name goes in first, so it comes
first and is where a home or car opens; then Financing; then the questions in the order you meet
them - Online, General (was Questions), Viewing, Feeling. Each stage is a step you may not need to
take: after it, **Go on** or **Stop here** (`look.go`), with that stage's walk-aways and must-haves
not met shown as the reasons. Feeling ends in **Buy it** or **Walk away**. The Story's first part,
and a Compare row, say where it stands ("Stopped after Online", "Through Online, General - next:
Viewing"). It is a choice, not a gate: every stage stays open, in line with structure that helps
and never forces. Old links to Bond, Rent or buy and the like still open on Financing.

**D-119 Salary and costs; the budget's starting set; food per meal (owner, 2026-11-13).** Someone
started on R50 000 a year 3.5 years ago in Cape Town: with the raises they have had, are they better off,
or "more broke" because of what their own costs did? **Salary and costs** (Finance, app `salary`) takes the
salary started on (a year or a month, before tax or take-home), the month started (empty: today, a new job),
each raise on the anniversary, and the raise expected from now on (CPI, Estimated). Each cost rises at its
own rate: the family's own from "then and now" for the past, its own % from now on, otherwise a sourced
starting rate for that calendar year, labelled Estimated - CPI (Stats SA yearly averages 2020-2025, 2026 the
latest), rent (PayProp 2026: national 4.7%, Western Cape 9.7%, one tap), medical aid by scheme (each
scheme's announced 2026 average; 2025 for Discovery and Bonitas), electricity (NERSA 9.01%), a bond 0%
(it follows the interest rate). Petrol has no sourced history in the app, so it is then-and-now or CPI.
Life events (Married, A child, Medical aid, Move house, Income, Something else) add an amount a month in
today's money from their date, rising like the cost chosen; the hints name what to think about, with no
amounts. Graphs, each titled by its question: "Is your salary keeping up with your own costs?" (take-home
in the start's prices, as % more or less than at the start, beside CPI only - a rand scale from zero
squeezed the lines flat) and "What salary would you need, year by year?" (needed = costs + events -
income + what was left over at the start, kept in step with the family's prices). Advanced: where the
extra went, what could change the answer (each rate 2 points either side; a bond left out), year by year.
A gross salary goes through the 2026/27 SARS tables for every year, and the page says this makes tax take
a little more of each raise. Saving reuses savedPanel, which now leaves out Compare when a tool has none.
**The budget** (Budget and goals 1.3.0): an empty month offers **Starting set** - nine categories with
the items people forget (the owner approved the list), no amounts. Each category can be ticked "We don't
have this", renamed, removed and added to; its plan is its items' total (`plannedOf`); old months without
items are unchanged. **Food per meal**, under Food: food only or groceries too (then the cleaning and
toiletries in it come off), people eating at home (from People), and the family's own share of a day for
breakfast, lunch and dinner - the owner: breakfast is usually cheaper than lunch, and lunch than dinner,
but each family lives differently. The starting split is 20/30/50, labelled Estimated. It shows each
meal a person, for the family and a month (what there is for cereal, milk and bread), and how many family
dinners eating out uses. The brief's example ("R6 000 for 4 is about R50 a person a meal") was a day, not
a meal: R6 000 for 4 is about R49 a person a day. Links: Food to Meal Planner; the budget to Salary and
costs, whose **From budget** takes the categories (own-rate items such as rent, medical aid, petrol and
electricity stand alone; the rest of each category rises with CPI).

**D-121 One level for the whole app: Simple, Advanced, Expert (owner, 2026-11-13).** Reverses D-005's
"no app-wide levels". The Finance tools each had their own Simple / Advanced / Learn chips, found only deep
inside (Finance, Homes, a home, Financing) and looking like any other button. The owner: it is "one setting
across the board over all apps", called Expert, "part of our app design philosophy", like the other Detronics
apps - under the top bar, following you down the page, foldable to "a little tab in the center of three dots".
- `js/ui/levels.js` holds the level (this device, `familyhub.level`; the old Finance choice is read once,
  Learn becoming Expert) and the bar; `shows()` is the same for every app (`'learn'` still works).
- The bar is the header's second row, so it is sticky with it: small chips, the chosen level's sentence
  (hidden on a phone), and **Hide**; folded, a small ⋯ tab under the header opens it again.
- The seven Finance tools' own bars are gone; they read the one level.
- **A bug it brought (fixed in v0.25.6):** Finance's shared pod.js passed the level on with
  `export { shows } from`, which makes no name inside the file - its own input panels then stopped every
  Finance tool that uses them ("shows is not defined"; the owner found it in Salary and costs). It now
  imports and passes on; `tests/imports.test.js` fails on any file calling a name it only passes on (shown
  to fail with the bug put back).
- **Thin (v0.25.5):** the first bar used the page's full-size chips - the general .chip rule, later in the
  file, overrode the small one. Now a 26px row of 22px pills in 12px text, the chosen one filled, as in the
  Detronics mode bar the owner pointed to.

**D-122 Money that is yours, and money paid out; the moments on a graph; the rental deposit (owner, 2026-11-13).**
"Buying R50m, buying paid out R27m, renting instead paid out R20m, renting instead R13m" - which is money for
yourself and which is a cost? The names were cut off at the line ends and said too little. **What each side is
worth** now uses the app's one sign rule: what each side leaves you above zero (zones "Yours" and "Paid out"),
everything each has paid out below. Short names fit at the line ends - Buy, Rent, Buy cost, Rent cost (Bought,
Keep, Sell, rent for a home we own) - and a key under the graph explains each in a sentence; a line's `note` in
`lineChart` gives the key, a dashed line's key is dashed, and each cost line takes its side's colour. The main
graph's line is **Gap** - what buying leaves you minus what renting leaves you - with "Buying leaves more" above
zero and "Renting leaves more" below: "instead" is gone from every name (Renting, Buying). **The moments** (Today,
Bond paid off, You sell, where one side starts to leave more) were labels written inside the graph that overlapped
when close; now every graph draws each as a dashed line to the top with a numbered tag above the plot, the names
in a numbered key under it, the full name on hover (SVG title), and the readout names a moment when you touch
it. End labels are kept inside the graph. **The rental deposit:** buying against renting a similar home never
asked for the similar rental's deposit. It is now asked ("Its rental deposit"), paid on day one so the renter
cannot invest it, and back at the end. Under the Rental Housing Act s5(3) the landlord keeps it in an
interest-bearing account and pays it back with the interest; "The deposit earns" (left empty, no interest
counted) grows it, and its (i) says to ask the landlord the rate. "Did you think of..." names the deposit -
not counted yet, or counted with or without interest. **The 13% note** for the example now shows the sum: the
monthly rate that ends a year exactly 13% up is about 1.024%; 13% / 12 = 1.083% a month ends the year 13.8% up;
over 20 years R1 becomes R11.52 against R13.28.

**D-123 The example on our own figures; the answer row (owner, 2026-11-13).** For the video the owner wanted
to show "how finicky these values are, and that you cannot just take one snapshot". A second example, **Oranjezicht
2-bed (our figures)**, is the post's home with four of the owner's figures: investments 10% (tested 8-12) instead
of 13, house prices 9% (tested 7-11) instead of 7 - "my house did grow 11.5% per year so far" - the bond over 14
years instead of 20, and selling after 15 years instead of 20. Worked through the app's own sums: the post's
figures leave renting R41.1m more (tested -R114.7m to +R20.2m); the two growth rates alone turn it to buying
R5.5m more; with the shorter bond and stay, buying R1.3m more with the tested range centred on zero (-R26.1m to
+R27.3m); kept as cash instead of invested, buying leaves more across the whole range (+R12.2m to +R41.2m). It is
added once beside the first (its own setting, `exampleOursAdded`), opens on Financing, and shows "What we changed
from the post" - each change, the post's figure, ours and why - in place of the post's comparison. **The answer
row** (a month now, who wins, bond paid off) read as more input: it now has its own heading, "The answer", its
boxes are darker than the inputs, and who wins sits in the wide middle (1 : 2 : 1); on a phone it goes first,
full width, with the other two side by side under it.

**D-124 The examples name no one; the creator is in Finance's Creators (owner, 2026-11-13).** "I very much
appreciate [her] post. And don't want to show where she's wrong, or that she is wrong at all. I just want to show
how finicky these calculations actually are." The example home no longer names or links its source, and no longer
sets the post's results beside Family Hub's: the side-by-side table and "Why they differ" (D-116) are gone from the
page. "What the example leaves out" is now "What to try", each line about the example's own figures ("Here
investment growth is counted before tax"). Our figures' panel is "What we changed", against "Example", not "The
post". The guide tile says the same. The creator stays where the owner wants her - in Finance's Creators, a good
person to follow - with her post as a video; for new families its note no longer ties it to the example.
`exampleCheck` stays only as a test that the model works the published figures through sensibly.

**D-125 Raises are dated entries; no timeline assumed (owner, 2026-11-14).** Salary and costs put one raise on
each anniversary of starting. The owner: "The raises I had so far is not on the anniversary... it can be every 6
months, but it normally pulls to December and then a midterm in like June, July. But that is not for everybody...
don't assume it's every year and don't assume any timeline. Some people get a raise a month after they start. So
just let them add raise entries." **Your raises** is now a list: **Add raise** gives a row with the month and the
year picked from lists and the percentage; **Remove raise** takes it away. Each raise counts from its month (one
dated on or before the start month is shown as not counted: the start salary has it). A raise you know is coming
goes in as an entry too. After the last entry (or today, if later) the yearly raise "After your last raise, a
year" - yours, or the inflation rate labelled Estimated - is spread month by month, so no raise date is assumed;
the answer says which raises are yours and which assumed. Year by year shows "Pay rose" over the 12 months before
each row instead of an anniversary raise. Saved before this, one figure per anniversary is read as dated entries
on those anniversaries, so nothing saved is lost.

**D-126 A raise as the new salary (owner, 2026-11-14).** "Or perhaps they can just add their new salary from
that day onwards if they don't know the percentage." Each raise entry takes the percentage or the new salary from
that month on, in the same terms as the salary started on (a year or a month, before tax or take-home); typing one
clears the other, and the entry shows both worked out - "R54 000 a year take-home, +8%" - still one entry with one
Remove raise. A new salary replaces the pay that month; the raises after it build on it.

**D-127 Amounts grouped in threes as you type (owner, 2026-11-14).** "As I'm typing in a value, because we're
working perhaps with money in the range of millions, help the user out with counting the zeros." Every amount box
in Finance - Budget and goals, Homes, Cars, Job offers, Salary and costs, Children's future, Money plan and the
calculators - puts a space before each group of three digits while you type: 1500000 shows as "1 500 000". The
caret stays after the digit you typed, a decimal comma or point is kept, and what is saved is the plain number.
One flag on the box (`money: true` in el(), js/ui/dom.js; the grouping is pure in js/digits.js). Percentages,
years and counts stay plain number boxes.
The save box under each Finance tool suggests a name for that tool - "Our flat, selling after 10 years" on
Homes, "My pay since 2022" on Salary and costs - instead of the car example everywhere (owner, same day).

**D-128 The table follows the raises, not the anniversaries (owner, 2026-11-14).** After D-125 the raises were
dated entries, but the Year by year table still had a row on each anniversary of starting, so raises in December
and June showed as "March 2023 6%", "March 2024 3%" - it read as if they came on the anniversary. "We only get
bonuses at December... and we do have a mid-year performance analysis." The table is now Raise by raise: the
start, a row in each raise's own month with that raise, today, then a year at a time ahead; each change is since
the row above. The raises themselves stay what D-125 made them: Add raise, month and year from lists, Remove raise.

**D-129 No HTML from strings (security audit, 2026-11-14).** `el()` had an `html:` attribute that set
`innerHTML`; only constant icons used it, but the next feature to pass data through it would have been a
cross-site-scripting hole. It now throws. Icons come from `icon(name)` in `js/ui/dom.js`, which takes only a
name from a frozen map (and a size) and builds `<svg>`/`<path>` nodes; the house mark is built from nodes in
`common.js`. `el()` also drops `javascript:` links and gives every new tab `rel="noopener noreferrer"` (the skill's
hardened `dom.js`, r12). Printing (`js/print.js`) builds the page from nodes: callers pass a title and text, or
columns and rows, never markup. `tests/security.test.js` (the skill's shared test) fails on any HTML sink in `js/`.

**D-130 Family Hub's own address (security audit, 2026-11-14).** Every Detronics app is served from
`detronics-apps.github.io`, one origin, so any of them could read Family Hub's storage and use its folder handle.
Family Hub moves to `familyhub.detronics.co.za` (`CNAME`; the owner sets up DNS, the Pages custom domain,
verification and Enforce HTTPS). Browser storage does not move with it, so a note on every page - until this
device presses Done - says: with a Drive folder, reconnect it at the new address; without one, save a family
file first and open it there. Nothing in the code depends on the host name (a test checks). The note must be
live for a while **before** `CNAME` is published: once it is, GitHub redirects the old address at once.

**D-131 Ask for a Family Hub folder, not the whole Drive (security audit, 2026-11-14).** The steps said to pick
"My Drive"; the browser then grants read/write to the whole Drive for the session. Now: make a folder called
Family Hub and choose that. If the picked folder has other files, no `familyhub.json` and another name, Family
Hub asks first - Choose another folder, or Use it anyway (which makes FamilyHub inside it, as before). A folder
already holding Family Hub, an empty one, or one called Family Hub is used without a question. `chooseRoot`
moved to `folder-sync.js` (pure, tested).

**D-132 A Content Security Policy (security audit, 2026-11-14).** `index.html` carries a strict policy as the
first thing in `<head>` (scripts only from the app, no inline code, no `eval`, `connect-src 'self'`,
`object-src 'none'`, `base-uri 'none'`, `form-action 'none'`), and a referrer policy. The load-failure note moved
from inline script to `js/boot.js`. Mini-apps run in their own `sandbox.html` instead of `srcdoc` - a srcdoc frame
inherits the app's strict policy and could not run them. The frame keeps `sandbox="allow-scripts"` (never
same-origin) and its own sealed policy (`default-src 'none'`, `connect-src 'none'`); it says ready, and gets the
bridge, theme and the fingerprint-checked code by `postMessage`. Every permission check is unchanged. Styles keep
`'unsafe-inline'` because some places set `style` as a string.

**D-133 Say it straight (security audit, 2026-11-14).** Privacy no longer tells families not to store medical
details in an app made for them: it says everything is stored unencrypted in this browser and the Drive folder,
who can read it, what to do on a shared or public computer, and how to remove the browser's own access
(Site settings › File editing › Reset), which Disconnect now says too. The first time Medical or Finance opens
on a device, one line says it is stored unencrypted. "Found a security problem?" (Privacy, About) goes to GitHub's
private vulnerability reporting - no email address is published. `SECURITY.md` says what happens next and how a
bad version is withdrawn.

**D-134 A gate before publishing (security audit, 2026-11-14).** `.github/workflows/test.yml` runs every test on
each push and pull request. From now on a change reaches `main` by a pull request from `platform`, merged when the
tests are green and the owner has read the diff.

**D-135 Small things (security audit, 2026-11-14).** The two links with only `noopener` now also have
`noreferrer`. Family files and CSVs over 50 MB are refused before they are read, with a plain message.

**D-136 Connecting Drive says which family it means (owner, 2026-11-14).** At the new address a laptop starts
empty, and choosing the Drive folder asked "Your Drive folder already has a family" with Cancel, Merge and Use
folder - "Use what folder? ... Use folder does not tell me which one of those 2 options you just gave me you're
going to use." A device with nothing on it (no people, chores or history) now simply takes the family from Drive,
with no question. When both have a family, the question is "Which family should this device use?", each button
is explained beside it by name - Use Drive (this device opens the Drive family; what is on this device is
dropped; Drive is not changed), Combine (this device's people and chores are added into the Drive family),
Cancel (nothing changes).

**D-137 What each level is for (owner, 2026-11-14).** "Simple is the minimum information required to do the
calculations. Advanced is all the nice to haves, and expert explains every category and like what the different
vocabulary words mean and how the formulas are calculated." The level bar's sentences now say exactly that. In
Salary and costs, Your costs and Life events are nice-to-haves, so they show from Advanced; at Simple the answer
uses prices in general (CPI), and if costs or life events were added, one line says they are still counted and
that Advanced shows them. The other tools are to be checked against the same rule.

**D-138 Every Finance tool checked against what Simple is for (owner, 2026-11-14).** Following D-137, the
nice-to-haves move to Advanced. Homes: the month you buy in, moving in, household income, rent rises and the rental
deposits, levies rising, maintenance, the agent's commission, the electrical certificate, money kept for
renovations or just in case; the sections Upgrades, Getting to work and Your situation; and the panels What if,
repairs, situations, how much of the home is yours, can you carry it, what would it take, and what each side is
worth. Simple keeps price, deposit, rate, term, how long you stay, the similar rent, rates, levies and insurance,
the two growth rates, selling first, the answer, the main graph and Sell after. Cars: service, tyres, oil,
licence, repairs, where fuel is bought, fuel or electricity use and the electric shares. Job offers: the whole move,
other costs that change and what is not about money. Budget: Food per meal; a goal's interest or growth. Money
calculators, Children's future and Money plan already fitted. A figure you set that the level hides still counts,
and one line at the top says so - the answer never changes silently when the level does.

**D-139 Life events on show (owner, 2026-11-14).** Salary and costs could already add getting married, a child,
someone on the medical aid, a move, a partner's income or something else - but only behind one "Add event" button,
and "I did not even think of clicking that button". Each kind is now its own button under Life events ("Add:
Married, A child, Medical aid, Move house, Something else, Income"), and the text names them.

**D-140 Terms are taught, not replaced (owner, 2026-11-14).** "If something is called CPI, then use the term, but
also make sure that people seeing it also somewhere on the screen can see what it means... educate me." CPI stays
wherever it shows, with its meaning beside it - "CPI, the consumer price index: how much prices rise in general,
measured by Stats SA" - in the inflation source line every tool shows, Salary's sentences, its table, graph and
Expert steps, Money plan, and the guide. Every term from now on gets the same: its meaning on screen or behind an (i).

**D-141 Salary and costs: we do the thinking, one line each (owner, 2026-11-14).** "I want us to do the thinking
... they should state if it is not applicable to them" - but "that does not mean just splitting one button into 20
other buttons". (1) Prices rise by, in Simple: CPI (4.5%, Stats SA) until the family types its own; every cost's
starting rate and the yearly raise follow it. (2) A new plan lists rent, medical aid, food, school or daycare,
electricity and petrol, one line each with a tick and how fast it usually rises (and from where); unticked counts
nothing; no amounts are filled in. (3) The children on the People page appear under Life events, each from their
birthday, with one amount a month ("perhaps I just want to add like 4,000 rand per kid"); More detail opens school
or daycare (or at home), medical aid, food, nappies (to about three) and clothes, used instead when filled in. A
child already there when the job started is not counted twice - what was left over then already paid for them.
Salary may now read birthdays (people:ages). (4) A bonus: none, a 13th cheque (one month's pay a year) or another
yearly amount, spread over the year and taxed with the salary. (5) Life events back to one Add event button.
No starting amounts are made up; the "R7 000 a child" the owner heard is not used.

**D-142 What we buy (owner, 2026-11-14).** "If a recipe calls for half a tomato, I know I need to buy a tomato ...
and then I know what I will have spare." Foods already knew their sizes from USDA FoodData Central ("1 medium
tomato = 123 g", "a medium head of iceberg = 539 g"). New: the Cookbook's Packs screen ("What we buy") keeps the
packs the family buys a food in - a tray of 18 eggs, a 1 kg bag of frozen peas - noted by them, removable. The
shopping list and At the shop then say "buy 1 × tray of 18 - 13 spare"; anything counted whole says "buy 1 - ½
spare". Cups are never guessed into grams.

**D-143 Plan my week (owner, 2026-11-14).** "When I'm really just tired of thinking, to just plan out the week and
get like a balanced meal plan ... I can just reject the suggestions you give me. But I don't know what I don't know."
Plan week (Meal Planner) fills every empty breakfast, lunch and supper of this or next week from the family's own
Cookbook: meals marked good for that meal (a meal marked for none counts as lunch or supper; recipes, fillings and
doughs are parts of meals and are not planned), favourites first, two new ones a week while tried ones are left,
nothing from the last two weeks until the rest are used, not the same protein or starch at the same meal two days
running, and nothing someone cannot eat. One snack idea a day from an editable list (carrot sticks, apple slices,
yoghurt...). Every pick has an ×; the next idea takes its place. Nothing goes in until Put in.

**D-144 Two fixes from the financial tools review (owner, 2026-11-15).** (1) A car paid in cash - the deposit
covering the price - no longer shows a loan: the default initiation fee (R1 207.50, "added to the loan") used to
create a R1 208 loan with a R69 monthly fee, so "cash" showed about R4 000 of interest and fees. With no loan there
is no initiation fee and no bank fee. (2) The Phone and laptop guide still said "choose My Drive" and "Use the
folder's family"; it now says to make a folder called Family Hub and choose that (D-131), and names "Use Drive"
(D-136). Not changed, by the owner's decision: the car tool does not count what the cash could have earned -
"you needed the car"; renting or cycling a car is out of scope.

**D-145 New or second-hand, and the balloon on its own (owner, 2026-11-15).** "It is also valid to compare buying a
second-hand car versus buying a new car ... how would you build up the balloon payment at the end? Or are you just
then selling the car before the balloon payment is due?" Each car is now New or Second-hand (Simple). A new car has
no past, so its accident, owner, service-record and wear checks are left out (the papers, the test drive and the
feeling stay), and it takes a warranty and a service plan in years and/or km (Advanced, from the dealer's offer):
while the warranty lasts, "Other repairs" count nothing; while the service plan lasts, services and oil count
nothing - each ends at the years or the km, whichever comes first at the distance driven. The balloon is shown on
its own: the amount and the month it is due; sold before then, what the sale leaves after the bank is paid (or what
would still be owed); kept to the end, three ways worked out - save for it (the balloon spread over the loan's
months), finance it again (a 36-month loan at the same rate, with its interest and fees), or sell it then. None is
recommended. Compare adds New or second-hand, the month from the budget (instalment and running costs), the balloon
and the cover. No depreciation, warranty or price figures are filled in for new against used: the family puts in
the dealer's offer and what such a car sells for.

**D-146 The move is done (owner, 2026-11-15).** "All devices using the app has been moved over to the new domain
name. So remove that tag at the top of the screen." The note about moving to familyhub.detronics.co.za (D-130) is
gone. Devices that pressed Done keep the harmless mark in their settings.

**D-167 Reference figures updated (owner's video brief, 2026-11-26).** CPI 4.5% (Sep) to **5.2%** (Stats SA,
October 2026; the Reserve Bank's site shows the same). Electricity rises by **6.64%**, the City of Cape Town's household
increase for 2026/27, not 9.01%, which is Eskom's increase to municipalities - other municipalities differ, and the
source says so. Medical aid gets the **2027** increases (Discovery 8.2%, Bonitas 8.7%, Momentum 7.9%; Moonstone,
BusinessTech, The Citizen); "from now on" and later years use the latest a scheme has announced. Every default that
follows CPI (costs rise, fuel rises) moves with it.

**D-170 When the browser's storage does not answer (owner, 2026-11-30).** Opening Family Hub showed "Homes was
stopped ... Reconnect your Drive folder" and "Saving..." spun for ever. Chrome had left Family Hub's IndexedDB
database unanswered - no success, no error - so the remembered Drive folder could never be read, and nothing said so.
Now the app waits 5 seconds, then says what happened and offers Reconnect: choosing the folder again works without the
remembered one. Closing every Family Hub tab and restarting the browser also clears it.

**D-169 Bad start and Good start count for a home bought this month (owner, 2026-11-27).** Found while making the
video reports: the first rate line was dated the buying month, but the first instalment is the month after, so the bond
skipped it - both buttons gave the same answer. "Yes, fix it." A rate change dated the month the bond starts, or
earlier, is now the rate it starts at (the later one wins), which also fixes a "Rate changes" line typed for the buying
month. Bad start and Good start for a home being bought now start at the first instalment, so the five years are 60
instalments. A home we own already is unchanged: its lines start this month, well after its bond began.

**D-168 The range Compare tests, shaded on prime's graph (owner, 2026-11-26).** "I do not see the tolerance bands on
the graph." "What prime has been" now shades the range Compare tests for the bond rate - by default prime's own 20-year
low to high (7% to 15.5%), or the range set in Compare. Bad years sit at the top of the band, good years at the bottom.
Compare's "Where each would leave you" keeps its two plain lines: the range graph right under it already shades good
and bad years for the gap between the two, which is the number that decides.

**D-166 Prime plus your margin, prime's history, and bad or good starts (owner, 2026-11-26).** "To be more accurate,
we want to use prime plus a percentage... stating what is normal, and also giving a chart of what has been historically
accurate as prime... adding in the tolerance... so that we can see the effects if we hit a good few years versus if we
hit a bad few years." Owner's choices: today's prime, 20 years of history, +1 to start.
- **The rate is two boxes** (`type: 'rate'` in pod.js `input`): Prime (today's, or Average, or typed - kept as
  `primePct`) and Your margin; "= 11.75% a year" beside. The rate itself (`ratePct`, `bondRate`) stays the figure
  every sum uses, so saved homes and cars keep their rate - their margin is simply shown as rate less prime. A new home
  starts at prime + 1 (cautious, the owner's choice); cars keep prime + 1.5. Ours already shows prime in the month the
  bond started, from the history.
- **What is normal:** through ooba the average bond was granted at prime less 0.66 in Q2 2026 (ooba quarterly data);
  each bank sets its own margin from deposit, income and credit record.
- **Prime's history** (js/apps/finance/prime.js, tested): every change since 2005 - BetterBond's table for 2005-2016
  (its year-end values match TradeAnswers', except 2008, where TradeAnswers has 15.5% and BetterBond 15% from 12 Dec),
  Unmapped Dataworks' list of every Reserve Bank change since 2015 for 2016-2026 (TradeAnswers agrees to the day or
  one day off), and 10.75% today confirmed on resbank.co.za. The Reserve Bank's own pages only show the last month.
  Last 20 years (Dec 2006 - Nov 2026): low 7% (Jul 2020), high 15.5% (Jun 2008), average 10.18%.
  "What prime has been" under the bond (Advanced): the graph, and this bond's instalment at the low, average and high.
- **Tolerance:** the range's bond rate now runs from prime's 20-year low to its high (-3.75 to +4.75 points from
  today), margin on top, for both Narrow and Wider.
- **Bad start / Good start** in What if…: two "Rate changes" lines - prime at its 20-year high (or low) plus the
  margin for five years, then the average plus the margin. Timing matters: bad years early cost more, while more is owed.

**D-165 The key goes under the graph, never on it (owner, 2026-11-24).** "Do you never add legends inside the graph
on the line? Because it cannot be read. This is just not how legends work. It's either on the side, it's either at
the bottom, and it's for a reason. It's because you overclutter the actual visual window." Every line chart drew each
line's name and last value at its end, in a strip to the right, nudged apart and cut short ("Oranjezicht 2-bed..."),
with "30% of income", "↑ Buying leaves more" and the chosen-year value written inside the plot. Now `drawChart`
(js/apps/finance/pod.js) writes nothing in the plot but the axes and the numbered moment tags; the right strip is
gone, so the plot is wider. Under the graph: the year it ends ("After 50 years:"), then each line's swatch, full name
and value there; then the dotted levels, the chosen-year dot with its year, and what above and below zero mean.
Tapping still reads every line. One shared function, so every graph in the app changed at once. The rule is in the
detronics-app skill (decision-tools.md, r13) - its old line "each line's name and last value sit at its end, no
separate key" is what caused it.

**D-164 A typed 0 is 0 on the same money (owner asked why, 2026-11-24).** Compare's answer and the range graph's
answer under it differed by about 2% (R39.8m against R39.1m on the example homes). Compare read "Share of growth lost
to tax" with `Number(x) || 15`, so the 0 the example homes have (no tax, as in the post they come from) became 15%;
the range read it as 0. The same habit turned an empty "Of the difference, really invested" into 0% in Compare, and
Situations read the figures a third way. `sameMoney()` now reads all three itself, once - a 0 typed is 0, only an
empty box takes the default (9%, 15%, 100%) - and every caller passes the home's figures as they are. Tested.

**D-163 Compare in today's money (owner, 2026-11-24).** Over 50 years, amounts in future rands run to hundreds of
millions and say little; the owner agreed to show them in today's money. Compare has **Today's money** (the default)
and **Future rands**. Today's money divides each amount t months on by inflation - the first home's "Costs rise by",
CPI unless changed - so it reads as what it would buy now (`inToday()` in js/apps/homes/home.js). The stats, the
words, the table, the line graph and the range (measure's `realPct`) all follow it; which home leaves more, and when
one overtakes the other, do not change. A note under the answer says which it is, with CPI explained.

**D-162 Own or rent over 50 years, rent first then buy, and hours in the Our day bars (owner, 2026-11-24).**
"Extend own or rent to 50 years with rent then buy; and with the personal daily hours for both the day and the total
add the values into the color bars where they fit, same as the 8/8/8 chart; and also sort the total from largest to
smallest from left to right."
- **50 years** (`YEARS` in js/apps/homes/home.js): every home is followed for 50 years from today, not 30 - the bond
  ends around year 20, and that is when owning gets cheap while rent keeps rising, so stopping there hides the part
  that matters most for retirement. Compare after offers 40 and 50 years; Sell after and the break-even go to 50.
- **Rent first, then buy:** in Compare, with a rental and a home to buy ticked, "Also: rent first, then buy" adds a
  third line, after 3, 5, 10, 15 or 20 years. It rents the ticked rental, then buys the ticked home at its price and
  deposit grown with house prices. On the same money, what buying takes then (less the rental deposit back) comes out
  of what that household saved while renting; if that is more than it saved, the shortfall is said. Selling a home
  first is left out of this line. Built inside homePlan (`rentFirstYears`), so the range and every chart work with it.
  Cape Town base case (R3.36m, 10% down, prime, rent R12 561 +6%, investments 10%): after 20 years in today's money,
  buy now R4.2m, rent 10 years then buy R5.1m, rent for life R6.5m - the same as the video script's figures.
- **Our day:** Day and Totals carry each part's hours inside the bar where they fit (the 8/8/8 container query), and
  Totals is sorted biggest first, left to right, its line under the bar in the same order.

**D-161 Exercise, faith and transition time in Our day (owner, 2026-11-24).** "Add topics like exercise and faith, with a
toggle to turn on transition time for the person - someone with ADHD might need 5 min to transition between tasks, so
too many in a day might take an hour in transitions."
- Two starting categories: **Exercise** (personal life, part Health) and **Faith** (personal life, part Faith). A family
  that already changed its categories adds them with Add category.
- **Transition time**, per person, under Edit day: off, or 1-30 minutes (5 when switched on). At every switch to a
  different activity, the first minutes of the new block count as Transition - never more than half the block - so the
  day still adds up to 24 hours. Unplanned time is not a switch. The blocks stay as typed; what is drawn and added up
  (Day, Totals, 8/8/8, Since, the chores share) has the transitions in. The Day line says "7 switches, 35 min in
  transitions". `withTransitions()` in js/day.js, tested; kept on the person (`day.transitionMins`).

**D-160 Clear list (owner, 2026-11-24).** "With the shopping list, add a clear button for when we already finished
shopping." Clear bought only took the ticked items; **Clear list** (beside Copy list and Print) empties the whole list,
after asking once on the page ("Clear the whole list - all 12 items?"). What was not ticked counts as bought, so it is
found again under Ours; what was ticked already counted. `clearAll()` in shopping/logic.js, tested.

**D-159 Percent beside the label, hours in the bar (owner, 2026-11-24).** "Next to the label, instead of time put the
% of the day; and add the amount of time in the bar chart for sections big enough to take on text." The legend reads
"Sleep · 38%"; each part of the day bar carries its hours ("7.5h"), hidden by a container query where the part is
narrower than 34 px, so nothing is cut off on a phone.

**D-158 8/8/8, simply (owner, 2026-11-24).** "Delete the paragraph underneath the bar chart and rather make it simple."
Under each adult's two bars, a legend like the owner's sketch: a dot and "Sleep · 7h", "Work · 8.5h", "Personal · 3.5h",
"Other · 5h" (and "Not planned" when some is). The detail moved behind the legend: tap an entry for one line - how far
from 8 h, what Other is made of, the 3 Fs, 3 Hs and 3 Ss - and tap again to hide it (a hover title shows the same).
Segments are separated by a thin gap, as in the sketch. The note above the bars is shorter.

**D-157 Times and dates save when you leave the box (owner, 2026-11-24).** "I'm typing 18:30 and it picks up 01:00...
then I type 30 which it registers as 03 because I was too slow and it saved." Browsers fire "change" after each part
of a time or date box (the "18" of 18:30); Our day saved on it, which redrew the page and threw the person out of the
box. `saveOnLeave()` in js/ui/dom.js saves only when the box is left or Enter is pressed, and only if the value changed.
Used by Our day's from/to and People's birthday and conception date, which had the same trap.

**D-156 No block after Done (owner, 2026-11-24).** "Remove this green block that keeps asking finish or something
else, as it is just extra buttons to click and has no purpose, it just takes up valuable screen space." After Done on
Do something now, the list simply carries on; the notice at the top says "Done: ..." with Undo. Gone with it: the
Finish / Something else / "All done for now" screens and the "If you want to keep going" picks (momentum() in
js/matching.js and its two tests) - the list itself already suggests what fits.

**D-155 Times done today, top right (owner, 2026-11-24).** "The 'done today by Dad' is not correct, it is in the wrong
place... top right should just show a number in a circle of the total amount it has been done that day, perhaps in
roman characters, as it already states done by who under the heading." The badge among the buttons is gone; the card's
top right shows a circle with the times done today in Roman numerals (I, II, III - `roman()` in js/digits.js), read
aloud as "Done 2 times today". Undo (the latest) and Again stay.

**D-154 Done shows, every entry can come out, conversations close (owner, 2026-11-24).** "Scrub the toilet in the
bathroom is on the list 4x today because I did not realise it was picking up when I pressed the Done button, because it
stayed on the list... The worth a conversation section should also have an x to close them and perhaps even a clear all;
because we are still learning to use the app, now we have to have conversations on all items, which is more
overwhelming."
- **Cause:** Rooms shows every chore, so after Done the card stayed with its Done button; the only signs were a small
  status line and a notice at the top, out of view.
- **The card** now says "✓ Done today by Mom" with **Undo** beside it, and the button becomes **Again** (a real second
  time is still one press - a dishwasher can be done twice a day).
- **Recent activity:** a × on every entry removes it, after asking (every add has a remove).
- **Worth a conversation:** a × per chore and **Clear all** (with two or more). Closing sets the chore's `reviewedOn`;
  the cycles count again from that day, so it comes back only after two more whole cycles waiting. The chore itself
  still shows as ready - nothing is hidden. The Plan tab's review notices follow the same rule.

**D-153 Better than last time, by your own goal (owner, 2026-11-23).** "The entire purpose is not to judge but rather
give clarity and visibility and show areas that can improve, as every day / week just being a bit more conscious and
better than the last can make a big difference." Our day remembered nothing, so there was no "last".
- **Keep copy** (Advanced, under Edit day): the day as it is now, with today's date; one per date (a second the same
  day replaces it); whenever the family likes - no schedule. **Compare with** an older one; **Remove copy**.
- **Since** line under the day: only the categories that changed ("Free time −30 min"), and with a goal day, how many
  minutes closer to or further from the family's own goal. The app never says better or worse by its own measure.
- Kept on the person (`day.copies`, up to 60), so in the Drive folder, the family file and the merge, with a test.

**D-152 Screens and planning (owner, 2026-11-23).** "As this was developed over a 100 years ago, things like screen
time and planning / family meeting time should also be added." Two new starting categories in Our day: **Screen time**
and **Planning and meetings**, both "Not in 8/8/8" (change it under Categories). The 8/8/8 note says the rule began
in the 1800s, before screens, and has no time for running a family. A family that already changed its categories
adds them with Add category.

**D-151 The 3 Fs, 3 Hs and 3 Ss (owner, 2026-11-23).** "Do the 3F, 3H and 3S." In 8/8/8, each adult gets a line:
personal life by part - 3 Fs (Family, Friends, Faith), 3 Hs (Health, Hygiene, Hobby), 3 Ss (Soul, Service, Smile) - the
hours of each part and group, and the personal-life categories with no part yet. Under Categories (Advanced), a
personal-life category chooses its part, or No part. Starting parts: Hygiene → Hygiene, Kids: play → Family, Free time
→ Hobby; Eating has none until the family chooses. The rule gives no hours per part, so none are shown - only what
each part gets, so the zeros speak for themselves.

**D-150 8/8/8, and what it leaves out (owner, 2026-11-23).** "The ideal balanced approach... given by a lot of
gurus... I believe most people don't have the luxury of sticking to this... I want to see what is the others that's
missing and how much hours that takes up." And: "you're not 8 hours at work, you're 9 hours at work" (lunch), and "there's
a transition time period as well to switch from one to another."
- Our day gains **8/8/8** (Advanced), beside Day and Totals: per adult, the day grouped as the rule groups it (Sleep,
  Work, Personal life, Not in 8/8/8) over the rule's own 8 | 8 | 8 bar, with each part's difference ("Work 7 h 30
  (−30 min)") and what is not in the rule, largest first. Children: "8/8/8 is a rule for adults" - no claims about
  how much they should sleep.
- Each category says what it **counts as** (a select under Categories, Advanced). Starting: Sleep; Work and Lessons
  (study counts as work); Hygiene, Eating, Kids: play, Free time as personal life; Cooking, Travel, Chores, Kids: care
  and the two new categories as not in it. A family's own category starts as "Not in 8/8/8" until they say.
- Two new starting categories from the owner: **Work breaks** (at work, not working - lunch) and **Transition** (the
  time between one thing and the next).
- Neutral: "A rule of thumb you will often hear". No verdict on any day. Expert: how it is added up, and that the idea
  is widely credited to Robert Owen's campaign for shorter working days ("eight hours labour, eight hours
  recreation, eight hours rest") - credited, as the sources differ on when he first said it.
- Not yet: the 3 Fs / 3 Hs / 3 Ss split of personal life.

**D-149 Our day: each person's day, side by side (owner, 2026-11-23).** "A bar chart showing each person's daily
breakdown... from 00 till midnight... if we do from 10 o'clock in the morning till 1 o'clock the next morning, we have the
exact same amount of hours than somebody waking up at 5 and going to bed at 7." People › Our day:
- **Day:** one bar per person, 00:00 to 24:00, in blocks by category; a block whose end is before its start runs past
  midnight. **Totals:** each category added up. Tap a category to see only that, for everyone. "Awake" shows once the
  whole day is filled in - no verdict on early or late, only the hours.
- **Blocks** (from, to, what): Add block (the first is the night's sleep, 00:00-07:00), Remove block, Copy day (from
  anyone's now or goal). Overlaps are said; the later block counts.
- **Categories** are the family's: the starting eleven (Sleep, Hygiene, Eating, Cooking, Travel, Work, Chores, Kids:
  care, Kids: play, Lessons, Free time) until changed; rename, recolour, Remove category (its blocks keep, shown as
  "Removed category"), Add category.
- **Advanced:** Goal beside Now ("Work 6 h (now 7 h 30)"), and Chores: each person's percent of the family's chores a
  day (from Chores' weekly load), in minutes, with how much is already in their day as Chores blocks. The app does not
  place it - only the family knows they clean before work. **Expert:** how a day across midnight is split and added up.
- **Where it lives:** on the person (`day: { now, goal, choreShare }`, only once filled in) and the household
  (`dayKinds`, only once changed) - so it is in the Drive folder, the family file and the two-laptop merge from the
  first day, with a test for each (the creators lesson, D-147). js/day.js is pure; tests/day.test.js.
- Not yet: separate weekday and weekend days.

**D-148 The fever plan starts from a chart by age (owner, 2026-11-20).** "By default use this image to set up
the six different age groups... everything is editable and people can set up their own plan." This replaces "the app
never fills in the numbers" (D-106/D-107) for the fever plan only. Until a family saves their own, the plan, Track and
Decisions use six age groups from the owner's chart: under 3 months (straight to a doctor at 38 °C), 3-6 months
(phone at 38, go at 39), 6 months-2 years (phone at 38.9, or 38 for a day with no clear cause), 2-5 years and
5-18 years (phone above 40, or a fever for 3 days), adults (39.4, or 3 days). Every step, temperature, band and sign
can be changed, removed or added to; the plan text shows days and hours rather than 4320 min; a band with no
"straight away" line no longer prints an empty one. "If you are wondering whether to go, go" stays.

**D-147 Creators were never saved to Drive (owner, 2026-11-20).** "When I tried to add a creator the input bar
refreshing to nothing ... then when I edit it it tells me there are 2x different saved files ... both end with the
entire entry deleted." Two causes. (1) The Drive folder saved people, rooms, chores, measurements and history, but
not the family's creators and videos (D-091, D-112): the next sync read a folder "without" them and either took
that (the creator vanished) or, after an edit, asked which copy to keep - and neither copy in the folder had it.
They now have their own files (Data/household/creators.json and videos.json); a folder from before says nothing
about them rather than "none", so this device's are kept and written on the first sync. (2) The sync runs every
minute and whenever the window gets focus (coming back from copying a link), and its "Saving" and "Saved" redrew
the whole page, rebuilding a half-filled form empty. Those routine changes now redraw only the header and the Drive
notices; the creator and video forms also keep what is typed across any redraw, and focus the first box once.

**D-120 Who wins, said in full (owner, 2026-11-13).** (D-119 is the salary tool's.) The middle box under
a home's answer said "R41 104 117 more with renting instead" - "more than what, and is this the delta?" It
now shows, for the year you sell, each side's total and then who wins and by how much ("If you sell in
2046 · Buying: R40 448 040 · Renting instead: R81 552 157 · Renting instead wins by R41 104 117"), or
"About the same" within 2% or R20 000. The saved line and Story's money line say the same in words. A home
opens on Story (D-111); the example opens on Financing, where the comparison is, and Story says where it is.

**D-118 No made-up creators; Creators on every topic's top line (owner, 2026-11-13).**
- The "Example - replace" placeholders (a kind of creator and what to look for, one or two per topic)
  are gone: "do not make up data or information. Like, don't create fake creators." `EXAMPLES` is empty
  and a test keeps it so; they were only ever drawn, never saved, so they leave every family at once.
  Starting creators will be real ones the owner follows, supplied by the owner, added as the family's own.
- A topic with several apps (Finance) had its Creators and videos at the foot of its page. Its top line
  now has **Creators**, as every app's does, opening the topic's own page (#/creators/<topic>).

**D-117 What each side is worth; Bond over; Compare always there (owner, 2026-11-12).** The owner wanted
each side's whole worth over time, not only the gap: "your total worth that you have at that time in rent
and investments versus in buying", the year one passes the other, and what each has paid out - and to
slide the bond from 20 years to 14, "that's how I bought my house".
- **What each side is worth** on every home's page (worthPanel): buying - the home if sold, less what is
  owed, selling costs and tax, plus what it invested; renting - its investments, day-one cash included;
  each year one passes the other marked and said ("Renting instead is worth more at first; buying from May
  2030"); each side's paid out so far dashed. The same sameMoney series as the main graph, so they agree.
- **Bond over**: a slider from 5 to 30 years beside Sell after, with what the bond then costs a month and
  when it is paid off.
- **Compare** is always on the Homes list; with fewer than two saved it is greyed and says that a home you
  might buy already compares itself with renting a similar home.

**D-116 Sell after, what it would take, and the example from moneywithcarla (owner, 2026-11-12).**
The owner put moneywithcarla's post (a R11,5m Oranjezicht 2-bed against R45K rent) through Homes and asked
for the day-one cash invested, a break-even graph with tolerance bands, any sell year (12,5 too), the post
as a starting example with its figures compared - not adjusted - and what it leaves out.
- **Already there, said so:** the renter has the buyer's whole day-one cash (deposit, duty and fees, not
  only the deposit) invested from day one (sameMoney, D-078); the main graph is the break-even graph -
  which leaves more by year, the tested range shaded, a crossing marked. Both appear once "Rent for a
  similar home" is given.
- **Sell after**: a slider under the main graph, 1 to 30 years in half years; the whole page reads at it
  (it is the stay). It says which leaves more if you sell then.
- **What would it take for buying to win?** (homes/breakeven.js): for each year you might sell, the
  house-price growth - or investment return - at which the two come out level, everything else as you
  have it, each point the whole model worked out again over a grid (−5% to 25%, 0% to 30%, half points).
  Drawn against your own figure; the years where one wins at any value tried are said. Not a probability:
  what would have to happen. Graphs can now read in % (`percent` on lineChart).
- **Rent passing the buyer's month** is marked on "Can you afford it each month?", with the year said.
- **The example home** "Oranjezicht 2-bed (example)", added once (fixed id), with the post's figures and a
  table of the post's results beside Family Hub's, live, with the differences: up front +R49K (duty and
  fees item by item); bond, both years one and the home after 20 years agree; buying after 20 years −R4,05m
  (capital gains tax taken off); renting −R6,35m (13% a year compounded to the year, and the buyer - not
  the renter - investing once rent costs more); rent passes the buyer at 17,1 years, not 18 (running costs
  at 5%). **What the example leaves out**, each with Try or Show: tax on investment growth, not every rand
  invested (a new figure, "Of the difference, really invested"), selling costs, renting nicer than you
  would buy, the worst house in the best area renovated, and not knowing what returns will do.
- **moneywithcarla** is on Finance's Creators and videos with the post (Homes may now add creators).

**D-115 How to use, against the skill's checklist (owner, 2026-11-11).** The owner asked for the
how-to section to meet everything the detronics-app skill requires. It already had the search in your
own words, how-tos, questions, idea tiles, feature tiles and a numbered welcome that opens again from
"New here?". Added or brought up to date:
- **How-tos by group:** without a search, a picker of every how-to under its group (Getting started,
  Phones and Drive, Chores and tasks, Family life and us, Meals and shopping, Money and big decisions,
  Parenting, Health and exercise, Faith, Holidays and places, Creators and videos) with its steps
  below; with a search, every match opened. A test keeps every how-to in exactly one group.
- **New how-tos:** timed workouts, your own exercises and workouts, routines, the planner, the fever
  plan, dates and goals - and everyday words for them (amrap, rotation, tiktok, chore chart, date
  night, temperature).
- **Questions brought up to date:** medical records were decided against (the old answer said "not
  yet"); why there is no Not now; a missed week of exercise; how a timed workout counts; why
  Parenting never says what is best.
- **The ideas behind it** now say what the app stands for: life happens, the time you have, you
  decide, your data is yours, a starting point. **The time you have**: Plan, Check and Do, each with
  what it offers - the process in words.
- **The welcome** opens with the purpose (busy families; not done today, then tomorrow) and its
  last step names Exercise and Meals as well as Chores.
- **No achievements** (owner, 2026-11-11): the skill asks for them, but the family's rule against badges
  and scores (D-097, D-110) wins. Recorded in REJECTED.md.

**D-114 Timed workouts: one Start, a screen to glance at, then what you did (owner, 2026-11-11).**
The owner asked for three workouts every family starts with, two of them from TikTok creators the owner
will link: "while I exercise, I don't want to interact with a phone or device. And if it is required,
it's to a moderate sense."
- **How a workout goes** (`style`): **In order** (as before), or one of three timed kinds:
  - **Rounds in a time** - one round is every exercise with its reps; as many rounds as you can.
  - **To failure, round and round** - each exercise as many as you can, then the next; at the end start
    again, until the time is up.
  - **One a day, in turn** - one exercise a session: as many as you can, rest, again. The next session
    is the next exercise - counted from the last one logged, never from the calendar, so a missed week
    just carries on (life happens).
  A timed workout's minutes are its timer (20 if empty).
- **The three, added once** with fixed ids (D-113), each changeable and removable:
  - **The Sydney workout**: 5 pull-ups, 10 push-ups, 15 squats - rounds in 20 minutes.
  - **20 minutes a day**: pull-ups, push-ups, curls, dips, shrugs, lateral raises - to failure, round and
    round, for 20 minutes.
  - **One exercise a day**: pull-ups, dips, push-ups, rows, pike push-ups, squats, lunges, Romanian
    deadlifts - one a day, in turn. (The owner said "spike push-ups"; taken to be pike push-ups.)
  The eleven exercises they need are added only where the family has none of that name (theirs is
  used instead). The two creators' workouts say where to add the creator and the video.
- **Start** (one press) starts the shared timer - its panel at the top of every page keeps Pause,
  Cancel and Done - and opens the **timer screen**: the time left very large, what to do in big
  letters (the round; the order; today's one exercise and the next), the screen kept on (Wake Lock,
  taken again on coming back), a buzz and a tone a minute before the end, three at the end. The only
  thing to press on the way is optional: **Round done** counts rounds for you.
- **Then what you did**: rounds; how many of each, every round added together; or how many of today's
  exercise (changeable, if you did another). Logged like any workout (muscles, the week, the tallies),
  with the result kept (`result` on the activity). Finish stops early; Done on a timed workout asks the
  same, without a timer.
- **The workout's page** says how it goes and what was logged before: "Last time (4 Nov): 6 rounds.
  Your best: 7 rounds."; "Pull-ups 14, Push-ups 30 - 44 in all"; "Pull-ups: last 15 (5 Nov), best 16".
- **A bug found on the way:** the Workouts tab stopped as soon as a family had a workout - it called
  `timesText` without importing it (since v0.20.0). Fixed, and `tests/imports.test.js` now fails on
  any screen calling a sibling module's function it never imported (shown to fail with the bug put back).

**D-113 Exercise: no doubled examples, Remove beside Edit, filters under headings (owner, 2026-11-04).**
The owner saw each starting example twice and could not find how to remove an exercise or a filter.
- **Doubled examples:** two windows (or a re-render clearing the cache) adding the three examples
  with the children at the same moment wrote six. Each example now has its own id, so adding them
  twice writes the same three. Copies already made - unchanged, and in no workout - are taken out
  once, and the page says how many.
- **Remove** sits beside Edit on an exercise and on a workout, not only at the foot of the form.
- **Filters under headings:** Where (body weight, at home, gym, what we have), Type (the family's
  own tags) and Muscles. **Change** beside Type opens the list: Add type, and Remove - which takes the
  type off the exercises that have it too (asked first), so its filter really goes. The muscles are
  the body figure's and stay fixed.
- **A list inside a list can no longer stop a screen.** `append` in `js/ui/dom.js` flattens nested
  children and turns numbers into text - the cause of the Cookbook stopping on a filling (0.9.35)
  was a `[' ', link]` inside the children. Fixed once in the shared helper, for every app.

**D-113 Creators is on every app's top line (owner, 2026-11-05).** D-112's place sat only on the
topic page, and Home opens a topic with one app (Faith, Chores, Exercise, Finance with one app
turned on) straight into that app, whose top line then does not name the topic - so the place could
not be found. Every app in a topic (not More) now ends its top line with "Creators", opening
`#/creators/<topic>`: the topic's Creators and videos on a page of its own, its way back to where
Home opens the topic. Home still opens a one-app topic straight into its app. The topic page keeps
the place too. Hide there leaves the link, so Show is always one tap away.

**D-112 Creators and videos on every topic (owner, 2026-11-04).** Link the source instead of
copying a video's information into the app. Every topic page (all sections but More) has a
Creators and videos place under its mini-apps, in the core (`js/ui/topic-links-panel.js`, pure logic
in `js/topic-links.js`), so no app builds its own. It holds the family's general creators for that
topic (a creator gains `topics`, so one person can be on several) and the topic's own videos (a new
household list `videos`: link, title, note, topic, who made it; merged like creators). It also
gathers every creator and video linked on an item inside the topic's apps - Cookbook recipes,
Exercise activities, plans, exercises and workouts, Faith entries, Finance goals, Parenting topics
and activities, Decisions, Dates - from their index summaries (Meals, Faith, Finance and Decisions
now keep the links there, rebuilt once when the app is next opened), each with where it is linked
from and a link to open it. Examples, never real people or links: one or two per topic naming the
kind of creator and what to look for, badged "Example - replace"; "Make mine" fills in your own,
Remove takes it away, and neither brings it back (`examplesOff`). Remove takes your own creator off
the topic; one then on no topic and linked on nothing here leaves the family's list (asked first).
Linked ones are unlinked on the item. Hide folds the place away per topic (`hiddenTopics`, Medical
included), Show brings it back. The Creators list leaves the People page, which is only the
family's people. On a phone (the family file) only the general ones show - the apps' records are
not there. Buttons: Add creator, Add video, Edit, Make mine, Remove, Hide, Show.

**D-111 Homes and Cars: the whole decision, not only the money (owner, 2026-11-04).** Big
purchases are what bankrupt families: a first home with mould that costs hundreds of thousands to
fix, and puts the family's health at risk; a second-hand bus with a kinked chassis. Make people
aware of what to ask and look for, so a problem is negotiated into the price or a reason to walk
away. Finance stays the home of both, because they move a family's money most.
- **Finance › Homes / Cars** opens on the list (Our homes, Our cars - Cars gains one), with
  **Matters** and **Compare**. Each home or car has six sections: **Online** (before you
  enquire: the ad, its photos, the map), **Questions** (for the agent, seller or dealer),
  **Viewing**, **Feeling**, **Financing** (the calculators as they were) and **Story**.
- **One saved home or car** holds it all: the notes live in its values (`look`), so the finance
  Save keeps them and they save as you go once it has a name. Removing it removes them.
- **Each check:** OK / Worry / Walk away (Feeling: Yes / Unsure / No), a note ("What they said"
  for questions), where it was answered from (Photos, Asked, Seen), and a cost to fix on a worry.
  Checks photos often show are flagged, so some are answered before any viewing.
- **The checks** are the owner's lists, in their order and words, plus obvious ones marked
  *suggested* (service history, tyres, fluids, rust, electrics, a test drive, money owed on a car;
  compliance certificates, approved plans, the geyser for a home). The family's list (one
  `checklist` record per app) changes the words, removes (Bring back), and adds their own - for
  every home or only this one.
- **What matters to us:** Must have / Nice to have on any check. Compare and the Story put them
  first: "must-haves met 4 of 5", and which. Never one score and never a winner (D-095).
- **The owner's rule of thumb** (potential in a good area over perfect in a bad one) is shown as
  their own view, to weigh; a family can change it into theirs or remove it.
- **Repairs flow into Financing as arithmetic only:** "Repairs you noted R25 000; asking less
  those repairs ...", with Add into "Kept for renovations" (homes) or a new **Repairs after
  buying** (cars, paid up front in the car's cost). What to offer stays theirs.
- **The sheet:** Print (or Save as PDF) the questions or the viewing checklist with boxes and
  lines; **Export** them as CSV to fill in anywhere, and **Import** to read it back - matched by
  Id, empty cells never wipe an answer, and where both differ the family chooses. The Story's
  Print is the full report. No libraries: a PDF cannot be read back, a CSV can.
- **The Story** ends with what is not answered yet - that is where a nasty surprise after buying
  comes from.

**D-110 Workouts are not due on a day: I have 25 minutes, a round, tallies (owner, 2026-11-03).**
The owner, a parent of twins: an hour planned today can go to a child who needs you. As
everywhere else in the app, a missed day must not pile up, and getting started must be as easy as
possible - the detailed planning can come once people are in.
- **Workouts are ready to use, not given days.** "How long, in minutes" is on the form, so a 15,
  25 or 45-minute one is easy to make. The days of the week are gone from the form and the screens
  (D-108's week grid and Today panel are replaced).
- **I have…** on This week: 15 / 25 / 45 / 60 min or your own number shows every workout that
  fits - the round's undone ones first, then the least done this year - each with Done.
- **This round:** tick a few workouts; each is done whenever, in any order; "2 of 5 done". When all
  are done, **New round** starts them again from today (a setting, roundFrom); change which in
  Workouts. Nothing is missed and nothing is due.
- **Tallies never reset:** each workout says how many times it was done this year; This week says
  "This week: 3 workouts. This month: 9." - and an empty week says "A new week - any time you have
  15 minutes." No streaks, no "missed", no "behind".
- Done can be pressed again the same day - a workout done twice counts twice.
- The Parenting Planner shows workouts on the days they were done.
- **Later:** a Month view, and optionally setting workouts on days, alongside the round.

**D-109 What each exercise works, tags, where, and exercises with the children (owner, 2026-11-03).**
- **Muscles:** a fixed list of twelve (the body figure draws them), each Mainly or Also.
- **The little human:** a front and back figure, shaded - on an exercise (Mainly dark, Also light),
  on a workout (darker where more sets land, and what it leaves out named), and on This week per
  person from the workouts marked Done ("Shoulders: 3 times, 12 sets"; "Not this week: …"). A
  record of what happened, not a target. Done first asks which exercises you did, all ticked to
  start, so a skipped one does not count. Walks and swims logged on their own carry no muscles.
- **Tags:** your own, any word - Sciatica, Before work - with Add tag; "Our tags" offers Muscle
  building, Endurance, Mobility, Low impact, With the children, Pregnancy to start, each removable.
  The app never says an exercise is safe or suggested for anyone: Pregnancy is the family's label,
  with "Who said so" beside it, and filtering on it says to check with your doctor or midwife.
- **Where:** Body weight, At home, Gym. "Our equipment at home" is a list (Add item / Remove), and
  "What we have" shows exercises needing nothing else. Gym starts empty, for anyone who goes to load
  their own.
- **Filters:** where, tags, muscles, what we have - "N of M shown"; **Make workout** starts a
  workout with the exercises shown (Sciatica → a Sciatica workout, then set its days).
- **With the children:** choose which children; their latest weights from People add up
  ("about 32 kg, weighed 2 Oct") and follow them as they grow. Exercise gets a new permission,
  people:weights - each person's latest weight and its date, nothing else. Weight moved = their
  weight × reps × sets; a hold (a dead hang with a child on your feet) has no reps, so its weight
  and time are said instead. The owner's three are added once as editable examples: squats holding
  your child, push-ups with your child on your back, a dead hang with your child on your feet.
- **Creators and videos** sit in plain view on every exercise - YouTube, TikTok, any link.

**D-108 Exercise works like meals: your own exercises, workouts, a weekly plan (owner, 2026-11-03).**
The owner wanted to plan and create exercises the way meals and the children's activities are
planned, and build an exercise plan from them.
- **Exercises:** a library of the family's own - name, what it works (Strength, Stretch, Cardio,
  Balance, Play, or your own word), how to do it (Add step / Remove step), sets with reps or seconds
  or a distance, what you need (Add item / Remove item), who it is for, creators and videos.
- **Workouts:** exercises in order (Add exercise, Up, Remove), each with its own sets, reps and
  seconds for that workout; rest between; the days of the week it is on; who does it. Its length
  is the timed parts plus the rests - parts counted in reps have no time, so they are counted and
  said, not guessed; your own minutes win when given. Pause takes it off the plan.
- **The plan:** the week, Monday to Sunday, in Workouts; today's workouts on This week with
  **Done**, which logs an activity (linked to the workout) so it counts in the week, the goals and
  the flexible plans like any other. The Parenting Planner shows workouts on their days.
- Removing an exercise takes it out of the workouts it is in, after saying which.
- The app suggests no exercise and says nothing about what is good for anyone (D-107).

**D-107 Awareness, not direction; every add has a remove (owner, 2026-11-03).** The owner: the app
is a tool to help parents find their own balance - it asks, it does not push. Where people do not
agree (sunscreen, sun exposure, plastics, powders, feeding), recommending either way risks a family
choosing something because the app said so. And no study or health body is stated as fact.
- **Gone:** the "Why - and how sure we are" claims with their evidence levels and sources; every for
  and against the app wrote on an option; the step-by-step flowcharts with the app's own thresholds;
  app-written "signs to act on"; the vitamin D question.
- **Questions only ask:** "Have you considered…?" with a neutral list of approaches - including ones
  mainstream bodies do not promote (short spells in the sun, then shade). Where there is debate, the
  app says only that there is ongoing discussion, and to look into it.
- **The parents write the reasons:** each answers what draws them, what worries them, why, and what
  would change their mind; the other's shows once you have given yours; then Decide.
- **Everything the app suggests can be changed:** questions and approaches (Change questions), the
  fever plan's signs (Add sign / Remove sign, suggestions to tap in), plan steps (Add step / Remove
  step), age bands, Prepare now lines, first-aid steps ("what first-aid courses commonly teach - change
  them to what you were taught"), checklist items, chart lines - and entries logged by mistake in
  Track, Screen time, Ideas and Dates. Buttons say what they add or remove. The rule is in the
  detronics-app skill.
- Kept, as the owner's own: "If you are wondering whether to go, go", and the fever plan they write.
- **Ideas** gains filters: your children's ages (on by default - no tummy time for a 2-year-old), set
  up in at most, lasts at least, inside or outside.

**D-106 Topics are questions you decide, calmly, together (owner, 2026-11-02).** The purpose behind
every Parenting topic: decide with a clear head, before the time, so partners do not argue in the
moment - and on a tired night you can open it and follow what you agreed. So a topic is a set of
questions (bottles: breast, bottle or both; glass, plastic or silicone; how to sterilise; until when).
For each: what to think about, the options with their for and against, each parent's answer - why,
and what would change their mind - the other shown once you have given yours, and Decide, which makes
it its own decision (source parenting:<topic>:<question>; Decisions gains "What would change our
mind"). A topic is agreed when every question is; a whole-topic decision from before still counts.
The app has no right answer.
- **Our fever plan**, written by the parents: per age band, from what temperature for how long, what
  we do and how often we check, and when we go straight to a doctor - at what temperature for how
  long, or any of the warning signs health services use, chosen by them. The app never fills in the
  numbers. Print it; Decide it; a Fever tracker shows the plan for that child's age.
- **Charts you fill in and print** (or save as PDF): Our medicine chart (what for, from what age, how
  much, how often - from the labels and your pharmacist) and what they wear at what room temperature.
- Questions written for 16 topics, including (from the owner) new or second-hand (safety and hygiene
  things new; clothes, toys, bikes second-hand), nappies and when to potty train, medicines, creams and
  wipes, powders (make aware, do not frighten), and clothes, layers and a room thermometer you both
  trust. docs/parenting-questions.md lists them all for review.

**D-105 Routines: the children tick off their own list (owner, 2026-11-02).** Leaving the house,
bedtime, the morning - and your own. Start one and the screen splits, a column per child, big cards
with a simple line picture for children who cannot read yet; each ticks their own; "Ready!" when done.
Tasks go by age or to chosen children. No races or scores between children; each start is fresh.

**D-104 Planner, in Parenting (owner, 2026-11-02).** The family's week: sport, after-school
activities, concerts - for each child and each parent, weekly ones until the end of term - in each
person's colour, with trips from Holidays, planned activities and planned dates alongside (read, not
copied). Two things at the same time for different people are pointed out ("which of you takes whom?").

**D-103 Small things (owner, 2026-11-02).** Emergency numbers are the family's own: start from a
country (South Africa, UK, US, Canada, EU, Australia, New Zealand), change, remove, add your doctor;
every health topic uses them. The Buy Me a Coffee cup sits left of the theme button, in the footer and
on the new Licence & terms page (the MIT licence, also in LICENSE). The Family Hub brand goes home from
anywhere; on the home page it opens detronics.co.za. "Coming later" is gone: medical records will not
come; Medical gains Notes per person (allergies, medicines, conditions, blood group, their doctor -
food allergies from People shown, not retyped), visible to the whole family.

**D-102 Us: Decisions, Dates and Goals; the childcare rule shapes the app (owner, 2026-11-02).** A
homepage section **Us** for the two of you. Nothing is hidden from each other and nothing is
duplicated: Tickets stays on the homepage for the whole family; **Decisions** moves into Us (the
decisions you make as the parents - same app, same links from Tickets and Parenting).
- **Who looks after the children** - a written Parenting topic laying out the options (only us,
  family only, people we trust, daycare or a nanny) without judging any. Its decision records the
  answer as **Who may look after the children**, for the ages it applies to. The app follows it: with
  "Only us, always" in force, nothing ever asks about a babysitter and no date needing one is offered
  (the owner's rule: one of the two of them is with the children at all times - their responsibility).
- **Dates** - ideas with time to get ready, time together, cost, at home or out, energy (a tired
  evening), and **The children**: asleep at home, with us, or (only when your rule allows) someone else
  has them. A slider for the time you have; Spin, Surprise, This or that and Eeny meeny shared with Play
  now (one chooser, D-099); Plan for a day; Shop; Done, where each of you scores it. 18 starting ideas,
  15 of them needing nobody else.
- **Goals** - dreams and goals you share: why it matters, the next small step, by when, and Someday /
  Planning / Doing / Done. Money stays in Finance and trips in Holidays: a goal links to its Finance
  goal (showing "R12 000 of R40 000") or trip, and copies nothing.

**D-101 Creators and videos on activities, topics and decisions (owner, 2026-11-02).** The D-091
creators list and video links, reused: an activity's (Ideas › Edit, shown on its card in Play now,
to watch before setting it up), and on every Parenting topic and every decision a Videos panel. Each
video there takes each parent's own view - Agree, Not sure or Disagree, and why - the other's shown
once you have given yours, as with leanings, so a video can be watched and weighed together. Plain
links only; nothing is embedded or fetched.

**D-100 Track: scenario trackers for a concern (owner, 2026-11-02).** A Track door in Parenting. When
something worries you, pick a scenario and a child and Start; log a time (now unless changed) and the
values in a tap or two; Stop when it is over. Several can run at once.
- **Scenarios** (a starting point - removed, changed, or your own written one field per line, e.g.
  "Pain: choice None, Some, A lot"): Fever (temperature, how they seem, medicine and dose, drinking;
  a reading every hour), Tummy bug (wees, poos, vomiting, drinks, eating), Sleep, Eating, Rash (where,
  spreading, fades under a pressed glass, itch, where the photo is), Potty, Behaviour.
- **Fields**: a number with a unit, yes or no, one of a few, or a note.
- **For the doctor**: every entry, a small graph of each number, each day's totals ("Drinking: 1",
  "Temperature: highest 38.9 °C") and a summary to Copy - facts only: highest and last with times,
  how many times yes, counts of each choice, notes with their times.
- **Reminders** ("a reading every 30 minutes") show in the app and on the Parenting tile while it is
  open - "next reading due now". Phone notifications would need the app installed; not in this step.
- **Times are local clock times**, as they were when logged; the summary counts calendar days.
- Fever, Tummy bug and Rash keep "If you are wondering whether to go, go", and link to the topic.

**D-099 Play now: sliders, and fun ways to choose (owner, 2026-11-02).** The fixed 15 / 30 / 60
minutes become three sliders, each showing its value as it moves and re-counting on release: **Set up
in at most** (0-30 min), **Keeps them busy at least** (5-90 min) and **Worth the setup** (busy at least
N times as long as the setup; off by default). "N fit" shows how many match. When more than one does,
**How to choose**: **List** (best first), **Spin** (a wheel of up to 8, unticked ones left off; a
better-loved activity gets a slightly wider slice), **Surprise** (one at random, then Another), **This
or that** (two big cards, the children tap one, the winner stays until one is left) and **Eeny meeny**
(the cards light up in turn and slow down until one stays). The wheel and Eeny meeny go straight to
the answer for anyone whose device asks for reduced motion. **And us?** (owner): each activity says how
much of us it needs - We play too, Nearby keeping an eye, or They manage on their own - and Play now
can ask for "We play too" or "We need to get things done". Under-3s always need someone nearby.

**D-098 Only shows scoring above what we agreed (owner, 2026-11-02).** A screen-time decision can set
"Only shows scoring at least" (out of 5) beside the minutes a day, for its ages. The family score (the
average of the parents who rated it) is what counts; the strictest rule in force for a child applies.
Shows marks each show per child: Within what we agreed, Below what we agreed, or Not checked yet (not
rated - rate it first). "If you watch today" only suggests what clears the bar for the youngest
watching. Logging a show below it says so before saving and still logs it; the week notes "1 time a
show below the 3.5 you agreed" - to notice, not to judge.

**D-097 Screen time: notice, not judge (owner, 2026-11-02).** A fourth door in Parenting.
- **Log** in a few taps: who watched, what (from the show list, or named), about how long, afterwards
  calm / fine / wound up, the day and time; who logged it is kept.
- **Each child's week**: minutes a day as bars, the daily minutes agreed for their age, and plain
  observations ("1 day over the 60 minutes you agreed", "Most of it after 5pm", "Wound up afterwards
  2 times"). No streaks, badges or scores of the child.
- **Rules are decisions** (topic "screens", Decide opens Decisions) with the ages and, new on those
  decisions, "Screen time a day, at most (minutes)". Only agreed ones count.
- **Shows ranked on our values**: six starting criteria (calm pace, language and learning, kindness,
  easy to switch off, no buying push, we can stand it) - renamed, added to, weighted Ignore / Some /
  More / Most. Each parent scores 1-5 per criterion; the other's shows once you have given yours. A
  show's score is the weighted average per person, then the average of the people who rated it, with
  each person's beside it and how often it left them wound up. 10 starting shows (Bluey, Paw Patrol,
  Ms Rachel...) with the ages they are roughly made for - and no scores: those are the family's.
- **If you watch today**: the best-ranked show made for the youngest child watching.

**D-096 Parenting is planned ahead; Agreements, Ideas, Play now (owner, 2026-11-02).** Parents are
not meant to open Parenting in a crisis but to work out beforehand how they will handle things. It
opens on three doors, keeping time-to-think apart from no-time-to-think:
- **Agreements** - the D-095 dashboard and sections. Its first line says why: decide before it
  happens. "Emergencies" is now **Be prepared**; fever, choking and safe sleep open with **Prepare
  now** (have ready, who does what, what to practise), and their steps are folded under **Practise
  the steps** - to go through together beforehand. "If you are wondering whether to go, go" stays.
- **Ideas** (time to think) - activities and games: ages, inside or out, the weather they suit,
  setup time, how long they keep children busy, what is needed (have it, or to buy with a cost),
  how to do it, safety, and for a game its rules - changed any time, earlier rules kept. Plan a day
  for one; **Shop** sends what needs buying to Shopping. 18 starting ideas (peekaboo, cushion fort, sprinkler
  game, treasure hunt...) to change, remove and add to.
- **Play now** (no time to think) - big taps: who, inside or out, the weather, how long, buy
  anything or only what we have. What is planned for today comes first; then the best-loved that
  fit, each with everything needed to do it. **Done** asks two quick scores (each child, and us,
  1-5) and what to change next time; scores rank Play now.
- **Setup against busy time** (owner): every card shows the setup time, how long it keeps them busy and the cost as
  three figures, and "Busy 6x as long as it takes to set up". 5 minutes for 30 busy (6x) ranks above 30 for 45
  (1.5x). How it went still counts most; Ideas sorts by Best, Least effort, Quickest or Most loved.
- Weather is chosen, not fetched - Family Hub makes no network requests for it.
- **Birthdays**: Parenting and Decisions now ask for people:ages; without it every child read as
  "no birthday yet" (0.10.1).

**D-095 Parenting: understand it, then decide it together (owner, 2026-11-02).** Not "the correct
way to parent": each topic lays out the question, the options (for, against, when it fits, when not,
timing), why - with each claim marked Established, Supported, Being studied or Unknown and its source
and date checked - what changes the answer, and what to align on with your partner and discuss with
family. Seven sections: Decide together, Ages and stages, Get ready, What's normal?, Emergencies,
House rules, Out and about.
- **Decisions live in Decisions.** "Decide" opens a new decision there with source parenting:<topic>,
  the topic's options and ages filled in; Parenting reads them back. Parenting is the dashboard: how
  many topics agreed and discussed, per section; decisions in force now, coming up (a child reaches
  the age within 3 months) and not needed now; topics worth agreeing now. Decisions has an "All /
  Parenting / From a ticket" filter and a topic filter.
- **A decision applies for ages** (from - to, in months): in force while a child in the family is
  that age, from the birthdays (or due date) in People. One topic can hold several, e.g. sugar under
  1 and sugar at 4-5.
- **Each partner's leaning** is given first and hidden from the other until they give theirs.
- **The family's own**: topics, decisions without a topic, and sections. Starting topics can be
  edited, moved or removed; an edited one is never overwritten - an improved version offers "Keep mine"
  or "Take new".
- **Never discourage seeing a doctor.** Health flowcharts end at Call for help now, See a doctor today,
  or See your doctor or clinic - sooner if worried. No "stay home". Every health topic opens and ends
  with "If you are wondering whether to go, go." A test checks every flowchart against this.
- **0.10.0** writes honey, water, breast milk/formula, co-sleeping, fever, choking, sun and vitamin
  D, baby monitors and the before-the-birth checklist; the other 35 topics show as "Not written yet".
  Emergency numbers checked 2026-11-02: 10177, 112, ER24 084 124, Netcare 911 082 911, Poisons 0861 555 777.

**D-090 Tick the lines; a take-out's cost; today's money (owner, 2026-10-31).**
- **Paid each month under half the minimum is counted as paid on top** - R1 000 against a R10 383
  minimum can only have been the extra. Between half and the minimum it is still raised to the
  minimum and said. Change still turns the line into "Paid more each month".
- **Work it out with**: a tick per line at the top of "What each one did". The bond table marks the
  ticked way, the owed graph shows it against as it happened, and year by year is worked out with
  only the ticked lines, each figure with its difference from what really happened under it.
  Year by year adds Taken out that year.
- **What the take-out has cost**, building up from its month: more owed, more interest so far, and
  less in all on the same money (the amount if spent, the interest, and the higher instalments
  invested instead) - by today, when the bond is paid off and when you leave.
- **Today's money**: what a later price buys at today's prices, rising as costs do ("Costs rise
  by"). A dashed line on the equity graph, a column in year by year, and beside the worth by the
  leaving year.

**D-089 What the bond history really did; graphs to a chosen end; a growth band (owner, 2026-10-31).**
The owner's own home: R1 000 a month on top of the minimum for six years, then R100 000 taken out
for a car - and the page showed nothing for the R1 000, the graphs ran 30 years from today, the
year-by-year table started next year, and the home's value had no range.
- **Why the R1 000 showed nothing** (measured): it was entered as "Paid each month", which is the
  whole instalment - below the R10 383 minimum, so the minimum was used and it did nothing. Now said
  once per line, not once a month: "is less than the minimum... did you mean Paid more each month",
  with **Change**. And a bug: a line starting the month we bought was marked "before today" even
  with "When we bought it" chosen - from when we bought, the start month is measured.
- **What happened (from your statements)** and **What if… (from today on)**: a what-if on the home
  we own dated in the past says it belongs under What happened, so nothing is counted twice.
- **What each one did** starts with the bond itself: a table (paid off, interest over the whole bond,
  owed today) as it happened, without each line and with none of them, and a **What is owed** graph
  of the same. The owner's: as it happened May 2033, R811 721; never took it out Feb 2032,
  R693 095; none of them Dec 2033, R844 388. The wealth graph follows under "What it leaves you",
  saying it is not what is owed. Spent take-outs say what they bought counts as nothing.
- **Graphs run to** the bond paid off, 5 years after it (default), 10 years after it, or when you
  leave - saved with the home. The comparison graph still reaches the year its answer is read at.
- **Year by year** has every year from the start, today as its own line, and interest and paid on
  the bond each year - to check against the bank's statements.
- **Levies rise by** their own figure (empty: as costs do); the words name only the costs filled in
  ("rates and levies"); in a complex, insurance is in the levy and a big repair may be less.
- **How much of the home is yours?** has a shaded band for prices growing slower or faster (your
  own two figures, default 2 points either side), each worked out again, and what it is worth by
  your leaving year at each. Today's owed there is now the same as the bond section's.
- **Growth from your own history** takes improvements off: R1.5m and R100 000 of improvements to
  R3.2m is 10.7% a year for the home itself (11.7% counting the improvements as growth).

**D-088 Zoom in on a graph's timeline (owner, 2026-10-30).**
The owner: a home's graphs ran from 2019 to past 2040, and they wanted to look closely at before
today and after today - "a little zoom in, which takes all 5 years of the timeline, and then go
sideways in time".
- Every Finance line graph longer than six years (shared drawing, `lineChart`) has **5 years** and
  **All** beside it. 5 years opens on the two years before today and three after (from the start
  when there is no today); **‹** and **›** move a year back or on, stopping at either end.
- The scale up the side fits what is shown, so small differences become visible; Today, Bond paid
  off and the other marks show when they fall inside.
- Kept per graph while the app is open, so retyping a figure does not zoom back out.
- CSV always writes the whole timeline; printing shows what is on screen, with its years written.
- The main graph now marks Today too.

**D-087 What each situation did; no "After the bond" tick (owner, 2026-10-30).**
The owner: "paying off the extra amount on the bond, I want to see the impact of that situation. And
then when I pull out that money... where could it have gone versus what is happening now?" - and
the "After the bond is paid off" tick showed nothing when opened.
- **After the bond**: the section had no figures, only a tick, and since D-086 the tick changed
  nothing - on the same money, whoever spends less invests the difference, so the instalment no
  longer paid is already invested (measured: R19 052 141 at 30 years either way). The section and
  `put` are gone; "What it means" now says from when the bond is done what it took a month stays
  with you, and the graphs count it. An old saved tick is ignored.
- **What each one did** (homes/situations.js), under the main graph's Explore and bars: every line
  of the bond's real history (owned) and every ticked what-if is taken out on its own and the
  whole home worked out again - all of them on one same-money run, so paying more is set against
  investing that money instead, taking money out against leaving it in the bond.
  - The graph: one line each, what the home leaves you with it minus without it, month by month,
    plus "All together" when there are two or more; chips show or hide each line.
  - In words, each: paid off sooner or later, interest saved or added, and what it leaves you by
    your leaving year. Paying more that stopped: "had you kept paying it until the bond was done".
    A take-out larger than what had been paid ahead: a bank usually treats that as a re-advance.
  - All together is not the sum: a take-out has the bank work the instalment out again over the
    years left, so what was paid ahead no longer brings the end closer - it says so.
  - Before the page starts (Ours already, from today) a line is not measured - taking it out would
    change where it starts and not what it cost; it points to "When we bought it".
- **Money taken out: Invested / Spent** on each take-out line (homes only). Spent, it is not money
  in - it is gone. Unchosen, it is counted as invested, as before, and the words say so.

**D-086 Every home compared with something real; four graphs, one question each (owner, 2026-10-30).**
The owner: "everywhere you say 'ahead' I need to know ahead of what?" A home's page measured it
against keeping your money and living somewhere for free - every rand of rates or travel counted
against the home, and nothing set against rent. Then: the graphs did not clearly answer the
questions people come with.
- **What it is compared with** (homes/alternative.js), built from the page's own figures:
  - Buying: renting a similar home - "Rent for a similar home" (and rent rises).
  - Ours already, from when we bought it: renting a similar home since then - its rent today
    typed, earlier rents worked back at the rent rise (`rentToday`) - with the deposit and buying
    costs invested instead.
  - Ours already, from today: selling today and renting, the sale invested.
  - Renting: buying a similar home (its price, deposit, rate, costs, growth).
  - Both on the same money (sameMoney): the same savings on day one, the same money each month,
    whoever spends less invests the difference - or keeps it as cash (a new switch, `diffCash`).
  - Until the figure is given, the page asks for it ("Add it") and compares nothing - never
    against nothing. Travel is the same for the similar home, so it does not move the answer.
- **One investment return**: "What the money up front could have earned" (its own 10%) is gone;
  the one "Investments grow by" is used everywhere. The range's "investments" now really moves
  a single home's answer.
- **The four graphs**, each titled by its question and answering it on the graph:
  1. "Buying or renting a similar home: which leaves you more?" (by kind) - one line, what this
     home leaves minus the other, above zero and below zero named, the tested range shaded, where
     one pulls ahead marked, and the value at your stay written on it. Replaces "If you left
     after…" and "How much could the answer move?".
  2. "What could change the answer?" - one bar per assumption, longest first, towards each side.
  3. "Can you afford it each month?" - the parts stacked, the other option as a dashed line, 30%
     of income dotted when given, and the table with the other option's row.
  4. "How much of the home is yours?" - the value split into owed and yours (replaces "Money in
     and out", which mixed value, debt and money spent).
- **Explore how the result could change** sits under graph 1: lower · your estimate · upper as
  numbers, a slider each side (lower can never pass your estimate), Narrow / Wider / Custom
  (2 points, or half as much again - testing choices, said so), each assumption's what and how
  to choose. Simple shows the three that move the answer most; Adjust on any bar opens its own.
- **Repairs are tested only with a figure** - 50% more than nothing is nothing, and it says so.
- **Every graph in Finance** (shared drawing): axis steps that read easily, calendar years,
  each line's name and last value at its end, tapping a point reads every value, and drawn
  narrower on a phone so the writing stays readable.
- **Words**: no bare "ahead" or "behind" anywhere in Homes. "Estimated proceeds if sold";
  "would leave you"; Compare says "would leave you R… less than"; the saved list says which
  leaves more by when; "Leaving sooner" in Can you carry it? is against the comparison.
- **Your figures** fold into one line once there is an answer; the answer comes first.
- The ten reasons for buying and "was it the right call" (docs/homes-reasons-plan.md) stay
  parked until the owner has seen this.

**D-085 The rest of the property report: cost by part, the order, your figure in the range (owner, 2026-10-30).**
- **What it costs a month, by part** (a home's page): the bond, rates/levies/insurance, upkeep and
  repairs, rent, getting to work - now, in 5 years, when you leave, and after the bond - with "All
  of it", a graph of each part over time, and up front against every month over the stay. A
  paid-off bond is not free: what stays is said; when running costs are empty or left out it says
  so instead of showing R0. The month record carries `upkeep` (part of `running`); tested that the
  parts add up to what goes out. It replaces the single "paid out that month" graph.
- **The order** follows the brief: summary and what it means; ahead or behind; the range and what it
  says; what moves the answer most; cost by part; money in and out; can you carry it; did you think
  of; then the range's controls and the year-by-year table. The range panel comes in parts
  (`rangeParts`) so a page can place them apart; Compare keeps it in one piece.
- **Your figure** beside each range slider on a home's page: the central value is the home's own
  figure (each assumption names it - `field(v)`), so changing it there changes the home, and the
  range is then tested around it. Not in Compare, which works on saved homes.

**D-084 The scenario range, a plain answer, and "Can you carry it?" (owner, 2026-10-29).**
From the owner's property report brief (docs/property-report-brief.md), built on the existing Homes
report rather than rebuilt:
- **Scenario range** (homes/scenarios.js): favourable, central and unfavourable, each worked out
  again through homePlan and sameMoney with its own assumptions - never a band drawn around the
  line (tested: the gap to the central line grows over time). Variables: house prices, investments,
  the bond rate, rent rises, running costs, repairs - only those that apply. Each is tried low and
  high on its own at the chosen year; the favourable scenario takes each one's better side, the
  unfavourable its worse, and the page lists which way each went (all at once is unlikely - said
  so). Called a range of tested scenarios, not a probability. Read in words from the results: all
  on one side, crosses zero, wide or narrow, and which single assumption can change the answer.
  Sliders set how far below and above your own figure each is tested (three in Simple, all in
  Advanced); your own figure stays the central line.
- **Compare** opens with "Which would leave you better off?": what each of two homes would leave
  you after the years chosen, the difference, the main assumptions, and that it can change; close
  results (within 2% or R20 000) are called about the same, not forced into a winner. With more
  than two, "This … against …" picks the pair. The range follows for that pair.
- **A home's page**: the range on "how far ahead or behind", read as the cost of living there
  against keeping your money (pointing to Compare for the real choice); the old "What moves the
  answer most" list is replaced by the range's; the year-by-year table folds away in every mode.
- **Your situation** (all optional): income, everything else spent, cash and savings, one or two
  incomes, dependants, years until the money is needed, comfort with uncertainty. **Can you carry
  it?** (homes/risk.js) lists factors, each saying what it is based on: the month against income
  (banks' ~30% as context), a 2-point rate rise, cash left after moving in in months of spending, a
  big repair (2% of the value), leaving sooner than costs are earned back, how sure the answer is,
  and the personal ones given. No score; anything without its figures is "not assessed". Room to
  absorb (capacity) and comfort (tolerance) are explained as different things. Options to consider,
  never instructions.
- **Estimated, not "Not counted"** (pod.js): an empty field that is worked out until you type your
  own (the attorneys' quotes - the fee guideline; a car's fuel use and price) now says "Estimated -
  type yours to replace it"; "Not counted" stays for what really counts as nothing. "Did you think
  of…" marks ✓ counted, ≈ estimated, ○ not counted or left out, and asks about the cash buffer and
  whether a rent is what comparable homes rent for.
- **Buying in / Renting from** show this month when empty ("This month"), still changeable.
- **The chore timer**: Pause/Resume also on the chore's own card while it runs, and the clock says
  "Paused".
The three parts left then were built in D-085.

**D-083 Homes from any month; Remove everywhere; Print and CSV (owner, 2026-10-29).**
The owner: start from today, but changeable - "I bought my house in 2019 and still want the full
calculation, compared with a new house or a rental now; or I might buy in a year". And: delete saved
items anywhere in Finance; export as PDF or CSV, with the graphs.
- **Buying in / Renting from** (a month; empty is this month): the plan starts then. Costs are typed
  in today's money and rise from today, so a later start meets them further on; the price and rent
  are as typed (what it would be then).
- **Ours already, "Work it out from"**: Today (as before: what selling today would leave) or When we
  bought it - the whole story from what we paid: the deposit and buying costs from savings (at
  today's duty and fees, so roughly), the bond from its real start with its history, the value
  growing from what we paid to what it is worth now (the rate that implies) and as assumed after,
  and "what the money up front could have earned" available. It runs 30 years on from today; the
  graphs show calendar years with Today marked; "how long you live there" counts from today.
  Tested: from today on it lands exactly where the Today version is.
- **Compare** puts them on one calendar from the month the last one starts - until then nothing
  differs; a home started earlier joins with what it has then (its earlier costs are the same
  whichever is chosen). Day-one savings count only for homes starting then.
- **Cars and Job offers** keep counting from their own start in years: their answers do not depend
  on the calendar month (no bond history or price growth to line up), so no From was added.
- **Remove** (with a confirm step) is now on the Homes list too; the other saved lists had it.
- **Print** opens every folded section and prints the page without buttons or menus (choose
  "Save as PDF" to keep it); **CSV** writes your figures (each label's own words), the results,
  every table and every graph's numbers (each graph keeps its series for this). On every tool's
  "Save and compare" panel and under every comparison.

**D-082 Two phones sending back: both kept, in every mini-app (owner, 2026-10-29).**
The owner asked: I send from my phone, my wife gets latest (without a laptop opening in between)
and sends from hers - are my changes lost? Chores were safe (three-way merge with the phone's base,
D-052), but mini-app records (the shopping list, a week's meals, a meal) were copied newer-wins by
rev: tested, two phones adding "milk" and "bread" to the same list left only "milk".
- A phone now remembers the mini-app records it last agreed on (IndexedDB, `fileBaseFiles`, set on
  every Get latest and Send back) and its file carries them as `baseFiles` beside `base`.
- Bringing a phone's file in, a record changed on both sides is merged against that copy
  (`mergeDeep3`): items with ids (shopping items, planned meals) one by one - both sides' additions
  kept, a removal on one side kept, an item edited on both merged field by field; plain lists
  (tags) keep both sides' additions; the same value changed differently on both keeps this laptop's
  and says so in the notice, with both values, to change by hand. The merged record's rev is above
  both, and its index entry follows.
- The same applies when a phone gets latest: its own unsent changes are merged in, not replaced.
- Files from phones on an older version (no `baseFiles`) are brought in as before, newer wins.

**D-081 Suggest the real time (owner, 2026-10-28).**
When a chore's last three timed Dones all took longer than its expected time (or it has no time
yet), the Chores tabs offer the average of its last five timed runs, rounded to a minute - "took 7,
10, 7 minutes... you planned 5. Make it 8 minutes?" with "Use 8 min". Only upward, as asked; the
notice closes, and comes back only when new runs change the suggestion. Untimed Dones do not count.

**D-080 Nothing is put off; the timer ring (owner, 2026-10-28).**
The owner: "Not now" should not exist. A chore that is not done today is simply still there
tomorrow; a weekly one carries over day by day until it is done. Putting it off to a date hid it
on days when there was time for it.
- **No putting off.** Tomorrow, Next week, Move date and Skip are gone; a card has Start and Done.
  A chore shows when it is due (one cycle after it was last done) and stays until it is done -
  still only one of it, so nothing piles up. Put-offs recorded before this are ignored. A one-off
  that is no longer needed is deleted under Plan › Edit. Waiting two whole cycles still asks for a
  review of the plan (being put off no longer can).
- **The ring** around the clock fills to the expected time; past it, it turns honey and fills a
  second lap as long as the first, and the clock counts up ("+4:10 over"). Taking longer is
  allowed - it may just be more work than expected.
- **Cancel** (was "Stop timer") ends it with nothing recorded.
- **Done** records the minutes it really took (paused time left out) on the chore's history.
- **Not running for hours.** At three times the expected time (at least half an hour; an hour
  with no expected time) it asks "Still on it?". "Still going" asks again as far on, so a really
  long job is still timed. Unanswered for half an hour, it stops and records nothing; Done on the
  chore still works, without a time.

**D-079 Time to set aside: chores and meals (owner, 2026-10-28).**
The owner wanted to know how much time the house and the meals take, so they can prepare for it
("plan for an hour a day of cleaning if needed").
- **Chores** (Plan and Progress): every chore counted as often as it comes round - daily 7 times a
  week, weekly once, monthly 12/52, yearly 1/52 - added up for the week and divided by 7. One-off
  jobs are left out; optional improvements are shown apart; a chore with no time is counted as
  unknown, not guessed. "By room" shows where the time goes.
- **Meals** (Calendar, week view): each planned meal's preparation plus cooking, from its recipe,
  under each day's date, with the week's total and the average a day. Every meal planned that week
  counts, shown or not; leftovers take none (they are cooked with the meal they come from). A meal
  with no time is counted as unknown. The recipe's time is used as it stands, not scaled for
  servings.

**D-078 One page per home; scenarios with and without; one Compare; the (i) (owner, 2026-10-28).**
The owner pointed out that Homes had five tools - A home, Bond, Our bond, Sell to buy, Own or rent -
the first four much alike, and asked whether there was a reason they were separate. There was not:
they were built one question at a time. Now:
- **One Home page per home**, of three kinds - Buying, Ours already, Renting - in sections, in the
  order a decision is made: the home (and what our own has grown by), the rent, selling our current
  home first, buying it (every cost item by item), the bond (a new one, or ours with its history),
  running it, upgrades, getting to work, after the bond is paid off (invest what the instalment was),
  how long and selling later, and what the money up front could have earned. Each can be ticked
  "Left out" (it then counts nothing) and folded away; the fold is remembered on the device.
- **What if…**: lines to tick - pay more each month for a period (on top of the minimum, which then
  shortens the bond), pay in once, take money out, a rate change. Every graph shows the home with and
  without them; the page says how many months sooner, the interest saved, and how much better off.
- **Compare** takes any saved homes - buy against buy, against renting, or keeping ours - on the same
  money: each month every household has as much as the dearest needs, whoever needs less invests the
  difference, and day-one cash one needs less of is invested too. Keeping ours starts from what it
  would sell for today; renting after selling ours starts with the sale's cash invested. Tested: a
  home growing as fast as investments, with no costs, comes out level with selling and renting.
- **Cars** get the same: tick fuel or upkeep out, and what-ifs on the loan (the balloon stays due;
  money taken back out is allowed but flagged - most car finance cannot be redrawn).
- **The (i)** beside every heading and figure in Homes and Cars: what it is, where to find your own
  (bond statement, municipal account, the lease, a quote) and how to get the latest (prime after each
  Reserve Bank meeting, fuel on the first Wednesday of the month). The words are in finance/help.js.
- Saved work from the five old tools opens on the new page as the right kind; the Money plan brings
  in the new homes (cash to move in, then the monthly cost; the home already owned is left out).

**D-077 Money in and out, one rule for every graph (owner, 2026-10-28).** "Show the growth of the
house/car/investment over time, and my monthly expense; make all values going out of my pocket
negative and all values growing my pocket positive." Every Finance graph and money table now follows
that rule: what the home, car or savings are worth, and money coming back, above zero; what is paid,
owed or spent below it. Each tool has a "Money in and out" panel - what it is worth against what is
still owed and what has gone out so far, and a second graph of each month's spending (A home, Cars,
Compound interest, Our bond; Own or rent's monthly comparison moved into plain view). Money plan
shows free money above, what the goals take below, and what is left over.
The owner also asked how the first month could "cost R51k": A home's graph spread the loss of selling
early over the months lived there (R153k after 3 months = R51k a month). It is replaced by "If you
sold after…": the whole amount ahead or behind, starting at what selling straight away would lose
(duty, fees, the agent), with what the money up front could have earned counted, so it ends exactly
where the table does.

**D-076 Fuel and charging, worked out (owner, 2026-10-28).** Cars had one "fuel or charging a
month" amount to type. Now: what it runs on (petrol, diesel, hybrid, plug-in hybrid, electric), the
distance a year, and the consumption (litres or kWh per 100 km; a typical figure, labelled, when
left empty). Fuel at the official October 2026 price, inland or coastal (petrol 95 R30.25/R29.38;
diesel wholesale R31.95/R31.08 - the pump is a little more); prices change on the first Wednesday of
each month, so the price shows its date and can be changed. Electric: home R4.16 and public R7.50 a
kWh (typical, 2026), the share charged at home, 10% lost while charging, electricity rising 9% a year
(NERSA's 2026/27 municipal increase); a plug-in hybrid splits its kilometres. A home charger counts
once, up front. The owner added: insurance, a yearly service, oil, tyres and licence are now separate
lines (oil not for electric cars); older saved cars keep their single upkeep figure. Your own monthly
fuel figure still replaces the worked-out one. "Did you think of…" changes with the car (insurance
quotes, cheaper servicing and faster tyre wear for electric cars, the battery warranty, uncertain
used-EV prices, home against public charging). Compare shows fuel or charging and upkeep side by side.

**D-075 Our bond, as it really went (owner, 2026-10-27).** The owner paid R12 000 a month for years
when the instalment was about R9 800, then the minimum; took R100 000 out after 4 years for a car;
and wanted to log that and see what it did. Homes › Our bond: the bond at the start (amount, month,
years, rate) and a log of what happened - "Paid each month" for a period, "Paid in once", "Took
out", "Rate changed". Worked month by month as an access bond: paying more does not lower the
minimum, it shortens the bond; money taken out, or a rate change, makes the minimum be worked out
again over the months left (said in Learn - "check how your own bank does it"). A payment below the
minimum is raised to it and said. Shows what is owed today, when it will be paid off, interest
against paying only the minimum, what money taken out costs in bond interest, and what paying R1 000,
R2 000 or R5 000 more from today would do - on a graph with each event and today marked.

Also: the owner pointed out A home's graphs read upside down - cost was positive, so coming out
ahead showed as a minus. They are flipped to money in your pocket: above zero you are ahead, below
it the home costs you (as Own or rent and Job offers already were), with "Pays for itself from…"
marked; the total says "R… ahead" instead of a minus cost, and "what moves it" says costs or saves.
Every graph was then checked: graphs about dates (Children, Money plan, Our bond) show calendar
years; year ticks fall on whole years whether or not a point does.

**D-074 Selling to buy, and every cost item by item (owner, 2026-10-27).** Agents ask different
rates; lawyers' and "hidden" fees were not visible. Buying costs are now itemised from published
figures: transfer duty (SARS); transfer and bond attorney fees on the LSSA conveyancing guideline from
1 July 2026 plus 15% VAT (tested against the published R1m, R1.5m, R2m, R3m, R5m and R10m figures);
Deeds Office transfer and bond fees (GN 7180, from 27 March 2026); the bank's initiation fee
(R6 037.50 in Nedbank and Standard Bank 2026 pricing); attorneys' extras (illustrative). This
replaces the earlier rough fee formula everywhere in Homes, and Bond lists them item by item.
Selling costs: the agent's % plus VAT (the family's own rate), bond cancellation attorney and
months of notice not given (interest), the electrical certificate, and beetle, gas and fence
certificates where they apply (illustrative, from published ranges). **Sell to buy** (Homes): sale
price → selling costs → tax on the gain (above R3m) → bond settled = cash; then the new home's
buying costs (in cash, first), what is kept for renovations, moving and a reserve, and the rest is
the deposit - shown as a falling staircase, with what it leaves on the new bond, and a tap to take
the deposit into Bond or Own or rent. Bridging, double bonds and occupational rent are named, not
counted. Every estimate says it is one and that a quote replaces it.

**D-073 Graphs that tell the story (owner, 2026-10-27).** "Graphs that tell a story, that make
sense": every Finance tool now has one graph in plain view (Simple included), with the moments that
matter marked as labelled upright lines and a one-line story under it. Own or rent: ahead or behind
by how long you stay ("Owning ahead from year 5", and the stay chosen) - drawn only as many years as
the story needs - plus the home over time (its value, the bond still owed, and what owning has cost,
marked where it becomes worth more than spent, and when the bond is paid off) and, in Advanced, each
month's cost of owning against renting (rent dearer from…, bond paid off). A home: cost a month by
how long you stay. Bond: each instalment's interest against capital, and when more pays off the bond.
Cars: worth against owed. Compound interest: when growth is bigger than all put in. Job offers: ahead
of the job you have, after moving costs, with when it gets ahead. Children: what falls due each year,
the biggest marked. Money plan: free against needed, with the first goal short and when commitments
outgrow income. Axis amounts are short (R2.4m, R850k); the turning points are found by crossing().

**D-067, a bond of any length (owner, 2026-10-27).** The bond term was three chips (20, 25, 30
years); the owner's own bond was 14 years. It is now any number of years (halves too), in Bond,
A home and Own or rent; the Bond tool's "what would change it" shows 5 years shorter and longer.

**Not built (recorded so nobody looks for it):** recurring meal traditions (none existed before),
a pantry (so no "use before it expires" or "what we have in stock" beyond a typed list), cost,
equipment and difficulty filters (no data), and individual 1-10 ratings (preferences cover it).

**O-7 (W2) Phone live sync.** Only possible through a registered Google app (rejected, D-013).
Revisit only if browsers gain folder access on phones.
