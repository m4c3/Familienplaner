# Familienplaner Plus (Family Planner) for Home Assistant

🇩🇪 [Deutsche Version](README.de.md)

> ## Familienplaner Plus
>
> Familienplaner Plus is based on the Familienplaner by **Waechti** from Switzerland (as of version 1.17.0). The original repository has not been public since December 2026, so the card is developed further here on its own. Thanks to Waechti for the great foundation! Everything below comes from the original and still applies, including the configuration.
>
> **New**
>
> - **Add events in the planner:** "Event" button in the header. Title, for whom (family or person), calendar (if the person has several writable ones), all day or with times, location and note. The event goes straight into the real calendar, e.g. Google, Local Calendar or CalDAV. Quicker: tap a free spot in a person's column, and person and day (in the day view also the time) are already set; tapping the date cell in the week view creates a family event on that day.
> - **Edit and delete events:** tap an event → "Edit" or "Delete" (with confirmation). Switching to another person moves the event to their calendar (created there, deleted here, with a notice).
> - **Only what the calendar allows:** editing only appears if the calendar supports it in Home Assistant (attribute `supported_features`: 1 = create, 2 = delete, 4 = update, 7 = all). Read-only calendars show a notice. For recurring events, editing and deleting offer “only this one” or “this and all following”. Whether the calendar supports “all following” depends on the integration; if it refuses, the card explains this in plain words and shows the integration's message.
> - **Arrows** ‹ › next to "Today", also into the past (day, week, month). Swiping now works reliably on touch screens too.
> - **Kids' view can be turned off:** `kinderansicht: false` hides stars, star path and rewards (tile, kids' view, settings). Chores stay.
> - **All options in the settings dialog:** every option of the card can also be changed under ⚙️ "Settings" without YAML (tabs "Card", "Calendars & lists", "Holidays"; name, calendars, tasks, stars and photo storage of each person under "Family"). Saved in the list "Planer Bilder", for all devices.
> - **Phones:** the dashboard fits the screen width (e.g. Pixel 9). On narrow screens the header buttons show their icon only.
> - **Compact view** (optional): `kompakt: true` in the card configuration. Events on one line ("15:00 Cinema"), the waste reminder as a small tag under the date, a flatter header. Many more days fit on the screen.
>
> - **No event images, no Google Fonts:** automatic photos on events (Unsplash), the web photo search and custom event images have been removed, as has the `kalenderbilder` option (an existing entry is ignored). The card uses system fonts and no longer loads anything from the internet on its own. Person photos, reward pictures, recipe pictures and the night slideshow stay.
>
> - **Bring! shopping list:** tap an item name or its details to edit or clear the details. Use "+" to add items with optional details (e.g. quantity or variety). Quick-select 1, 2 or 3 pieces for any item. No built-in litre or millilitre presets. Tap relevant detail suggestions for common products or descriptions of previously checked-off items from the same list, then freely edit them. Suggestions use built-in examples and items loaded from Home Assistant, not the Bring! recommendation API. The checkbox still checks off the item.
>
> **Installation with HACS**
>
> 1. Remove the original card ("Familienplaner") in HACS if installed. Both at once don't work together. Dashboards and configuration are kept.
> 2. HACS → ⋮ → "Custom repositories" → `https://github.com/m4c3/Familienplaner`, type "Dashboard".
> 3. Install "Familienplaner Plus" and reload the browser or app.
>
> The card type stays `custom:familienplaner-card`. New options:
>
> ```yaml
> type: custom:familienplaner-card
> kompakt: true   # optional, default: false
> kinderansicht: false   # optional, default: on (as soon as a person has "sterne:")
> ```
>
> Changes: [CHANGELOG.md](CHANGELOG.md) · License as the original: PolyForm Noncommercial 1.0.0, non-commercial use only.


A touch-friendly week planner for the whole family, made for a wall tablet or touch display. Calendars per person, meal plan, shopping list, chores and a star reward system the kids can use on their own.

