// Builds the ACRA user manual .docx.
// Run from the repo root so the figure paths resolve.
const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  ImageRun, PageBreak, PageOrientation, Header, Footer, PageNumber,
  TableOfContents, LevelFormat, convertInchesToTwip,
} = require('docx')

const FONT = 'Times New Roman'
const FIG_W = 576          // 6 inches at 96 dpi, the full text width
const FIG_H = 360          // every screenshot is 1440x900, so 1.6:1

// --- small helpers -------------------------------------------------------

function p(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align,
    spacing: { after: opts.after === undefined ? 160 : opts.after, line: opts.line || 276 },
    indent: opts.indent,
    children: [new TextRun({
      text,
      bold: opts.bold,
      italics: opts.italics,
      size: opts.size || 24,       // half-points, so 24 = 12pt
      font: FONT,
      color: opts.color,
    })],
  })
}

function h1(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: 360, after: 200 },
    children: [new TextRun({ text, bold: true, size: 32, font: FONT, color: '1A3A5C' })],
  })
}

function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: 280, after: 140 },
    children: [new TextRun({ text, bold: true, size: 26, font: FONT, color: '1A3A5C' })],
  })
}

// Numbered step inside a procedure.
function step(n, text) {
  return new Paragraph({
    spacing: { after: 120, line: 276 },
    indent: { left: convertInchesToTwip(0.35), hanging: convertInchesToTwip(0.25) },
    children: [
      new TextRun({ text: `${n}.`, bold: true, size: 24, font: FONT }),
      new TextRun({ text: `\u0009${text}`, size: 24, font: FONT }),
    ],
  })
}

function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'acra-bullets', level: 0 },
    spacing: { after: 100, line: 276 },
    children: [new TextRun({ text, size: 24, font: FONT })],
  })
}

let figureNo = 0

function figure(file, caption) {
  figureNo += 1
  const kids = []
  if (fs.existsSync(file)) {
    kids.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 80 },
      children: [new ImageRun({
        data: fs.readFileSync(file),
        type: 'png',
        transformation: { width: FIG_W, height: FIG_H },
      })],
    }))
  } else {
    // Placeholder box so the figure numbering stays correct until the
    // screenshot is taken. See Appendix A for the capture list.
    kids.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: 200, after: 80 },
      border: {
        top:    { style: BorderStyle.DASHED, size: 6, color: '999999', space: 12 },
        bottom: { style: BorderStyle.DASHED, size: 6, color: '999999', space: 12 },
        left:   { style: BorderStyle.DASHED, size: 6, color: '999999', space: 12 },
        right:  { style: BorderStyle.DASHED, size: 6, color: '999999', space: 12 },
      },
      children: [new TextRun({
        text: `[ SCREENSHOT TO BE INSERTED – ${caption} ]`,
        italics: true, size: 22, font: FONT, color: '888888',
      })],
    }))
    kids.push(new Paragraph({ spacing: { after: 120 }, children: [] }))
  }
  kids.push(new Paragraph({
    alignment: AlignmentType.CENTER,
    spacing: { after: 260 },
    children: [new TextRun({
      text: `Figure ${figureNo}. ${caption}`,
      size: 20, font: FONT, italics: true,
    })],
  }))
  return kids
}

// Table builder. columnWidths must sum to the table width, and every cell
// repeats its own width, or Google Docs renders it wrong.
function table(headers, rows, widths) {
  const total = widths.reduce((a, b) => a + b, 0)
  const cell = (text, opts = {}) => new TableCell({
    width: { size: opts.w, type: WidthType.DXA },
    shading: opts.head
      ? { type: ShadingType.CLEAR, fill: 'E8EEF4', color: 'auto' }
      : undefined,
    margins: { top: 80, bottom: 80, left: 120, right: 120 },
    children: [new Paragraph({
      spacing: { after: 0, line: 252 },
      children: [new TextRun({ text, bold: opts.head, size: 21, font: FONT })],
    })],
  })
  return new Table({
    width: { size: total, type: WidthType.DXA },
    columnWidths: widths,
    rows: [
      new TableRow({
        tableHeader: true,
        children: headers.map((h, i) => cell(h, { head: true, w: widths[i] })),
      }),
      ...rows.map(r => new TableRow({
        children: r.map((c, i) => cell(c, { w: widths[i] })),
      })),
    ],
  })
}

