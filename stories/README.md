# Parent Possible family stories

A board of story cards from parents, home visitors, site supervisors and partners. Visitors filter by role, language and program, switch between Quick view and Cards, and open any card to read the full story, with a link to the Program Finder at the end.

The stories live in a Google Sheet. Staff add or hide stories there, and the page picks up changes on its own. No code changes are needed to add a story.

Built by Duke Global Research and Consulting for Parent Possible, fall 2026.

| Path | What it is |
| --- | --- |
| `index.html` | The stories page. One file, no build step. |
| `apps-script/Code.gs` | The Google Apps Script that sends published rows from the Sheet to the page, and adds a Stories menu to the Sheet. |
| `sample-stories.csv` | The sample rows, in case the Sheet needs to be rebuilt. |

## Adding a story (for Parent Possible staff)

1. Open the stories Google Sheet and add a row at the bottom.
2. Fill in the columns:

| Column | What to put |
| --- | --- |
| `show` | `yes` to put it on the page, `no` to keep it hidden. |
| `role` | Parent, Home visitor, Site supervisor or Partner (pick from the dropdown). |
| `name` | First name and last initial is enough (for example "Maria R."). |
| `description` | Optional. One sentence about the person. Left blank, the page writes one from the role, program and county. |
| `quote` | The pull quote. One or two sentences, in the person's own words. |
| `story` | The full story. Leave a blank line between paragraphs (Alt+Enter twice, or Cmd+Enter on a Mac). |
| `photo_url` | Optional. A link to a photo (see below). Left blank, the card shows the person's initials on a color block. |
| `program` | PAT, HIPPY or Vroom. |
| `county` | Optional. The county name, without the word "County". |
| `language` | English, Spanish, or English, Spanish. Spanish stories get an "Español" tag and show up under the language filter. |
| `consent` | `yes` only once Parent Possible has written permission to share the story. |
| `date` | Optional. The date the story was shared. |

3. A story goes on the page only when both `show` and `consent` are `yes`. Rows that aren't live never leave the Sheet, so it's safe to keep drafts there.
4. Use Stories > Check for problems to highlight rows that won't appear and say why.
5. Changes show on the page within a minute or so. Stories > Publish changes now makes them show right away.

To take a story down, set `show` to `no`. To reorder stories, move the rows. The page shows them in Sheet order.

### Photos

Upload the photo to the WordPress Media Library and copy its file URL into `photo_url`. A Google Drive link also works if the file is shared as "Anyone with the link can view". A portrait photo, at least 600 pixels wide, looks best. The card crops it to a 4:5 shape.

## Setting it up (one time)

1. **The Sheet.** "Parent Possible family stories" in Google Drive already has the columns, dropdowns and sample rows. Before launch it should move to a Parent Possible account (File > Make a copy, from their account), and the rows marked "Sample:" should be deleted.
2. **The script.** In the Sheet, go to Extensions > Apps Script, delete what's there, paste in all of `apps-script/Code.gs`, and save.
3. **Deploy it.** Deploy > New deployment > type Web app. Set "Execute as" to Me and "Who has access" to Anyone. Click Deploy, approve the permissions, and copy the web app URL (it ends in `/exec`).
4. **Point the page at it.** In `index.html`, set `const FEED_URL = "";` to that URL, then commit. Until then the page shows the built-in sample stories with a note saying so.
5. Reload the Sheet once so the Stories menu appears.

If the Sheet can't be reached (Google outage, a broken deployment), the page falls back to the sample stories and says so, so it never shows an empty page.

After editing `Code.gs`, use Deploy > Manage deployments > edit (pencil) > Version: New version, so the URL stays the same.

## Putting it on the WordPress site

The page is served by GitHub Pages at https://doumifrog.github.io/ppp-finder/stories/. Paste this into a Custom HTML block on the Impact page:

```html
<iframe id="pp-stories" src="https://doumifrog.github.io/ppp-finder/stories/" title="Family stories" style="width:100%;border:0;height:1600px"></iframe>
<script>
window.addEventListener('message', function (e) {
  var f = document.getElementById('pp-stories');
  if (e.source === f.contentWindow && e.data && e.data.type === 'pp-stories-height') f.style.height = e.data.height + 'px';
});
</script>
```

The iframe resizes itself to fit the page, so there's no inner scroll bar. Because of that, the filter bar scrolls away with the page instead of sticking to the top, and "Copy link to this story" links to the GitHub Pages copy, not the WordPress page.

## Before launch

- Replace the sample rows with real stories that have consent on file, and delete the "Sample:" rows.
- Move the Sheet and the Apps Script to a Parent Possible Google account.
- Decide whether to fix spelling in families' quotes (for example "tegnologia"), or keep them exactly as written.
