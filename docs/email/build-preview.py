"""Fills the Supabase variables with sample values so both emails can be opened
in a browser. Nothing here ships -- it exists so you can look before you paste.

Run:  python docs/email/build-preview.py
"""
import pathlib

HERE = pathlib.Path(__file__).parent
# The templates live with the Supabase config now -- one copy, pushed by the CLI.
TPL = HERE.parent.parent / "supabase" / "templates"
SAMPLE = {
    "{{ .ConfirmationURL }}": "https://acra.example.com/auth/v1/verify?token=SAMPLE-TOKEN-NOT-REAL&type=signup",
    "{{ .SiteURL }}": "https://acra.example.com",
    "{{ .Email }}": "you@example.com",
}

def fill(name):
    html = (TPL / name).read_text(encoding="utf-8")
    for k, v in SAMPLE.items():
        html = html.replace(k, v)
    return html

parts = []
for name, label in [("confirm-signup.html", "Confirm signup"),
                    ("reset-password.html", "Reset password")]:
    parts.append(
        f'<h2 style="font:600 15px system-ui;color:#0f172a;margin:34px 0 10px;">'
        f'{label} &nbsp;<span style="color:#94a3b8;font-weight:400;">{name}</span></h2>'
        + fill(name)
    )

out = (
    '<meta charset="utf-8"><title>ACRA email preview</title>'
    '<body style="margin:0;padding:24px;background:#dfe6ea;">'
    '<p style="font:400 13px system-ui;color:#475569;max-width:620px;margin:0 auto 8px;">'
    'Preview only. The links are fake — Supabase fills in the real ones when it sends.</p>'
    + "".join(parts)
    + "</body>"
)
(HERE / "preview.html").write_text(out, encoding="utf-8")
print("wrote", HERE / "preview.html")