const FIG = 'docs/manual/figures'
const gap = (n = 1) => Array.from({ length: n }, () => p('', { after: 0 }))

// --- cover ---------------------------------------------------------------

const cover = [
  ...gap(4),
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 120 },
    children: [new TextRun({ text: 'ACRA', bold: true, size: 72, font: FONT, color: '1A3A5C' })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 420 },
    children: [new TextRun({ text: 'Adaptive Color Re-Encoding', size: 28, font: FONT, color: '444444' })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 160 },
    border: { top: { style: BorderStyle.SINGLE, size: 8, color: '1A3A5C', space: 10 } },
    children: [new TextRun({ text: 'USER MANUAL', bold: true, size: 44, font: FONT })],
  }),
  new Paragraph({
    alignment: AlignmentType.CENTER, spacing: { after: 600 },
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: '1A3A5C', space: 10 } },
    children: [new TextRun({ text: 'Version 1.0', size: 24, font: FONT, color: '444444' })],
  }),
  p('A web application that detects red and green colour conflicts in images and re-encodes them so they stay readable for people with deutan-type colour vision deficiency.',
    { align: AlignmentType.CENTER, italics: true, size: 22 }),
  ...gap(3),
  p('Our Lady of Fatima University', { align: AlignmentType.CENTER, bold: true }),
  p('College of Computer Studies', { align: AlignmentType.CENTER }),
  ...gap(2),
  p('Dave Andrei Gallo', { align: AlignmentType.CENTER, after: 60 }),
  p('John Andrei Martinez', { align: AlignmentType.CENTER, after: 60 }),
  p('Karylle G. Torres', { align: AlignmentType.CENTER, after: 60 }),
  p('Mary Rose Balcarse', { align: AlignmentType.CENTER, after: 60 }),
  ...gap(2),
  p('October 2026', { align: AlignmentType.CENTER }),
  new Paragraph({ children: [new PageBreak()] }),
]

// --- front matter --------------------------------------------------------

const front = [
  h1('Document Control'),
  table(
    ['Version', 'Date', 'Prepared by', 'Summary of changes'],
    [['1.0', 'October 2026', 'ACRA research team', 'First release of the user manual.']],
    [1100, 1500, 2100, 4620],
  ),
  ...gap(2),

  h1('Contents'),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-2' }),
  p('', { after: 0 }),
  p('This page is a field. In Microsoft Word, right-click it and choose Update Field, then Update entire table, so the page numbers match the printed copy.',
    { italics: true, size: 20, color: '666666' }),
  new Paragraph({ children: [new PageBreak()] }),

  h1('How to Read This Manual'),
  p('Numbered steps are actions you take, one action per step. Words in bold are exactly what you will see on screen, so "click Sign in" means find the button labelled Sign in.'),
  p('Every picture is numbered, for example Figure 1, and is referred to by that number in the text.'),
  p('A note in square brackets marks something a reader of this draft still has to supply. None should remain in the final copy.'),
  new Paragraph({ children: [new PageBreak()] }),
]

// --- chapters ------------------------------------------------------------

