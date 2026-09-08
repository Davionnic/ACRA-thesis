# Auth emails and auth settings

Both email templates and the auth settings behind them are **files now**, not
dashboard clicks. They live in:

```
supabase/config.toml                     the settings
supabase/templates/confirm-signup.html   the sign-up email
supabase/templates/reset-password.html   the reset email
```

`supabase config push` sends them to the live project. Don't edit these in the
dashboard any more — the next push overwrites whatever you typed there.

## Why the templates look like 1999 HTML

Tables everywhere, every style written inline. That is on purpose. Outlook on
Windows renders email with **Microsoft Word's** engine, which ignores flexbox
and grid and throws away padding on a link — which is why the button's padding
sits on the table cell behind the link. Gmail separately deletes `<style>`
blocks, so nothing can live in a stylesheet.

`{{ .ConfirmationURL }}`, `{{ .Email }}` and `{{ .SiteURL }}` are **Supabase
variables, not placeholders to fill in**. Supabase swaps them at send time.
Leave the spaces inside the braces exactly as written.

## Look at them without sending

```bash
python docs/email/build-preview.py
start docs/email/preview.html
```

Fills the variables with fake values and opens both emails side by side. Costs
nothing, unlimited tries.

## Push the config

One-time setup — the CLI needs a token to talk to your project:

1. Open **https://supabase.com/dashboard/account/tokens**.
2. Click **Generate new token**, name it `cli`, copy it. You only get to see it
   once.
3. In your terminal:

```bash
export SUPABASE_ACCESS_TOKEN=sbp_your_token_here      # Git Bash
# PowerShell: $env:SUPABASE_ACCESS_TOKEN = "sbp_..."
```

Then, every time:

```bash
npx supabase config diff --project-ref tfmfdbztbsrqcbkajpwl   # look first
npx supabase config push --project-ref tfmfdbztbsrqcbkajpwl   # then send
```

**Always run `diff` first.** `push` only touches settings the file declares, but
it overwrites those without asking when there is no terminal to prompt. That is
how people flatten a working hosted setting by accident.

## What the config declares, and why

| Setting | Value | Why |
|---|---|---|
| `enable_confirmations` | `true` | **The reason no sign-up email arrived.** With it off, Supabase creates the account instantly and has nothing to confirm, so it sends nothing. Reset worked because reset always has something to send. |
| `minimum_password_length` | `8` | The project was set to 6. |
| `password_requirements` | `lower_upper_letters_digits` | The project had "No required characters", so the API accepted passwords the sign-up form would have rejected. |
| `secure_email_change_enabled` | `true` | Confirms a change of address on the old address too, so a stolen session cannot move the account away permanently. |

Deliberately **not** declared: `site_url` and `additional_redirect_urls`. The
real production URL is still unconfirmed — the repo disagrees with itself — and
a wrong value there sends every auth link to a dead address.

## Testing

Gmail ignores everything after a `+`, so `you+t1@gmail.com` lands in your normal
inbox but Supabase sees a brand-new person. Unlimited fresh sign-ups, one
mailbox. Use `+t2`, `+t3` and so on.

Reset password needs an address that **already has an account** — a fresh `+tag`
gets nothing, correctly.

Where to look when something is quiet:

- **Supabase → Logs → Auth Logs.** A sign-up with no mail event after it means
  confirmations are off. No sign-up event at all means the address already
  existed.
- **Brevo → Transactional → Logs.** Every send, with a preview of exactly what
  went out.

Trap: your SMTP config has **Minimum interval per user: 60**, so two emails to
the same address inside a minute drop the second silently.

---

## If a link in the email dies (`sendibt2.com` timing out)

Happened on 2026-09-08 with the reset link. The URL in the email was not ours
at all — it started `https://bcaccehd.r.af.d.sendibt2.com/tr/cl/...`.

`sendib` is Sendinblue, Brevo's old name. Brevo **rewrites every link in every
email it sends** so it can count clicks: the real Supabase link is buried inside
that wrapper, and the browser has to fetch Brevo's tracker first, which then
redirects. Think of posting a letter and having the courier open it, stamp it,
and re-post it — fine until the courier is unreachable.

Two ways that breaks:

1. **Ad and tracker blockers eat the wrapper.** Opera ships one on by default
   and `sendibt2.com` is a known tracking domain, so the browser simply cannot
   reach it — "took too long to respond". The link itself was never the problem.
2. **Supabase warns about it.** Their email-templates page says external email
   tracking "can overwrite template links". Auth links are single-use, so a
   tracker that pre-fetches one can burn the token before the person clicks.

### What you cannot do

Turn Brevo's click tracking off for SMTP mail. Their own community threads say
there is no toggle for transactional email and they will not add one — they
argue link tracking is how they police fraudulent sending. **Settings →
Automations → Transactional emails → Tracking → Anonymous email tracking → Yes**
only stops them tying clicks to a person; the wrapper URL stays.

### What actually fixes it

An SMTP provider that does not rewrite links. Resend is the usual pick for
Supabase — 100 emails a day free, well past the 2/hour you were escaping.

Dashboard path: **Project Settings → Authentication → SMTP Settings**, swap host,
port, username and password, press **Save changes**.

Trap: the sender address must be on a domain you have verified with the new
provider. `martinezjandrei8425@gmail.com` will not verify — Gmail will not let
another service sign as you.

### Meanwhile

Click the link in **Chrome or Edge**, not Opera. If it works there, the
diagnosis above is confirmed and the email itself is fine.
