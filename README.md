# Parent Possible Program Finder

A county-based finder for Parents as Teachers (PAT) and HIPPY home visiting programs in Colorado. Families or caseworkers pick their county, filter by program, child's age, and language, and send an "I'm interested" request to a site.

Built by Duke Global Research and Consulting for Parent Possible, fall 2026.

## What's here

| Path | What it is |
| --- | --- |
| `index.html` | The finder page. One self-contained file with no outside dependencies except Google Fonts. |
| `template.html` | The source for `index.html`, before the data is filled in. Edit this, not `index.html`. |
| `update.html` | The form a PAT or HIPPY site uses to send Parent Possible an update. Built from `src/update.html`. |
| `admin.html` | The Parent Possible staff screen: review update requests, see what needs attention, edit sites, publish. Built from `src/admin.html`. |
| `apps-script/` | The two Google Apps Script backends: `Code.template.gs` for the "I'm interested" form and `SiteUpdates.template.gs` for site updates. `scripts/build.py` turns each into a `.gs` file to paste into its Google Sheet. |
| `src/shared.js`, `src/base.css` | Rules and styles the pages share, such as how long an enrollment answer stays current. |
| `data/sites.json` | The one approved site list. All three pages read it. It starts as the 33 PAT and HIPPY sites cleaned from the "Overall" tab of the Site Update spreadsheet. |
| `data/co_counties.json` | Colorado county map shapes. |
| `data/co_zips.json` | Each Colorado ZIP code and the counties it falls in (HUD ZIP-to-county crosswalk). Rebuild with `scripts/make-zips.py`. |
| `scripts/` | Scripts that rebuild the data and the page. |
| `wordpress-plugin/` | A small WordPress plugin that puts the finder on any page with `[program_finder]`. |

## Keeping the list up to date

The finder is only as good as the list behind it, so the list has one home (`data/sites.json`) and one way in.

1. **A site sends an update** with `update.html`. It picks its program, says whether it is taking new families in each county it serves, and fixes any details that are wrong. Parent Possible can email each site its own link (`update.html?site=...`), which skips the first step. The staff screen has a "Copy reminder" button that writes that email.
2. **One Parent Possible staff member reviews it** on `admin.html`. Nothing a site sends reaches the finder until it is approved. Each change can be accepted or left out on its own, and the screen flags a sender whose email doesn't match the listing.
3. **Staff publish.** Approved requests and direct edits collect as unpublished edits. Staff can preview them in the finder (`index.html?preview=1`), then download the new `sites.json`, replace `data/sites.json`, run `python3 scripts/build.py`, and commit.

Two rules are built in:

- **Enrollment belongs to a site in a county.** A site's phone number or referral email is shared by every county it serves, so one edit changes all of them. Its enrollment status is set county by county. Every change on the update form and the staff screen is labeled "All 6 counties" or "Pueblo County only" so the reach is clear before anyone saves.
- **An old answer becomes "not confirmed", never "closed".** Each enrollment answer carries the date it was confirmed. After 45 days the finder stops showing it and says "Call to check openings" instead. The 45 days, and the 180 days for re-checking the rest of a listing, are starting proposals. Both are at the top of `src/shared.js`.

The staff screen's "Needs attention" tab is worked out from the list each time it opens: sites with no working referral email, counties whose enrollment was never confirmed or has expired, answers about to expire, missing details, and listings nobody has checked recently. Staff can also mark a referral email as bouncing, which sends that site's family requests to Parent Possible until it is fixed.

The finder shows enrollment only once at least one site has a current answer. The real list has none yet, so the finder looks the same as before. To see the whole workflow, open `admin.html`, go to Publish > Demo tools > Load sample data, then use "Preview in the finder". Sample data stays in that browser and is never written to `data/sites.json`.

### Where site updates are stored

Site updates go to the "Program Finder site updates" Google Sheet, and the staff screen reads and writes that sheet. Until its web app address is in `apps-script/update-url.txt`, the form and the staff screen work as a prototype and save updates only in the browser they were sent from. See "The two Google Sheets" below for the setup, the columns, and the handoff.

Still a prototype:

