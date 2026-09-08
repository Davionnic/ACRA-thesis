# Swapping the Supabase auth emails

Two files here replace the stock Supabase wording. They are plain HTML with
inline styles, because Gmail and Outlook throw away `<style>` blocks.

- `confirm-signup.html` → the **Confirm signup** template
- `reset-password.html` → the **Reset password** template

`{{ .ConfirmationURL }}` is a Supabase variable, not a placeholder to fill in.
Supabase replaces it with the real one-time link at send time. Leave it exactly
as written — a typo there sends people a dead link.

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

The built-in Supabase mailer allows **2 emails per hour for the whole project**,
not per user. Testing this twice will silently eat the quota and the third
sign-up gets nothing — with no error in the UI. If it goes quiet, that is why;
wait an hour, or wire up a real SMTP provider under
**Project Settings → Authentication → SMTP Settings**.

## Verify it worked

Sign up with an address you can read, then check what actually left:

```
Authentication → Logs   (filter for the address)
```

A `200` on the mail send plus the styled email in your inbox is the proof. The
old stock template says "Follow this link to confirm your user" — if you still
see that sentence, the paste did not save.