[![HACS](https://img.shields.io/badge/HACS-Custom-41BDF5?style=for-the-badge)](https://hacs.xyz)
![The planner in action](bilder/demo.gif)

| Portrait, light | Landscape, dark |
| --- | --- |
| ![Week view, light](bilder/en-portrait-light.jpg) | ![Week view, dark](bilder/en-landscape-dark.jpg) |

![Star path for kids](bilder/sternenweg-hell.jpg)

<details>
<summary>On the phone</summary>

| Week | Week, dark | Day |
| --- | --- | --- |
| ![Week view on a phone](bilder/mobil-woche-hell.jpg) | ![Week view on a phone, dark](bilder/mobil-woche-dunkel.jpg) | ![Day view on a phone](bilder/mobil-tag.jpg) |
| **New event** | **Note, coming up, shopping** | **Chores, stars & goals** |
| ![“New event” dialog on a phone](bilder/mobil-termin.jpg) | ![Note, coming up and shopping list on a phone](bilder/mobil-kacheln.jpg) | ![Chores and stars on a phone](bilder/mobil-aufgaben.jpg) |

</details>

The design follows the light or dark theme of Home Assistant. The interface is available in **English and German** and follows the language of Home Assistant.

## Features

- **Week, day and month view** with one column per person, each in their own colour and with a photo, in calm, soft colours. The week starts today; past days are hidden. Bigger displays automatically show more days. The **month** shows 5 weeks from the current week with readable entries (colour dot + title, "+3" when there is no room); tap a day to open the day view.
- **Swipe** left or right to go to the next or previous week (or day, month).
- **Add family members** right on the tablet (name, colour, calendars), e.g. grandma or an au pair.
- **Meal plan**: dinner only, lunch at weekends, or lunch and dinner every day. Suggestions learn from what you enter: habits (e.g. pizza on Fridays), favourites (heart), variety by kind of dish (pasta, fish, soup …), your ratings, quick dishes on busy evenings, soup on cold days, favourites when guests come. Every suggestion says why. "Fill the week" plans all empty meals with one tap.
- **"How was it?"**: after a meal everyone taps 😋, 😐 or 🤢 – the kids love it, and the planner learns what the whole family likes.
- **Recipes with [Mealie](https://mealie.io)** (optional, a free recipe manager that runs as a Home Assistant add-on): import recipes from most recipe websites by link, plan them, a big **cooking mode** with steps, timers and servings, and **ingredients to Bring!** for one recipe or the whole week. A "try something new" idea each week, and leftovers (cream, leek …) are used up in the following days. Everything in the 🍽️ meal view.
- **Shopping list** (e.g. Bring!): tick off and add items on the tablet.
- **Chores** per person, with stars for kids. Daily chores reset every night, "only once" chores disappear after they are ticked off.
- **Stars & goals as posters**: the tile shows two posters of the same size per child, daily stars and big goal, with progress and a subtle photo of the reward in the background. Tap one to open the child's star path.
- **Star path**: the stars are a game board path, the child stands on its square with its photo and the reward waits at the end. The big goal has its own path. Today's tasks are big round buttons; switch between children with the photos at the top. Reward photos via Google image search or your own image link.
- **More for kids**:
  - a big star jar and daily tasks as picture cards (morning / day / evening)
  - big goals like "4× potty → monster truck" or "7 nights in own bed", each with its own stars and reward
  - sticker album, bonus star after 5 days in a row 🔥, celebration with confetti and sound
  - optional: stars only count after a parent confirms (with a 4-digit code)
- **Coming up**: birthdays, your own countdowns and the next school holidays, shown big with pictures for kids.
- **Message board** as a sticky note, **weather** for today and tomorrow, **public holidays**, **waste collection** reminders.
- Night shifts across midnight show up only once ("18:00–06:00").
- **Birthdays**: on a family member's birthday a colourful banner with their photo appears, the avatar gets a 🎂 and the planner celebrates once with confetti. The date comes from the settings or from a birthday event in a calendar.
- **Night mode**: at night (time window of your choice) a calm, dark clock or a slideshow of your family photos from the Home Assistant media folder. Tapping shows the planner for 2 minutes.
- **Settings** (⚙️ button at the top): family members with photo, colour and calendars (add, hide, delete), kids & stars, favourite meals, hidden entries, orientation and dark design, all in one place. Protected by the parent code if one is set.
- Portrait and landscape, light and dark design (optionally dark after sunset).

Events are only displayed; you edit them as usual in your calendar (e.g. Google Calendar).

## Requirements

- Home Assistant 2025.4 or newer
- Calendars in Home Assistant, e.g. Google Calendar via **Remote Calendar** (see below)
- Optional: Bring! (integration "Bring!"), a weather integration (default: `weather.forecast_home`)

## Installation

### Option A: HACS

1. HACS → top right ⋮ → **Custom repositories** → add `https://github.com/m4c3/Familienplaner`, type **Dashboard**.
2. Search for **Familienplaner Plus** and download it.
3. Continue with step 3 below.

### Option B: manually

1. Download `familienplaner-plus.js` from the [Releases](https://github.com/m4c3/Familienplaner/releases) page and copy it to `/config/www/familienplaner/` (create the folder; e.g. with the "Samba share" or "File editor" add-on).
2. Add the card as a resource: **Settings → Dashboards → ⋮ → Resources → Add resource**
   - URL: `/local/familienplaner/familienplaner-plus.js?v=1`
   - Type: JavaScript module

   (If "Resources" is missing, turn on **Advanced mode** in your user profile.)

   For an update, replace the file and increase the number after `?v=`.

### Step 3: helpers and automations

1. Save `beispiel/familienplaner_paket.yaml` as `/config/packages/familienplaner.yaml`.
2. Make sure packages are loaded in `configuration.yaml`:
   ```yaml
   homeassistant:
     packages: !include_dir_named packages
   ```
3. Restart Home Assistant.

### Step 4: dashboard

Either use `beispiel/familienplaner_dashboard.yaml` as a YAML dashboard (instructions at the top of the file), or add a view of type **Panel** to an existing dashboard and add a **Manual** card with everything from `type: custom:familienplaner-card` on.

Then adjust names, colours and calendars of the people. A minimal example:

```yaml
type: custom:familienplaner-card
sprache: en
personen:
  - name: Mum
    farbe: "#d6336c"
    foto: input_text.fp_foto_1
    kalender: [Mum]
    aufgaben: Aufgaben Person 1
  - name: Emma
    farbe: "#2b8a3e"
    foto: input_text.fp_foto_3
    kalender: [Emma]
    aufgaben: Aufgaben Person 3
    sterne: counter.fp_sterne_3
familie:
  name: Family
  kalender: [Family]
geburtstage: [Birthdays]
```

### Step 5: create the lists

On first start the planner shows **"Create now"** at the top. One tap creates:
- the calendar "Essensplan" (meal plan)
- the lists "Countdowns", "Planer Bilder" and "Aufgaben …" (chores)

You need to be logged in as an administrator for this.

## Recipes with Mealie (optional)

1. Settings → Add-ons → Add-on store → install **Mealie** (Home Assistant Community Add-ons) and start it. The planner loads recipe photos through Home Assistant itself (for admin users). Only if the tablet uses a non-admin user: open port 9925 in the add-on's network settings.
2. Open Mealie from the sidebar, set up your account, then profile → **API tokens** → create a token.
3. Settings → Devices & services → **Mealie** (usually shown as discovered) → paste the token.
4. Reload the planner. The 🍽️ button opens the meal view; in Settings → Meals you choose lunch/dinner and servings.

## Adding Google Calendar (no Google Cloud project needed)

For each calendar:
1. In Google Calendar **in the browser**: Settings → choose the calendar → "Integrate calendar" → copy the **secret address in iCal format** (contains `/private-`, not `/public/`).
2. In Home Assistant: Settings → Devices & services → Add integration → **Remote Calendar**, use the name you entered in the planner (e.g. "Mum"), paste the address.

The automation in the package fetches new events every 15 minutes. The secret address works like a key to your calendar; don't share it.

> **Note:** Calendars added via "Remote Calendar" are read-only. To create and edit events in the planner, use a writable calendar, e.g. **Local Calendar**, **CalDAV** or the **Google Calendar** integration.

## Using it on the tablet

| What | How |
|---|---|
| Open settings | ⚙️ "Settings" button at the top right |
| Add, edit, hide or delete a family member | Settings → Family (or "+ Person" at the top left of the week view) |
| Change a person's name, calendars, task list or stars | Settings → Family → "Edit" |
| Change the other options of the card | Settings → Card / Calendars & lists / Holidays |
| Show or hide a person | tap their photo |
| Change photo, crop and colour | long press the photo |
| View, edit or delete an event | tap the event → "Edit" or "Delete" |
| Plan a meal | tap "Plan a meal" on a day |
| Write on the message board | tap the sticky note |
| Add a countdown | "+" at "Coming up" |
| Show everything coming up full screen | tap the "Coming up" tile |
| Next / previous week | swipe left / right in the calendar |
| Open a child's star path | tap one of the child's posters in the "Stars & goals" tile |
| Switch to the other child | tap the other child's photo at the top of the star path |
| Change a reward photo | tap the reward at the end of the path → "Search on Google" or paste an image link |
| One-time chore | choose "1× only once" when adding it |
| Set tasks, goals, parent code | ⚙️ in the kids view |
| Set or redeem a reward | tap the reward at the end of the star path |
| Mark a favourite meal | tap the heart in the meal window; ✕ on a suggestion = don't suggest again |
| Fix portrait or landscape, dark design, night mode | Settings → Display (applies to this device) |
| Enter a birthday | Settings → Family → 🎂 |
| Manage favourite meals, bring back hidden entries | Settings → Meals / Coming up |

## Card options

All options can be set in YAML or under ⚙️ "Settings". Values changed in the dialog take precedence over the YAML and apply to all devices (saved in the list "Planer Bilder"); "Use the configuration" restores the YAML value. The YAML itself is never changed. Exception: in the dialog, `bilderliste` only applies to the device you set it on, because that list holds the settings. The order of the people comes from the YAML.

The option names are German. Here is what they mean:

| Option | Meaning |
|---|---|
| `personen` | people: list with `name`, `farbe` (colour), `foto` (input_text), `kalender` (calendar names or entity IDs; part of the name is enough), `aufgaben` (chore list name; the former key `aemtli` still works), `sterne` (counter, optional) |
| `familie` | shared family calendar, shown as a band across all columns |
| `geburtstage` | calendars with birthdays |
| `essensplan`, `countdowns`, `bilderliste` | names of the local calendar/lists for meals, countdowns and pictures |
| `bring` | list of to-do entities for shopping; empty = all Bring! lists |
| `aussentemperatur` | your own outdoor temperature sensor for today's temperature (default: a sensor named "Outdoor temperature"/"Aussentemperatur", otherwise the weather entity); `false` = always the weather entity |
| `wetter`, `abfall`, `notiz` | entities for weather, waste sensor and message board |
| `schulferien` | school holidays: list of `{von, bis, name}` (from, to inclusive, name; YYYY-MM-DD) |
| `schulferien_kalender` | calendar with all-day school holiday events, e.g. your school's iCal |
| `feiertage` | which public holidays to show (see example dashboard); `[]` hides all |
| `eigene_feiertage` | extra days `{datum, name}` (date, name) |
| `kinderansicht` | `false` turns off stars, star path and rewards: no "Stars & goals" tile, no kids' view, no "Kids & stars" tab in the settings (default: on as soon as a person has `sterne:`). Chores stay |
| `kompakt` | `true` = compact view with events on one line (default: `false`) |
| `personen_hinzufuegen` | `false` hides the "+ Person" button |
| `dunkel` | dark mode: `auto` (like Home Assistant, default), `sonne` (dark between sunset and sunrise), `hell` (light) or `dunkel` (dark). Can be overridden per device in Settings → Display |
| `mahlzeiten` | meals to plan: `abend` (dinner only, default), `wochenende` (lunch at weekends too) or `immer` (lunch and dinner). Can also be changed in Settings → Meals |
| `sprache` | language: `auto` (like Home Assistant, default), `en` or `de` |
| `zuhause_link`, `zuhause_name` | button at the top that opens another dashboard, e.g. `zuhause_link: /dashboard-home` |

### Waste collection

The dates live in the sensor `sensor.familienplaner_abfall` (file `familienplaner_paket.yaml`) as a list `{d: date, t: type}`. Enter the dates of your town there. A push notification the evening before is prepared; add your own `notify.mobile_app_…` action in the automation and enable it.

## Good to know

- **Pictures**: your own photos stay in Home Assistant (list "Planer Bilder"). Only pictures whose link you paste yourself and recipe pictures from your Mealie come from the internet.
- **Fonts**: the card uses the device's system fonts; no fonts are downloaded.
- **Privacy**: events, photos, meal plan and message board stay in your Home Assistant. The card sends nothing to other servers.
- Built in Switzerland: public holidays and school holidays default to Swiss settings and can be changed with the options above.

## License

[PolyForm Noncommercial 1.0.0](https://polyformproject.org/licenses/noncommercial/1.0.0): free to use, change and share for non-commercial purposes (e.g. for your own family). Selling it or using it commercially is not allowed. Details in `LICENSE`.

Required Notice: Copyright (c) 2026 Waechti. The Familienplaner Plus extensions are under the same license.

## Support

Found a bug or have an idea? Please open an [issue](https://github.com/m4c3/Familienplaner/issues).