- Unpublished edits, meaning approved changes that aren't on the finder yet, stay on the computer that approved them. Publish from that computer. If another computer shows a request as "Approved on another computer", its changes are on that other computer.
- Publishing is the three manual steps above. The live version could make it one button.
- The staff password is one shared password. A real login would come from Parent Possible's Google accounts or WordPress.

## The two Google Sheets

The finder has no server or database of its own. Two Google Sheets do that job, each with a Google Apps Script web app attached (Extensions > Apps Script inside the sheet). The pages send form answers to the web app, and the web app writes a row and sends an email.

| | Interest forms | Site updates |
| --- | --- | --- |
| Sheet | "Program Finder interest forms", tab "Requests" | "Program Finder site updates", tab "Site updates" |
| Link | [Open](https://docs.google.com/spreadsheets/d/1T_-UWgms0tysW5cS-B7gkcpD76ViyNd_Zpa1nK6AXO4/edit) | [Open](https://docs.google.com/spreadsheets/d/10u48k0FeJKMG_JSqxnDfJE6f2kmkbSz2lnwzxwc9iCw/edit?gid=1130896619) |
| Filled by | The "I'm interested" button on `index.html` | The update form, `update.html` |
| Script source | `apps-script/Code.template.gs` | `apps-script/SiteUpdates.template.gs` |
| Built script | `apps-script/Code.gs` | `apps-script/SiteUpdates.gs` |
| Web app address | `apps-script/form-url.txt` | `apps-script/update-url.txt` |
| Emails go to | The site, with Parent Possible on CC | Parent Possible only |
| Set up by | Kevin (Duke GRC), on Kevin's Google account | Vedant (Duke GRC), added in PR #1 |
| Mode now | Test mode | Test mode |

Both sheets are private. The links only open for people the owner has shared the sheet with. The built `.gs` files and `apps-script/config.json` aren't committed, because they hold email addresses.

Both scripts start in test mode (`TEST_MODE = true` near the top of the script). In test mode every email goes only to the `test_email` address from `config.json`, with "[TEST]" in the subject and a line saying who would have received it. Nothing reaches a real site or Parent Possible. Rows are still written to the sheet, so the sheet is a full record of test traffic.

Both scripts also share these safeguards: a hidden "company" field that catches bots, a cap of 30 emails an hour, a lock so two requests at once don't write to the same row, and a check that stops text like `=HYPERLINK(...)` from running as a formula. Each keeps its own copy of the site list (built from `data/sites.json`), so a visitor can't make it email an address that isn't on the list. That copy is why the script has to be rebuilt and pasted in again whenever `data/sites.json` changes.

### Interest forms sheet

A family or caseworker presses "I'm interested" on a site, fills in the short form, and sends it. The script checks the answers, writes a row to "Requests", and emails the site with Parent Possible's intake inbox on CC. If the site has no working email on file (no email, or one staff marked as bouncing), the email goes to Parent Possible instead so staff can forward it. The site email says Parent Possible will check in if there's no follow-up within 3 business days. The form never asks about immigration or legal status.

Columns in "Requests":

| Column | What it holds |
| --- | --- |
| Received | When the request came in (in the sheet's time zone, File > Settings). |
| Status | "Emailed", or "Test (sent to ...)" while in test mode. |
| Program | PAT or HIPPY. |
| Site | The site's name from the finder. |
| Sent to | Who the email went to (or would have, in test mode): the site's email, or Parent Possible's intake inbox if the site has none. |
| County | The county the family picked. |
| Filled out by | "Parent or caregiver" or "Caseworker or provider". |
| Name | The family's name. |
| Best way to reach | Phone call, text message, or email. |
| Phone, Email | How to reach them. Phone is required for calls and texts, email for email. |
| Child's age | The age bands they picked. |
| Preferred language | The language the family prefers. |
| Best time | When to reach them. |
| Referrer name, Referrer organization | Filled only when a caseworker or provider sent it. |
| Note | Anything else they wrote. |
| Form language | English or Spanish, whichever the finder was in. |
| Followed up? | Checkbox for Parent Possible staff to tick once the site has reached the family. Ticking it grays out the row. |

Keep the "Followed up?" cells empty below the last row, not FALSE. The script writes each new row after the last filled "Received" cell, so pre-made checkboxes are fine, but filled cells in column A would push rows down.

### Site updates sheet

A PAT or HIPPY site opens `update.html`, picks its listing (or asks for a new one), marks whether it is taking new families in each county, fixes any wrong details, and sends it. The script checks the update against its own site list, writes a row to "Site updates", and emails Parent Possible. Nothing changes on the finder yet. Staff review it on `admin.html`, which loads the rows from this sheet after they enter the staff password, and approving or rejecting it there writes back to the row.

Columns in "Site updates":

| Column | What it holds |
| --- | --- |
| Received | When the update came in (in the sheet's time zone, File > Settings). |
| Status | "Waiting for review" (or "Waiting for review (test)"), then "Approved: 3 of 4 changes" or "Rejected" once staff decide on the staff screen. Staff can also type in this column by hand: anything starting with "Approved" or "Rejected" counts, and anything else counts as waiting. |
| Site | The listing's name, or the name typed in for a new listing. |
| Program | PAT or HIPPY. |
| New listing? | "Yes" when it's a request for a site that isn't on the finder yet. |
| Sent by | The sender's name. |
| Sender email | The sender's email. Replies to the notification email go here. |
| Sender matches listing? | "Yes (domain)" when the sender's email domain matches the listing's email or website, otherwise "No (domain): confirm who sent this". A quick signal, not proof. New listings always say to confirm with the program. |
| Role | The sender's job title, if given. |
| Enrollment | One line per county, for example "Pueblo County: Taking new families (was: Not confirmed)". |
| Detail changes | One line per changed field (phone, referral email, website, address, languages, ages, counties, and so on), with the old value. These apply to every county the site serves. |
| Whole listing checked? | "Yes" when the sender says everything else on the listing is correct. |
| Note | Anything else they wrote. |
| Update code (paste into the staff screen) | The whole update, encoded. The staff screen reads it from here. It can also be pasted by hand into Update requests > "Add a request from an update code" if the sheet can't be reached. Don't edit it. |
| Handled | The date staff approved or rejected it. |
| Request id | A unique id the staff screen uses to find the row. Don't edit it. |

The sheet only keeps the list of requests. Approving one on the staff screen doesn't change `data/sites.json` until staff publish (see "Keeping the list up to date").

The staff password is the `STAFF_KEY` script property (Apps Script > Project Settings > Script Properties). It never goes in the code or in git. After 20 wrong passwords in an hour, the staff screen is locked out until the next hour.

### Setting up a sheet from scratch

Do this once per sheet, for example when moving to a Parent Possible account.

1. Copy `apps-script/config.example.json` to `apps-script/config.json` and fill in the emails. `test_email` gets every email while in test mode. `intake_email` is Parent Possible's inbox. An optional `updates_email` sends site updates somewhere other than the intake inbox.
2. Run `python3 scripts/build.py`. It writes `apps-script/Code.gs` and `apps-script/SiteUpdates.gs`.
3. Make a Google Sheet with the name above. Open Extensions > Apps Script, replace everything with the matching `.gs` file, and save. The script makes its tab and header row the first time it runs.
4. Site updates sheet only: in Project Settings > Script Properties, add `STAFF_KEY` with the staff password.
5. Select the `authorize` function and press Run, then allow access to the sheet and to sending email.
6. Deploy > New deployment > Web app. Execute as: Me. Who has access: Anyone. Copy the web app address (it ends in `/exec`).
7. Paste the address into `apps-script/form-url.txt` (interest forms) or `apps-script/update-url.txt` (site updates), run `python3 scripts/build.py`, and commit.

Opening the web app address in a browser shows a short "backend is running" message with whether test mode is on, which is a quick way to check a deployment.

To change a script later (new site list, new emails, test mode off), rebuild, paste the new `.gs` over the old one, and redeploy with Deploy > Manage deployments > Edit > New version. That keeps the same web app address, so nothing else has to change. A brand new deployment gets a new address and needs step 7 again.

### Handing the sheets to Parent Possible

Right now both sheets and both web apps run on student Google accounts, and emails go to test addresses. Before launch:

1. Pick one Parent Possible Google account to own both sheets (ideally a shared program account, not a person's). The web app sends email from whichever account deploys it, so this is also the "from" address families' sites will see.
2. Pick the real intake inbox for the CC, and who reviews site updates.
3. From that account, set up both sheets fresh with the steps above, using a `config.json` with the real `intake_email`. Making a copy of the current sheets also works, but the script still has to be deployed again from the new account.
4. Set a new `STAFF_KEY` and give it only to the staff who review updates.
5. Test both forms once in test mode from the new account, then set `TEST_MODE = false` in each script and redeploy.
6. Put both new web app addresses in `form-url.txt` and `update-url.txt`, rebuild, commit, and check the live finder.
7. Remove the student accounts' access to the new sheets, and turn off the old deployments (Deploy > Manage deployments > Archive) so the old addresses stop working.
8. Watch the daily email quota. A free Gmail account can send about 100 emails a day from Apps Script, and a Google Workspace account about 1,500.

## Start over from the spreadsheet

To rebuild the list from a new version of Parent Possible's spreadsheet:

```
python3 scripts/clean.py "Site Update 2025-26.xlsx" > data/sites.json
python3 scripts/build.py
```

Then commit and push. GitHub Pages republishes the pages within a minute or two. The script needs `openpyxl` (`pip install openpyxl`).

This replaces the whole list, including enrollment answers and anything approved on the staff screen, because the spreadsheet has no columns for them. Once sites are sending updates, change the list through the staff screen instead. "Download as a spreadsheet" on its Publish tab gives a current copy, one row per program and county, for anyone who still wants the list in Excel.

## Put it on the WordPress site

1. In this repo on GitHub, go to Settings > Pages, set the source to "Deploy from a branch", branch `main`, folder `/ (root)`. The finder will be live at https://bykevinmeng.github.io/ppp-finder/.
2. Zip the `wordpress-plugin/pp-program-finder` folder (or use the ready-made `pp-program-finder.zip`), then in WordPress go to Plugins > Add New > Upload Plugin and activate it.
3. The plugin's built-in link still points at the old address, https://doumifrog.github.io/ppp-finder/, from before the GitHub account was renamed. Set it to https://bykevinmeng.github.io/ppp-finder/ in Settings > Program Finder.
4. Add the shortcode `[program_finder]` to any page.

The iframe resizes itself to fit the finder, so there's no inner scroll bar.

If installing plugins isn't allowed on the site, paste this into a Custom HTML block instead (replace the link):

```html
<iframe id="pp-finder" src="https://bykevinmeng.github.io/ppp-finder/" title="Find a home visiting program" style="width:100%;border:0;height:1400px"></iframe>
<script>
window.addEventListener('message', function (e) {
  var f = document.getElementById('pp-finder');
  if (e.source === f.contentWindow && e.data && e.data.type === 'pp-finder-height') f.style.height = e.data.height + 'px';
});
</script>
```

The finder's footer links to the update form, so the form opens inside the same frame. To put the update form on a page of its own, use the same Custom HTML block with `update.html` at the end of the link.

## Language

The page has an English/Español toggle. It opens in Spanish when the visitor's browser is set to Spanish, remembers the visitor's choice, and can be forced with `?lang=es` or `?lang=en` on the page link. All page text is in the `T` object near the top of the script in `template.html`.

The update form and the staff screen are in English only, since program and Parent Possible staff use them.

## Still to do before launch

- Have a native Spanish speaker at Parent Possible review the Spanish text, including the new enrollment wording ("Acepta familias nuevas", "Lista de espera", "Llame para preguntar si hay cupo").
- Agree with Parent Possible who reviews update requests, and how often sites are asked to confirm enrollment.
- Redeploy the Apps Script backend after running `python3 scripts/build.py` with `apps-script/config.json`. It now finds sites by their stable `key` instead of their position in the list, and skips referral emails that staff have marked as bouncing. The finder sends both, so the backend deployed now keeps working until then.
- When `data/sites.json` changes (a new site, a new email, a bouncing email), rebuild and redeploy the backend too, since it keeps its own copy of each site's email.
- Move both Google Sheets to a Parent Possible account and turn test mode off (see "Handing the sheets to Parent Possible"), agree who holds the staff password, and remove the "Prototype for review" banners in `src/update.html` and `src/admin.html`.
- Only 12 of 33 sites have an email on file (all 11 HIPPY sites and Roots Family Center PAT). Requests for the other sites go to Parent Possible to forward.
- Remove the "Prototype for review" banner at the top of `template.html`.
- The form must never ask about immigration or legal status.
