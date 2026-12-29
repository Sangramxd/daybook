# Dummkopf

[Journal](https://sangramxd.github.io/daybook/) · [Goals](https://sangramxd.github.io/daybook/#goals)

## Post a daily update

1. Open [entries.js](https://github.com/Sangramxd/daybook/edit/main/entries.js) and add a line just before the closing bracket. For example,

```js
  ["2026-12-30", "Read 12 books", 1, 12, "books", "Finished book one", "I wrote a one-page summary.", "Pick the next book."],
```

2. Use the date, exact goal name, total completed so far, target, unit, title, update and next step. Keep the trailing comma. Use the same name to keep tracking a goal. The latest entry sets the progress bar.
3. Commit to main. GitHub Pages publishes the change. Entries and their revision history are public.

Open index.html locally to preview. No installation or build needed.

## Landing board

The split-flap board reads entries.js, so a new entry appears on it automatically. It shows the title, the latest entry, progress on that entry's goal and a Mount Fuji made of colour flaps. Edit `messages()` in board.js to change what it says. The grid is 22 by 6 on wide screens and 11 by 8 on phones.

## Daily diary

Append rows in entries.js to keep existing post links stable. The public site is read-only.

The ninth field is a list of finished tasks. The tenth describes the future ambition linked to that goal. Use the same goal name for later updates. Empty goal names are fine for personal notes. The blog, work log, calendar and goals use this shared record.

## VSCO photos

Add your own web-sized photos to a photos directory in this repository. Set vscoProfile in entries.js and add a row to the photos list for each public image, using the original post URL. For example,

```js
{date:"2026-12-29", file:"photos/morning.webp", caption:"Morning light", url:"https://vsco.co/your-handle/media/post-id"},
```

Photos appear in the gallery, on the calendar and alongside entries from the same date. This is a manually curated gallery. Files and their metadata are public, so remove location metadata before uploading.
