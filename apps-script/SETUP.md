# Theodore's log: one-time setup

The homepage (`index.html`) is Theodore's daily plan and log. Logs are saved on each phone and,
once this is set up, sent to a private Google Sheet called **Theodore log** that Claude reads
to suggest changes to the plan.

1. Open the **Theodore log** Google Sheet on a computer, then **Extensions > Apps Script**.
2. Replace everything in `Code.gs` with [`Code.gs`](Code.gs) from this folder, and save.
3. **Project Settings** (gear icon) > **Script properties** > **Add script property**:
   `PASSCODE` = a family passcode you pick. Don't put it in this repo.
4. **Deploy > New deployment**, type **Web app**. Execute as **Me**, who has access **Anyone**.
   Approve the Google permission prompt. Copy the URL ending in `/exec`.
5. On the site, tap **Logging settings** at the bottom, paste the URL and passcode, pick your name.

Easiest: on a phone that is already set up, open Logging settings and tap "Send Lois a setup link". Or build one by hand in this shape:

```
<your site address>/#setup=<the /exec URL>~<the passcode>
```

"Anyone" only lets the site reach the script without a Google sign-in. Nothing can be read
or written without the passcode.

## Changing the plan

The schedule lives in the `PLAN` block near the top of the script in `index.html`. Change a
time or note there and the Today, Night and Plan tabs follow.