const body = [
  h1('1  Introduction'),

  h2('1.1  What ACRA does'),
  p('Some people cannot tell red and green apart. When a poster, a map or a safety sign relies on those two colours to carry meaning, the meaning is lost for them.'),
  p('ACRA looks at an image, finds the places where red and green sit close enough together to be confused, and changes those colours so they stay apart. The rest of the picture is left alone.'),

  h2('1.2  Who this manual is for'),
  p('Anyone using the ACRA web application. No programming knowledge is assumed. You need a web browser and an internet connection, nothing else.'),

  h2('1.3  What ACRA is not'),
  p('ACRA is not a medical device. It does not diagnose colour vision deficiency and it is not a substitute for an eye examination by a licensed optometrist. This statement appears in the application itself, at the foot of every page.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('2  System Requirements'),
  p('ACRA runs in the browser. Nothing is installed on your computer or phone.'),
  table(
    ['Item', 'Requirement'],
    [
      ['Web browser', 'Google Chrome, Microsoft Edge, Mozilla Firefox or Safari, kept up to date'],
      ['Internet', 'A working connection. Images are processed on a server, not on your device.'],
      ['Device', 'Desktop, laptop, tablet or phone. The screen layout adjusts to the width.'],
      ['Account', 'A valid email address you can open, to confirm your account'],
      ['Images', 'Common picture files such as JPEG and PNG'],
      ['Address', 'https://acra-sandy.vercel.app'],
    ],
    [2400, 6920],
  ),
  ...gap(1),
  p('[TO CONFIRM: the maximum file size and the full list of accepted file types, taken from the upload screen.]',
    { italics: true, color: '888888', size: 21 }),
  new Paragraph({ children: [new PageBreak()] }),

  h1('3  Creating an Account'),
  p('You need an account before you can correct any images. Creating one takes about a minute.'),
  ...figure(`${FIG}/fig-02-register.png`, 'The Create account screen'),
  step(1, 'Open https://acra-sandy.vercel.app in your browser.'),
  step(2, 'At the bottom of the sign-in card, click Register.'),
  step(3, 'Type your email address in the Email box.'),
  step(4, 'Type a password in the Password box.'),
  step(5, 'Type the same password again in Confirm password.'),
  step(6, 'Tick the box agreeing to the Terms of Use and the Privacy Policy.'),
  step(7, 'Click Create account.'),
  ...gap(1),

  h2('3.1  Password rules'),
  p('The screen lists the rules under the password box and ticks each one as you satisfy it. A password must have:'),
  bullet('At least 8 characters'),
  bullet('A lowercase letter'),
  bullet('An uppercase letter'),
  bullet('A number'),

  h2('3.2  Confirming your email address'),
  p('After you click Create account, ACRA sends a message to the address you gave. Open that message and click the link inside it. Only then is the account usable.'),
  p('If the message has not arrived after a few minutes, look in your spam or junk folder. The sender is the ACRA research team.'),
  p('The confirmation link can be used once. If you open it a second time it will say the link has expired, which is normal and means the first use already worked.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('4  Signing In'),
  ...figure(`${FIG}/fig-01-login.png`, 'The Sign in screen'),
  step(1, 'Open https://acra-sandy.vercel.app in your browser.'),
  step(2, 'Type your email address in the Email box.'),
  step(3, 'Type your password in the Password box.'),
  step(4, 'Click Sign in.'),
  ...gap(1),
  p('To check what you typed, click the eye icon at the right of the password box. It shows the password until you click it again.'),
  p('You may instead click Continue with Google and sign in with a Google account. If you do, you do not set a password with ACRA at all, and section 5 does not apply to you.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('5  Resetting a Forgotten Password'),
  ...figure(`${FIG}/fig-03-forgot-password.png`, 'The password reset screen'),
  step(1, 'On the sign-in screen, click Forgot password?'),
  step(2, 'Type the email address of your account.'),
  step(3, 'Submit the form, then open the message ACRA sends you.'),
  step(4, 'Click the link in that message. It opens a page where you set a new password.'),
  step(5, 'Type the new password, then confirm it. You are signed in once it is saved.'),
  ...gap(1),
  p('The reset link, like the confirmation link, works once.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('6  Correcting a Single Image'),
  p('The dashboard is where most of the work happens. You give it one image and it gives you back a corrected version alongside the original.'),
  ...figure(`${FIG}/fig-04-dashboard.png`, 'The dashboard, before an image is uploaded'),
  step(1, 'Sign in. You arrive at the dashboard.'),
  step(2, 'Upload the image you want corrected.'),
  step(3, 'Check the CVD settings described in section 7. The defaults suit most people.'),
  step(4, 'Start the analysis and wait. Larger images take longer.'),
  step(5, 'Compare the Original and Corrected views when it finishes.'),
  ...gap(1),
  p('[TO CONFIRM: the exact wording of the upload control and the button that starts the analysis.]',
    { italics: true, color: '888888', size: 21 }),
  p('Two keyboard shortcuts are built in: press N to upload a different image, and R to run the analysis again on the current one.'),
  p('Under the result, Recent Analyses lists what you have run in the last 24 hours. Before you have run anything it reads "No analyses yet".'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('7  Colour Vision Settings'),
  p('Two controls decide how strongly ACRA corrects an image. They sit together under the heading CVD Type.'),
  ...figure(`${FIG}/fig-05-cvd-controls.png`, 'The CVD Type and Severity controls'),

  h2('7.1  CVD Type'),
  p('Choose one of two:'),
  bullet('Deuteranomaly – reduced green sensitivity. The more common of the two, and the default.'),
  bullet('Deuteranopia – no green sensitivity at all.'),
  p('These are not two separate conditions in the software. They are the two ends of one dial. Choosing Deuteranopia fixes the severity at its maximum, 1.0, because that is what the word means.'),

  h2('7.2  Severity'),
  p('Severity runs from 0 to 1 and says how strong the deficiency is. It only applies when you have chosen Deuteranomaly. The default is 0.8, which represents a pronounced but not total loss of green sensitivity.'),
  p('Raise it to correct more aggressively. Lower it if the corrected image looks further from the original than you want.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('8  Reading the Results'),
  p('ACRA does not only recolour the picture. It reports how far apart it managed to push the colours that were being confused.'),
  ...figure(`${FIG}/fig-06-results.png`, 'The Analysis Results and Quality Metrics panels'),
  p('Two panels appear beside the image:'),
  bullet('Analysis Results – what was found in the image and what was changed.'),
  bullet('Quality Metrics – numbers describing how well the correction worked.'),
  ...gap(1),
  p('[TO CONFIRM: the exact metric names shown on screen, and a plain-language line for each, written after looking at a real result.]',
    { italics: true, color: '888888', size: 21 }),
  new Paragraph({ children: [new PageBreak()] }),

  h1('9  Correcting Several Images at Once'),
  p('If you have many images, the bulk page processes them one after another without you waiting at each one.'),
  ...figure(`${FIG}/fig-07-bulk.png`, 'The bulk processing queue'),
  p('The page shows a Processing queue with each image’s progress, and a Metric summary across the whole batch. Each finished item can be viewed as Original or Corrected.'),
  p('[TO CONFIRM: how many images may be queued at once, and whether you may leave the page while it runs.]',
    { italics: true, color: '888888', size: 21 }),
  new Paragraph({ children: [new PageBreak()] }),

  h1('10  Your Past Work'),
  p('Everything you have processed is kept under your account, so you do not have to re-upload an image to look at its result again.'),
  ...figure(`${FIG}/fig-08-history.png`, 'The history page'),
  p('[TO CONFIRM: how long results are kept, and whether a result can be deleted by the user.]',
    { italics: true, color: '888888', size: 21 }),
  new Paragraph({ children: [new PageBreak()] }),

  h1('11  Trying ACRA Without Your Own Images'),
  p('The demo page carries prepared images so you can see what ACRA does before uploading anything of your own. It is the quickest way to show someone else how the tool behaves.'),
  ...figure(`${FIG}/fig-09-demo.png`, 'The demo page'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('12  Account Settings'),
  p('The account page is where you change your password and manage your account.'),
  ...figure(`${FIG}/fig-10-account.png`, 'The account settings page'),
  p('To change your password you may be asked for the current one as well as the new one. That is deliberate: it stops someone who finds your screen unlocked from locking you out.'),
  new Paragraph({ children: [new PageBreak()] }),

  h1('13  Troubleshooting'),
  table(
    ['What you see', 'What it means', 'What to do'],
    [
      ['The confirmation email has not arrived.',
       'It can take a few minutes, or it landed in spam.',
       'Check your spam or junk folder. If it is still missing after ten minutes, ask the research team to re-send it.'],
      ['The confirmation link says it has expired.',
       'The link works once and has already been used.',
       'Try signing in. If that works, the account is confirmed and nothing is wrong.'],
      ['"User already registered".',
       'An account with that email exists.',
       'Sign in instead, or use Forgot password? if you cannot remember the password.'],
      ['Sign in is refused.',
       'The email or the password is wrong, or the account was never confirmed.',
       'Check for typing mistakes, then confirm your email if you have not. Use Forgot password? as a last resort.'],
      ['The password will not save.',
       'It does not meet all four rules.',
       'Read the list under the box. Each rule is ticked as you satisfy it.'],
      ['The analysis is taking a long time.',
       'Large images take longer, and the server handles one job at a time.',
       'Wait. Avoid starting the same job twice, which only adds to the queue.'],
      ['The corrected image looks almost unchanged.',
       'ACRA found little or no red-green conflict, so there was little to correct.',
       'This is a valid result. Check the Analysis Results panel, which says what was found.'],
      ['The corrected image looks too different.',
       'The severity is set higher than you need.',
       'Lower the Severity slider and run it again with R.'],
    ],
    [2400, 3000, 3920],
  ),
  new Paragraph({ children: [new PageBreak()] }),

  h1('14  Glossary'),
  table(
    ['Term', 'Meaning'],
    [
      ['Colour vision deficiency (CVD)', 'A condition where some colours cannot be told apart. Often called colour blindness, although most people with it do see colour.'],
      ['Deutan', 'The family of colour vision deficiency involving the green-sensitive cells in the eye. ACRA is built for this family.'],
      ['Deuteranomaly', 'Reduced sensitivity to green. The more common deutan type.'],
      ['Deuteranopia', 'No green sensitivity at all.'],
      ['Severity', 'How strong the deficiency is, from 0 to 1. ACRA uses it to decide how hard to correct.'],
      ['Colour conflict', 'Two colours in the same image that a person with CVD would struggle to tell apart.'],
      ['Re-encoding', 'Changing the conflicting colours so they stay distinguishable, while leaving the rest of the image alone.'],
      ['Simulation', 'A preview showing roughly how an image looks to someone with the deficiency.'],
    ],
    [2600, 6720],
  ),
  new Paragraph({ children: [new PageBreak()] }),

  h1('Appendix A  Screenshots Still Needed'),
  p('Figures 1 to 3 are real captures of the live application. The remaining figures are placeholders, because the screens behind them require a signed-in account.'),
  p('Capture each at a browser window 1440 pixels wide, in light mode, with no bookmarks bar and no personal email address visible. Save them into the folder below using exactly these file names, and the placeholders will be replaced when the document is rebuilt.'),
  ...gap(1),
  p('Folder: docs/manual/figures/', { bold: true }),
  ...gap(1),
  table(
    ['Figure', 'File name', 'Screen to capture'],
    [
      ['4',  'fig-04-dashboard.png',    'The dashboard before any image is uploaded'],
      ['5',  'fig-05-cvd-controls.png', 'The CVD Type and Severity controls, close-up'],
      ['6',  'fig-06-results.png',      'A finished analysis with both result panels visible'],
      ['7',  'fig-07-bulk.png',         'The bulk page with several images in the queue'],
      ['8',  'fig-08-history.png',      'The history page with a few past results'],
      ['9',  'fig-09-demo.png',         'The demo page'],
      ['10', 'fig-10-account.png',      'The account settings page'],
    ],
    [900, 3200, 5220],
  ),
  ...gap(2),
  p('Every note in square brackets elsewhere in this manual marks a fact that has to be checked against the running application before this document is final.',
    { italics: true, size: 21, color: '666666' }),
]

// --- document ------------------------------------------------------------

const doc = new Document({
  creator: 'ACRA research team',
  title: 'ACRA User Manual',
  description: 'User manual for the ACRA Adaptive Color Re-Encoding web application',
  numbering: {
    config: [{
      reference: 'acra-bullets',
      levels: [{
        level: 0,
        format: LevelFormat.BULLET,
        text: '•',
        alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: convertInchesToTwip(0.45), hanging: convertInchesToTwip(0.2) } } },
      }],
    }],
  },
  styles: {
    default: { document: { run: { font: FONT, size: 24 } } },
  },
  sections: [
    // Cover: no header or footer.
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 2160 },
        },
      },
      children: cover,
    },
    // Everything else, with running header and page numbers.
    {
      properties: {
        page: {
          size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
          margin: { top: 1440, right: 1440, bottom: 1440, left: 2160 },
        },
      },
      headers: {
        default: new Header({
          children: [new Paragraph({
            spacing: { after: 0 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: 'BBBBBB', space: 6 } },
            children: [new TextRun({ text: 'ACRA User Manual   ·   Version 1.0', size: 18, font: FONT, color: '666666' })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            spacing: { before: 0 },
            children: [new TextRun({ children: ['Page ', PageNumber.CURRENT, ' of ', PageNumber.TOTAL_PAGES], size: 18, font: FONT, color: '666666' })],
          })],
        }),
      },
      children: [...front, ...body],
    },
  ],
})

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync('docs/manual/ACRA_User_Manual.docx', buf)
  console.log('written docs/manual/ACRA_User_Manual.docx', buf.length, 'bytes')
})
