# ACRA survey form

`CreateACRAForm.gs` builds the whole evaluation questionnaire as one Google
Form. The four respondent groups from `5-Sample_Questionnaire.docx` become four
branches of a single form, so every answer lands in one response sheet instead
of four you would have to merge by hand.

`acra-form-banner.jpg` is the header image, already 1600 x 400 — exactly the
size Google Forms uses, so nothing gets cropped.

---

## 1. Build the form

1. Go to **script.google.com** and click **New project**.
2. Delete everything in the editor.
3. Paste the whole of `CreateACRAForm.gs`.
4. Press **Ctrl+S** and name the project **ACRA Form Builder**.
5. In the function dropdown at the top, pick **buildForm**, then click **Run**.
6. First run only: **Review permissions** → your account → **Advanced** →
   **Go to ACRA Form Builder (unsafe)** → **Allow**. The "unsafe" warning just
   means the script is not from a verified publisher. It is yours.
7. The **Execution log** at the bottom prints two links — the edit link and the
   respondent link. Save both.

Running `buildForm` again makes a **second, separate form**. To change wording,
edit the form itself or delete the old one in Drive first.

## 2. Add the banner

Apps Script cannot do this part. The `Form` class has no `setHeaderImage` or
`setTheme` method, so the image goes on by hand, once:

1. Open the **edit link** from the log.
2. Click the **paint palette icon** in the toolbar at the top right.
   *(Label from memory — Google calls the panel something like "Theme"; if the
   icon looks different, it is the one that is not the eye, the send button or
   the three dots.)*
3. Under **Header**, click **Choose image**.
4. Open the **Upload** tab and drop in `survey/acra-form-banner.jpg`.
5. Click **Insert**, then **Done**.

You should see the ACRA banner across the top of the form, uncropped. Forms
also picks a colour out of the image — if it lands on something ugly, change it
under **Theme colour** in the same panel.

## 3. Check it before sending

Open the respondent link in a private window and pick **Graphic Designer**. You
should get Functional Suitability and Interaction Capability only, then go
straight to submit — no Performance, Reliability or Security pages.

That one test catches the mistake that matters: a branch falling through into
another group's questions.

## Structure

| Group | Sections answered | Statements |
|---|---|---|
| IT Expert | Functional Suitability, Performance Efficiency, Interaction Capability, Reliability, Security | 25 |
| Licensed Optometrist | Functional Suitability, Performance Efficiency, Interaction Capability | 15 |
| Graphic Designer | Functional Suitability, Interaction Capability | 10 |
| Person with Deutan-type CVD | Interaction Capability, Reliability | 10 |

Each block is a **grid** question: five statements as rows, 1 to 4 as columns.
That matches the printed table and exports one spreadsheet column per
statement, which is what you need to compute weighted means.
