# Swapping the Supabase auth emails

**Cost: nothing.** Editing templates is on every Supabase plan, Free included.
What the free tier limits is *sending* — see the trap at the bottom.

Two files here replace the stock Supabase wording. Both are built out of
`<table>` tags with every style written inline. That looks like 1999 HTML on
purpose: Outlook on Windows renders email with **Microsoft Word's** engine,
which ignores flexbox and grid and drops padding on links, and Gmail strips
`<style>` blocks. Tables and inline styles are the one thing every client
agrees on.

- `confirm-signup.html` → the **Confirm signup** template
- `reset-password.html` → the **Reset password** template

## Look before you paste

```bash
python docs/email/build-preview.py
```

That fills the variables with fake values and writes `preview.html`. Open it in
a browser to see both emails side by side. It is a preview only — nothing in it
is sent.

## The variables

Three appear in these templates, and they are **Supabase variables, not
placeholders to fill in**. Supabase swaps them at send time, so leave the
spaces inside the braces exactly as written — a typo sends people a dead link.

| Variable | Becomes |
|---|---|
| `{{ .ConfirmationURL }}` | The real one-time link |
| `{{ .Email }}` | The address the mail went to |
| `{{ .SiteURL }}` | Your project's Site URL, from **Authentication → URL Configuration** |

`{{ .SiteURL }}` is why the footer links to `/privacy` and `/terms` work without
anybody hardcoding a domain. If those links come out broken, the Site URL in the
dashboard is wrong — fix it there, not here.

## Steps (Supabase dashboard, checked 2026-09-08)

1. Open **https://supabase.com/dashboard** and pick the ACRA project.
2. Left sidebar → **Authentication**.
3. Under it, click **Emails** (older projects label this **Email Templates**).
4. Select the **Confirm signup** tab.
5. Set **Subject heading** to: `Confirm your ACRA account`
6. Clear the **Message body** box and paste all of `confirm-signup.html`.
   You should see the preview pane on the right redraw with the coloured bar
   across the top and a blue **Confirm my email** button.
7. Click **Save changes**. A green toast confirms it.
8. Repeat 4–7 on the **Reset password** tab, with subject
   `Reset your ACRA password` and the contents of `reset-password.html`.

## The trap

The built-in Supabase mailer sends **2 emails per hour for the whole project**,
not per user. Supabase's own rate-limit docs (read 2026-09-08) say it applies to
`/auth/v1/signup`, `/auth/v1/recover` and `/auth/v1/user`, and that "you can only
change this with a custom SMTP setup."

So: testing this twice eats the quota, and the third sign-up gets nothing with
no error anywhere in the UI. If it goes quiet, that is why. Wait an hour, or
plug in a real sender under **Project Settings → Authentication → SMTP
Settings** — Resend and Brevo both have free tiers well past 2/hour.

Before a live demo, send yourself one of each the day before. Do not burn the
quota an hour beforehand.

## Verify it worked

Sign up with an address you can read, then check what actually left:

```
Authentication → Logs   (filter for the address)
```

A `200` on the mail send plus the styled email in your inbox is the proof. The
old stock template says "Follow this link to confirm your user" — if you still
see that sentence, the paste did not save.

---

## If a link in the email dies (`sendibt2.com` timing out)

Happened on 2026-09-08 with the reset link. The URL in the email was not ours
at all — it started `https://bcaccehd.r.af.d.sendibt2.com/tr/cl/...`.

`sendib` is Sendinblue, Brevo's old name. Brevo **rewrites every link in every
email it sends** so it can count clicks: the real Supabase link is buried inside
that wrapper, and the recipient's browser has to fetch Brevo's tracker first,
which then redirects. Think of it as posting a letter and having the courier
open it, stamp it, and re-post it — fine until the courier is unreachable.

Two ways that breaks:

1. **Ad and tracker blockers eat the wrapper.** Opera ships one on by default,
   and `sendibt2.com` is a known tracking domain. The browser cannot reach it,
   so you get "took too long to respond" — the link itself was never the
   problem. uBlock Origin and most DNS blockers do the same thing.
2. **Supabase's own docs warn about it.** The email-templates page says email
   tracking from external providers "can overwrite template links" and
   recommends disabling it. Auth links are single-use, so a tracker that
   pre-fetches them can burn the token before the person clicks.

### What you cannot do

Turn Brevo's click tracking off for SMTP mail. Brevo's own community threads say
there is no toggle for transactional email and they will not add one — they
argue link tracking is how they police fraudulent sending. **Settings →
Automations → Transactional emails → Tracking → Anonymous email tracking → Yes**
only stops them tying clicks to a person; the wrapper URL stays.

### What actually fixes it

Move to an SMTP provider that does not rewrite links. Resend is the usual pick
for Supabase — 100 emails a day free, well past the 2/hour you were escaping —
and it does not wrap links unless you ask it to.

In the Supabase dashboard: **Project Settings → Authentication → SMTP Settings**,
swap the four fields (host, port, username, password) for the new provider's,
leave **Sender email address** and **Sender name** as they are, and press
**Save changes**.

Trap: the sender address has to be on a domain you have verified with the new
provider, or mail is silently rejected. `martinezjandrei8425@gmail.com` will not
verify — Gmail will not let another service sign as you.

### Meanwhile, to test the current setup

Open the link in a browser with no blocker (Chrome guest window, or Edge), or
paste it into a private window. If it works there, the diagnosis above is
confirmed and the email itself is fine.
