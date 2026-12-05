# Flag for review: set up the spreadsheet

One-time set-up, about ten minutes, no coding. You need a Google account and owner rights on the GitHub repository. Until you finish, the form on the site shows "Continue on GitHub" and opens a pre-filled GitHub issue instead.

What you get: a Google Sheet that gets one new row for every flag, with the columns Time, Animal, Section, Reason, Note, Email, Page, Data version and Status. Only you can open the Sheet. You can download it as Excel.

## Steps

1. Go to https://sheets.new and sign in. A blank spreadsheet opens. Click the title at the top left and name it "Close to Nature flags".
2. In the Sheet's menu choose **Extensions**, then **Apps Script**. A new tab opens with a code editor.
3. Click inside the editor, select everything (Ctrl+A, or Cmd+A on a Mac) and delete it. Open `tools/flag-endpoint/Code.gs` from this repository, copy all of it, paste it into the editor and click the disk icon (**Save project**). If asked for a name, type "Flag endpoint".
4. Click **Deploy** (top right), then **New deployment**. Next to "Select type" click the gear icon and choose **Web app**.
5. Fill in the form: Description "Flag endpoint". **Execute as: Me.** **Who has access: Anyone.** Click **Deploy**.
6. Google asks you to authorise the script. Click **Authorize access**, choose your account, click **Advanced**, then **Go to Flag endpoint (unsafe)**, then **Allow**. The warning appears because you wrote the script yourself and Google has not reviewed it. It can only reach this one Sheet.
7. Copy the **Web app URL** that ends in `/exec`. Paste it into a browser tab. You should see the line "The Close to Nature flag endpoint is working." If you see a sign-in page instead, go back to step 5 and check that "Who has access" says **Anyone**.
8. In GitHub, open the repository, then **Settings**, **Secrets and variables**, **Actions**, the **Variables** tab, **New repository variable**. Name: `FLAG_ENDPOINT`. Value: the URL from step 7. Click **Add variable**. Then open **Actions**, choose **Deploy demo**, click **Run workflow**. When it finishes, open the live site, open an animal, choose **Flag for review** from the ⋯ menu, send one real note and check that a row appears in the Sheet's "Flags" tab. That row is the acceptance test.

## Good to know

- The first flag creates the "Flags" tab and its header row. You can add columns to the right, for example "Decision", but do not move the first nine.
- Change the status column from "new" to "fixed" or "no change" as you go. The email is optional: delete it from the row once you close the flag.
- If you edit `Code.gs` later, choose **Deploy**, **Manage deployments**, the pencil icon, **Version: New version**, **Deploy**. The URL stays the same. Choosing "New deployment" again gives a new URL.
- Limits built into the script: it ignores posts with the hidden "website" field filled, notes over 1,000 characters, and anything after 200 rows in one day. The site itself limits each browser to 5 flags an hour.
- Nobody's name or email address is stored in the script or on the site. The email in a row is whatever the visitor typed.
