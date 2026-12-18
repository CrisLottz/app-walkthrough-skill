# Writing the script

A project's script is `scenes.<lang>.js` (one file per language) or `scenes.js`. A script file exports either the beats array or a function `(lang) => beats`, which is handy for keeping two languages side by side (see `examples/acme-expenses/scenes.js`).

## A beat

```js
{
  id: 'b04',                       // unique; names the audio file and shows up in check and the contact sheets
  say: 'She enters the amount, four hundred eighty-six dollars and twenty cents, and attaches the receipt.',
  text: 'She enters the amount, $486.20, and attaches the receipt.',   // subtitle; defaults to say
  start: false,                    // true only on the first beat: the take starts when its card is up
  tail: 500,                       // ms of silence after the voice before the next beat (default 500)
  act: async (h) => {              // runs while the sentence is spoken
    await h.type(field(h, 'Amount (USD)'), '486.20');
    await h.click(h.page.getByRole('button', { name: 'Attach receipt', exact: true }));
    await h.spot(h.page.locator('.policy'), 2600);
  },
}
```

How a take is timed: each beat starts, runs its actions, then waits until its narration plus `tail` is over. If the actions take longer than the narration, the next beat starts late and `check` reports the silence and the overrun.

The `start` beat is special: its actions run first (usually a login and an `instant` card). The video is trimmed to the moment the card covers the page, and its narration starts 0.4 s later, so the viewer never sees the login.

## The `h` helper

| Call | What it does |
|---|---|
| `h.login(who, route)` | Clears cookies, sets the session of `who` (from the config), opens `app + route`, reloads, waits for the network to settle. Use it under a card. |
| `h.go(route)` | Opens `app + route` without changing the session. |
| `h.card({ kicker, title, sub }, instant)` | Full-screen title card. It fades in (or appears at once with `instant`), and stays up across reloads and logins until `h.uncard()`. |
| `h.uncard()` | Fades the card out. |
| `h.hover(loc, ms = 700)` | Glides the cursor to the element and rests there. |
| `h.click(loc)` | Glides, presses and releases with a ripple. Text fields are clicked near their left edge, like a person would. |
| `h.type(loc, text)` | Clicks the field, selects its content and types at 45 ms per key. |
| `h.set(loc, value)` | Clicks and fills at once (dates, long values). |
| `h.pick(loc, value)` | Native `<select>`: glides there, ripples, selects `value` (a value, a label `{ label }` or `{ index }`). Headless Chrome does not paint an open native list, so the list is never shown. |
| `h.scrollTo(loc, block = 'center')` | Smooth scroll to an element. |
| `h.spot(loc, ms = 2500)` | Draws the highlight box around the element for `ms`, with the cursor resting on it. |
| `h.toast()` | Waits for the app's toast (`toast` in the config) and 0.5 s more. |
| `h.spotToast(ms)` | Highlights the visible toast. |
| `h.tab(name)` | A `role=tab` or a button whose name starts with `name`. |
| `h.wait(ms)` | Pause. |
| `h.page`, `h.ctx` | The Playwright page and context, for anything else (`h.page.waitForURL(...)`). |
| `h.state` | An object shared by all beats, e.g. the id of a record created in an earlier beat. |
| `h.lang` | The take's language. |

Elements under the config's `safeTop` (a sticky header) or below the fold are scrolled into view before the cursor moves.

## Locators

- Prefer roles and accessible names: `h.page.getByRole('button', { name: 'Approve', exact: true })`, `h.page.getByLabel('Amount (USD)', { exact: true })`.
- Use `exact: true`: "Priority" also matches "Priority filter", and a dialog's `aria-label` can match a field label.
- When a dialog is open, scope to it: `h.page.getByRole('dialog').last().getByLabel(...)`. The page behind it often has a filter with the same name.
- Some buttons are `role="radio"` or `role="tab"`; `--probe` shows the truth.
- A `<select>` or `<input>` nested inside its `<label>` gets the selected option or the value added to its accessible name ("Category Travel"). Match with a RegExp or scope it.
- After an action that re-renders a list, wait ~0.7 s before the next click: the button may still be moving.
- Search boxes and filters that the app saves in `sessionStorage` carry over between beats. Type the new value explicitly.

## Writing for the ear

- Short sentences, one idea per beat, in the order things happen on screen.
- Say who acts and why before what they click: "Omar, her manager, opens the reports waiting for him."
- Spell out for the voice: numbers ("three thousand dollars"), versions ("three sixty"), acronyms ("C R M" if it is read letter by letter).
- Name the step at the start of a role change ("Step two."), with a matching card.
- Cards: `kicker` in capitals (product or step), `title` short (2–4 words), `sub` the role and person.
