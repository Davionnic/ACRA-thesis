// Builds the ACRA user manual .docx.
//
// The page setup and every type size below come from the formatting
// specification in Software-Manual-Templates.pdf, chapter 5 ("Formatting
// Specifications and Styles"). Only the specification is used. None of that
// document's text, front matter or branding is reproduced, because it belongs
// to the Electric Power Research Institute.
//
// Two deliberate departures from that spec, both noted in docs/manual/README.md:
//   - Helvetica is written as Arial, which is metrically identical and is the
//     font Windows substitutes anyway. Helvetica is not installed on Windows.
//   - Page numbers run straight through instead of restarting per chapter
//     (1-1, 5-3). This manual is bound inside a thesis that has its own page
//     numbering, and two schemes in one volume is worse than one.
//
// Run from the repo root so the figure paths resolve.
const fs = require('fs')
const {
  Document, Packer, Paragraph, TextRun, HeadingLevel, AlignmentType,
  Table, TableRow, TableCell, WidthType, ShadingType, BorderStyle,
  ImageRun, PageBreak, PageOrientation, Header, Footer, PageNumber,
  TableOfContents, LevelFormat, convertInchesToTwip,
} = require('docx')

// Spec: "only the PostScript fonts Helvetica and Times should be used".
const SANS  = 'Arial'              // stands in for Helvetica
const SERIF = 'Times New Roman'    // stands in for Times

// docx sizes are half-points, so 24 = 12pt.
const PT = n => n * 2
// Spacing values are twentieths of a point, so 6pt = 120.
const SP = n => n * 20

const FIG_W = 624          // 6.5 inches at 96 dpi: the text width the spec gives
const FIG_H = 390          // every screenshot is 1440x900, so 1.6:1

// --- paragraph helpers, one per template style ---------------------------

// Body Text: Times 12pt, single, 6pt before, 6pt after, left.
function body(text, opts = {}) {
  return new Paragraph({
    alignment: opts.align,
    spacing: { before: SP(6), after: SP(opts.after === undefined ? 6 : opts.after), line: 240 },
    children: [new TextRun({
      text, bold: opts.bold, italics: opts.italics,
      size: PT(opts.pt || 12), font: opts.font || SERIF, color: opts.color,
    })],
  })
}

// Heading 1, Chapter: Helvetica Bold 18pt, 12pt before, 7pt after, left, ALL CAPS.
function chapter(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_1,
    spacing: { before: SP(12), after: SP(7), line: 240 },
    children: [new TextRun({ text: text.toUpperCase(), bold: true, size: PT(18), font: SANS })],
  })
}

// Heading 2: Helvetica Bold 12pt, 12pt before, 6pt after, keep with next.
function h2(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_2,
    spacing: { before: SP(12), after: SP(6), line: 240 },
    keepNext: true,
    children: [new TextRun({ text, bold: true, size: PT(12), font: SANS })],
  })
}

// Heading 3: Helvetica Bold Italic 12pt, 6pt before, 6pt after, keep with next.
function h3(text) {
  return new Paragraph({
    heading: HeadingLevel.HEADING_3,
    spacing: { before: SP(6), after: SP(6), line: 240 },
    keepNext: true,
    children: [new TextRun({ text, bold: true, italics: true, size: PT(12), font: SANS })],
  })
}

// Numbered List: Times 12pt, 0.25" left indent, hanging 0.25", 4pt after.
function step(n, text) {
  return new Paragraph({
    spacing: { before: 0, after: SP(4), line: 240 },
    indent: { left: convertInchesToTwip(0.5), hanging: convertInchesToTwip(0.25) },
    children: [
      new TextRun({ text: `${n}.`, size: PT(12), font: SERIF }),
      new TextRun({ text: `\u0009${text}`, size: PT(12), font: SERIF }),
    ],
  })
}

// Bullets: Times 12pt, hanging 0.25", 4pt after.
function bullet(text) {
  return new Paragraph({
    numbering: { reference: 'acra-bullets', level: 0 },
    spacing: { before: 0, after: SP(4), line: 240 },
    children: [new TextRun({ text, size: PT(12), font: SERIF })],
  })
}

// --- figures and tables --------------------------------------------------
//
// Spec: the caption sits BELOW the figure and ABOVE the table, and runs over
// two lines. Line one is the word Figure or Table plus a chapter-sequence
// number. Line two is the title in initial caps.

let chapterNo = 0
let figInChapter = 0
let tabInChapter = 0

function startChapter(title) {
  chapterNo += 1
  figInChapter = 0
  tabInChapter = 0
  return chapter(`${chapterNo}  ${title}`)
}

// Caption, Figure and Table: Helvetica Bold 10pt, 6pt before, 9pt after, left.
function captionLines(label, title, afterPt) {
  return [
    new Paragraph({
      spacing: { before: SP(6), after: 0, line: 240 },
      keepNext: true,
      children: [new TextRun({ text: label, bold: true, size: PT(10), font: SANS })],
    }),
    new Paragraph({
      spacing: { before: 0, after: SP(afterPt), line: 240 },
      keepNext: true,
      children: [new TextRun({ text: title, bold: true, size: PT(10), font: SANS })],
    }),
  ]
}

function figure(file, title) {
  figInChapter += 1
  const label = `Figure ${chapterNo}-${figInChapter}`
  const out = []

  if (fs.existsSync(file)) {
    // EPRI Figure: centred, 14pt before, 7pt after, in line with text.
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: SP(14), after: SP(7), line: 240 },
      keepNext: true,
      children: [new ImageRun({
        data: fs.readFileSync(file),
        type: 'png',
        transformation: { width: FIG_W, height: FIG_H },
      })],
    }))
  } else {
    // Placeholder so the numbering never shifts. Appendix A lists these.
    out.push(new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: SP(14), after: SP(7), line: 240 },
      keepNext: true,
      border: {
        top:    { style: BorderStyle.DASHED, size: 6, color: 'AAAAAA', space: 16 },
        bottom: { style: BorderStyle.DASHED, size: 6, color: 'AAAAAA', space: 16 },
        left:   { style: BorderStyle.DASHED, size: 6, color: 'AAAAAA', space: 16 },
        right:  { style: BorderStyle.DASHED, size: 6, color: 'AAAAAA', space: 16 },
      },
      children: [new TextRun({
        text: `[ screenshot to be inserted: ${title} ]`,
        italics: true, size: PT(10), font: SANS, color: '888888',
      })],
    }))
  }
  out.push(...captionLines(label, title, 12))
  return out
}

// Table caption goes above, then the grid itself. A table in the front matter
// sits before chapter 1 exists, so it carries its title alone: "Table 0-1"
// would be nonsense. Pass noLabel for those.
function dataTable(title, headers, rows, widths, noLabel) {
  let label = null
  if (!noLabel) {
    tabInChapter += 1
    label = `Table ${chapterNo}-${tabInChapter}`
  }
  const total = widths.reduce((a, b) => a + b, 0)

  // EPRI Table Header: Helvetica Bold 10pt centred. EPRI Table Text Left:
  // Helvetica 10pt left. Both 4pt before and after.
  const cell = (text, head, w) => new TableCell({
    width: { size: w, type: WidthType.DXA },
    shading: head ? { type: ShadingType.CLEAR, fill: 'D9D9D9', color: 'auto' } : undefined,
    margins: { top: 60, bottom: 60, left: 110, right: 110 },
    children: [new Paragraph({
      alignment: head ? AlignmentType.CENTER : AlignmentType.LEFT,
      spacing: { before: SP(4), after: SP(4), line: 240 },
      children: [new TextRun({ text, bold: head, size: PT(10), font: SANS })],
    })],
  })

  return [
    ...(label ? captionLines(label, title, 4) : captionLines(title, '', 4)),
    new Table({
      width: { size: total, type: WidthType.DXA },
      columnWidths: widths,
      rows: [
        new TableRow({
          tableHeader: true,
          children: headers.map((h, i) => cell(h, true, widths[i])),
        }),
        ...rows.map(r => new TableRow({
          children: r.map((c, i) => cell(c, false, widths[i])),
        })),
      ],
    }),
    new Paragraph({ spacing: { after: SP(12) }, children: [] }),
  ]
}

const FIG = 'docs/manual/figures'
const brk = () => new Paragraph({ children: [new PageBreak()] })
const gap = (n = 1) => Array.from({ length: n },
  () => new Paragraph({ spacing: { after: 0 }, children: [] }))

// --- cover ---------------------------------------------------------------
// Cover Title: Helvetica Bold 18pt centred. Cover Subtitle: Helvetica 14pt
// centred. Product ID#: Helvetica Bold 12pt centred. Title Page Text:
// Helvetica 12pt centred. Subtitle: Helvetica Italic 12pt centred.

const centre = (text, pt, opts = {}) => new Paragraph({
  alignment: AlignmentType.CENTER,
  spacing: { before: SP(opts.before || 3), after: SP(opts.after === undefined ? 6 : opts.after), line: 240 },
  children: [new TextRun({
    text, bold: opts.bold, italics: opts.italics,
    size: PT(pt), font: opts.font || SANS, color: opts.color,
  })],
})

// The logo is rendered from logo_source.html at 2x, so it holds up in print.
// 4 inches wide at 96 dpi, keeping the 830x340 aspect ratio of the source.
const LOGO = `${FIG}/acra-logo-full.png`
const logoBlock = fs.existsSync(LOGO)
  ? [new Paragraph({
      alignment: AlignmentType.CENTER,
      spacing: { before: SP(64), after: SP(12), line: 240 },
      children: [new ImageRun({
        data: fs.readFileSync(LOGO),
        type: 'png',
        transformation: { width: 384, height: 157 },
      })],
    })]
  : [centre('ACRA', 18, { bold: true, before: 64, after: 6 }),
     centre('Adaptive Color Re-Encoding', 14, { after: 3 })]

const cover = [
  ...gap(5),
  ...logoBlock,
  ...gap(2),
  centre('User Manual', 18, { bold: true, after: 6 }),
  centre('Version 1.0', 12, { bold: true, after: 3 }),
  ...gap(3),
  centre('A web application that finds red and green colour conflicts in images and re-encodes them so they stay readable for people with deutan-type colour vision deficiency.',
    12, { italics: true, after: 12 }),
  ...gap(4),
  centre('Our Lady of Fatima University', 12, { bold: true, after: 3 }),
  centre('College of Computer Studies', 12, { after: 12 }),
  ...gap(1),
  centre('Dave Andrei Gallo', 12, { after: 3 }),
  centre('John Andrei Martinez', 12, { after: 3 }),
  centre('Karylle G. Torres', 12, { after: 3 }),
  centre('Mary Rose Balcarse', 12, { after: 12 }),
  ...gap(2),
  centre('October 2026', 12),
  brk(),
]

// --- front matter --------------------------------------------------------
// Software Description page, the shape the template front matter uses.

const front = [
  chapter('Software Description'),
  body('ACRA is a web application that makes images readable for people who cannot reliably tell red from green.'),

  h2('Description'),
  body('A user uploads an image. ACRA detects the regions where red and green sit close enough together to be confused, then changes those colours so they stay distinguishable, leaving the rest of the picture untouched. It runs entirely in a web browser and there is nothing to install. There is no fee to use it.'),

  h2('Benefits and Value'),
  bullet('Signs, maps and safety materials keep their meaning for readers with deutan-type colour vision deficiency.'),
  bullet('Only the conflicting colours are changed, so the image still looks like itself.'),
  bullet('Images are processed on a server, so an ordinary phone is enough.'),

  h2('Platform Requirements'),
  body('Any current web browser on Windows, macOS, Android or iOS, plus a working internet connection. Supported browsers are Google Chrome, Microsoft Edge, Mozilla Firefox and Safari.'),

  h2('Keywords'),
  body('Colour vision deficiency, deuteranomaly, deuteranopia, accessibility, colour re-encoding, image processing.'),
  brk(),

  chapter('Document Control'),
  ...dataTable('Revision History',
    ['Version', 'Date', 'Prepared By', 'Summary of Changes'],
    [['1.0', 'October 2026', 'ACRA research team', 'First release of the user manual.']],
    [1100, 1600, 2200, 4460], true),
  brk(),

  chapter('Contents'),
  new TableOfContents('Contents', { hyperlink: true, headingStyleRange: '1-3' }),
  ...gap(1),
  body('This page is a field, not typed text. In Microsoft Word, right-click it, choose Update Field, then Update entire table, so the page numbers match the printed copy.',
    { italics: true, pt: 10, font: SANS, color: '666666' }),
  brk(),

  chapter('How To Read This Manual'),
  body('Numbered steps are actions you take, one action per step.'),
  body('Words shown exactly as they appear on screen are written in bold, so "click Sign in" means find the button labelled Sign in.'),
  body('Every picture carries a number such as Figure 3-1, meaning the first figure in chapter 3, and is referred to by that number in the text. Tables are numbered the same way.'),
  body('A note in square brackets marks something that still has to be supplied or checked. None should remain in the final copy.'),
  brk(),
]

// --- chapters ------------------------------------------------------------
// The chapter counter starts here, so Software Description and the other
// front matter above do not consume chapter numbers.

chapterNo = 0

const main = [
  startChapter('Introduction'),

  h2('What ACRA Does'),
  body('Some people cannot tell red and green apart. When a poster, a map or a safety sign uses those two colours to carry meaning, that meaning is lost for them.'),
  body('ACRA looks at an image, finds the places where red and green sit close enough to be confused, and changes those colours so they stay apart. The rest of the picture is left alone.'),

  h2('Who This Manual Is For'),
  body('Anyone using the ACRA web application. No programming knowledge is assumed. You need a web browser and an internet connection, nothing else.'),

  h2('What ACRA Is Not'),
  body('ACRA is not a medical device. It does not diagnose colour vision deficiency and it is not a substitute for an eye examination by a licensed optometrist. This statement appears in the application itself, at the foot of every page.'),
  brk(),

  startChapter('System Requirements'),
  body('ACRA runs in the browser. Nothing is installed on your computer or phone.'),
  ...dataTable('Minimum Requirements',
    ['Item', 'Requirement'],
    [
      ['Web browser', 'Google Chrome, Microsoft Edge, Mozilla Firefox or Safari, kept up to date'],
      ['Internet', 'A working connection. Images are processed on a server, not on your device.'],
      ['Device', 'Desktop, laptop, tablet or phone. The layout adjusts to the screen width.'],
      ['Account', 'A valid email address you can open, to confirm the account'],
      ['Images', 'Common picture files such as JPEG and PNG'],
      ['Address', 'https://acra-sandy.vercel.app'],
    ],
    [2400, 6960]),
  body('[To confirm: the maximum file size and the full list of accepted file types, read off the upload screen.]',
    { italics: true, pt: 10, font: SANS, color: '888888' }),
  brk(),

  startChapter('Creating an Account'),
  body('You need an account before you can correct any images. Creating one takes about a minute.'),
  ...figure(`${FIG}/fig-02-register.png`, 'Create Account Screen'),
  step(1, 'Open https://acra-sandy.vercel.app in your browser.'),
  step(2, 'At the bottom of the sign-in card, click Register.'),
  step(3, 'Type your email address in the Email box.'),
  step(4, 'Type a password in the Password box.'),
  step(5, 'Type the same password again in Confirm password.'),
  step(6, 'Tick the box agreeing to the Terms of Use and the Privacy Policy.'),
  step(7, 'Click Create account.'),

  h2('Password Rules'),
  body('The screen lists the rules under the password box and ticks each one as you satisfy it. A password must have:'),
  bullet('At least 8 characters'),
  bullet('A lowercase letter'),
  bullet('An uppercase letter'),
  bullet('A number'),

  h2('Confirming Your Email Address'),
  body('After you click Create account, ACRA sends a message to the address you gave. Open it and click the link inside. Only then is the account usable.'),
  body('If nothing arrives after a few minutes, look in your spam or junk folder.'),
  body('The confirmation link works once. Opening it a second time reports that the link has expired, which is normal and means the first use already worked.'),
  brk(),

  startChapter('Signing In'),
  ...figure(`${FIG}/fig-01-login.png`, 'Sign In Screen'),
  step(1, 'Open https://acra-sandy.vercel.app in your browser.'),
  step(2, 'Type your email address in the Email box.'),
  step(3, 'Type your password in the Password box.'),
  step(4, 'Click Sign in.'),
  ...gap(1),
  body('To check what you typed, click the eye icon at the right of the password box. It shows the password until you click it again.'),
  body('You may instead click Continue with Google and sign in with a Google account. If you do, you never set a password with ACRA, and chapter 5 does not apply to you.'),
  brk(),

  startChapter('Resetting a Forgotten Password'),
  ...figure(`${FIG}/fig-03-forgot-password.png`, 'Password Reset Screen'),
  step(1, 'On the sign-in screen, click Forgot password?'),
  step(2, 'Type the email address of your account.'),
  step(3, 'Submit the form, then open the message ACRA sends you.'),
  step(4, 'Click the link in that message. It opens a page where you set a new password.'),
  step(5, 'Type the new password, then confirm it. You are signed in once it is saved.'),
  ...gap(1),
  body('The reset link, like the confirmation link, works only once.'),
  brk(),

  startChapter('Correcting a Single Image'),
  body('The dashboard is where most of the work happens. You give it one image and it returns a corrected version alongside the original.'),
  ...figure(`${FIG}/fig-04-dashboard.png`, 'Dashboard Before an Image Is Uploaded'),
  step(1, 'Sign in. You arrive at the dashboard.'),
  step(2, 'Upload the image you want corrected.'),
  step(3, 'Check the colour vision settings described in chapter 7. The defaults suit most people.'),
  step(4, 'Start the analysis and wait. Larger images take longer.'),
  step(5, 'Compare the Original and Corrected views when it finishes.'),
  ...gap(1),
  body('[To confirm: the exact wording of the upload control and of the button that starts the analysis.]',
    { italics: true, pt: 10, font: SANS, color: '888888' }),
  body('Two keyboard shortcuts are built in. Press N to upload a different image, and R to run the analysis again on the current one.'),
  body('Under the result, Recent Analyses lists what you have run in the last 24 hours. Before you have run anything it reads "No analyses yet".'),
  brk(),

  startChapter('Colour Vision Settings'),
  body('Two controls decide how strongly ACRA corrects an image. They sit together under the heading CVD Type.'),
  ...figure(`${FIG}/fig-05-cvd-controls.png`, 'CVD Type and Severity Controls'),

  h2('CVD Type'),
  body('Choose one of two:'),
  bullet('Deuteranomaly, meaning reduced green sensitivity. The more common of the two, and the default.'),
  bullet('Deuteranopia, meaning no green sensitivity at all.'),
  body('These are not two separate conditions in the software. They are the two ends of one dial. Choosing Deuteranopia fixes the severity at its maximum of 1.0, because that is what the word means.'),

  h2('Severity'),
  body('Severity runs from 0 to 1 and says how strong the deficiency is. It applies only when Deuteranomaly is chosen. The default is 0.8, a pronounced but not total loss of green sensitivity.'),
  body('Raise it to correct more strongly. Lower it if the corrected image drifts further from the original than you want.'),
  brk(),

  startChapter('Reading the Results'),
  body('ACRA does not only recolour the picture. It reports how far apart it managed to push the colours that were being confused.'),
  ...figure(`${FIG}/fig-06-results.png`, 'Analysis Results and Quality Metrics Panels'),
  body('Two panels appear beside the image:'),
  bullet('Analysis Results, which says what was found in the image and what was changed.'),
  bullet('Quality Metrics, which gives numbers describing how well the correction worked.'),
  body('[To confirm: the exact metric names shown on screen, and a plain-language line for each, written after looking at a real result.]',
    { italics: true, pt: 10, font: SANS, color: '888888' }),
  brk(),

  startChapter('Correcting Several Images at Once'),
  body('If you have many images, the bulk page processes them one after another without you waiting at each one.'),
  ...figure(`${FIG}/fig-07-bulk.png`, 'Bulk Processing Queue'),
  body('The page shows a Processing queue with each image’s progress, and a Metric summary across the whole batch. Each finished item can be viewed as Original or Corrected.'),
  body('[To confirm: how many images may be queued at once, and whether you may leave the page while it runs.]',
    { italics: true, pt: 10, font: SANS, color: '888888' }),
  brk(),

  startChapter('Your Past Work'),
  body('Everything you have processed is kept under your account, so you do not have to upload an image again to look at its result.'),
  ...figure(`${FIG}/fig-08-history.png`, 'History Page'),
  body('[To confirm: how long results are kept, and whether a result can be deleted by the user.]',
    { italics: true, pt: 10, font: SANS, color: '888888' }),
  brk(),

  startChapter('Trying ACRA Without Your Own Images'),
  body('The demo page carries prepared images, so you can see what ACRA does before uploading anything of your own. It is the quickest way to show someone else how the tool behaves.'),
  ...figure(`${FIG}/fig-09-demo.png`, 'Demo Page'),
  brk(),

  startChapter('Account Settings'),
  body('The account page is where you change your password and manage your account.'),
  ...figure(`${FIG}/fig-10-account.png`, 'Account Settings Page'),
  body('To change your password you may be asked for the current one as well as the new one. That is deliberate: it stops someone who finds your screen unlocked from locking you out of your own account.'),
  brk(),

  startChapter('Troubleshooting'),
  ...dataTable('Common Problems and What To Do',
    ['What You See', 'What It Means', 'What To Do'],
    [
      ['The confirmation email has not arrived.',
       'It can take a few minutes, or it landed in spam.',
       'Check your spam or junk folder. If it is still missing after ten minutes, ask the research team to send it again.'],
      ['The confirmation link says it has expired.',
       'The link works once and has already been used.',
       'Try signing in. If that works, the account is confirmed and nothing is wrong.'],
      ['"User already registered".',
       'An account with that email address exists.',
       'Sign in instead, or use Forgot password? if you cannot remember the password.'],
      ['Sign in is refused.',
       'The email or password is wrong, or the account was never confirmed.',
       'Check for typing mistakes, then confirm your email if you have not. Use Forgot password? as a last resort.'],
      ['The password will not save.',
       'It does not meet all four rules.',
       'Read the list under the box. Each rule is ticked as you satisfy it.'],
      ['The analysis is taking a long time.',
       'Large images take longer, and the server handles one job at a time.',
       'Wait. Starting the same job twice only adds to the queue.'],
      ['The corrected image looks almost unchanged.',
       'ACRA found little or no red-green conflict, so there was little to correct.',
       'This is a valid result. Read the Analysis Results panel, which says what was found.'],
      ['The corrected image looks too different.',
       'Severity is set higher than you need.',
       'Lower the Severity control and run the analysis again with R.'],
    ],
    [2500, 2900, 3960]),
  brk(),

  startChapter('Glossary'),
  ...dataTable('Terms Used in This Manual',
    ['Term', 'Meaning'],
    [
      ['Colour vision deficiency', 'A condition where some colours cannot be told apart. Often called colour blindness, although most people with it do see colour.'],
      ['Deutan', 'The family of colour vision deficiency involving the green-sensitive cells of the eye. ACRA is built for this family.'],
      ['Deuteranomaly', 'Reduced sensitivity to green. The more common deutan type.'],
      ['Deuteranopia', 'No green sensitivity at all.'],
      ['Severity', 'How strong the deficiency is, from 0 to 1. ACRA uses it to decide how hard to correct.'],
      ['Colour conflict', 'Two colours in the same image that a person with the deficiency would struggle to tell apart.'],
      ['Re-encoding', 'Changing the conflicting colours so they stay distinguishable, while leaving the rest of the image alone.'],
      ['Simulation', 'A preview showing roughly how an image looks to someone with the deficiency.'],
    ],
    [2600, 6760]),
  brk(),
]

// Appendix. The spec numbers appendices with letters, so the figure and table
// labels switch to A-1, A-2 and so on.
chapterNo = 'A'
figInChapter = 0
tabInChapter = 0

const appendix = [
  chapter('A  Screenshots Still Needed'),
  body('Figures 3-1, 4-1 and 5-1 are real captures of the running application. Every other figure is a placeholder, because the screen behind it is only reachable once signed in.'),
  body('Capture each in a browser window 1440 pixels wide, in the application’s light theme, with no bookmarks bar and no personal email address on screen. Save them into docs/manual/figures/ using exactly the file names below, then rebuild the document and the placeholders are replaced.'),
  ...dataTable('Figures To Capture',
    ['Figure', 'File Name', 'Screen To Capture'],
    [
      ['6-1',  'fig-04-dashboard.png',    'The dashboard before any image is uploaded'],
      ['7-1',  'fig-05-cvd-controls.png', 'The CVD Type and Severity controls, close up'],
      ['8-1',  'fig-06-results.png',      'A finished analysis with both result panels visible'],
      ['9-1',  'fig-07-bulk.png',         'The bulk page with several images in the queue'],
      ['10-1', 'fig-08-history.png',      'The history page with a few past results'],
      ['11-1', 'fig-09-demo.png',         'The demo page'],
      ['12-1', 'fig-10-account.png',      'The account settings page'],
    ],
    [1100, 3300, 4960]),
  body('Every note in square brackets elsewhere in this manual marks a fact that has to be checked against the running application before this document is final.',
    { italics: true, pt: 10, font: SANS, color: '666666' }),
]

// --- document ------------------------------------------------------------
// Spec: 8.5" x 11", 1 inch margins on all edges, header and footer 0.5" from
// the edge of the paper.

const PAGE = {
  size: { width: 12240, height: 15840, orientation: PageOrientation.PORTRAIT },
  margin: {
    top: 1440, right: 1440, bottom: 1440, left: 1440,
    header: 720, footer: 720,
  },
}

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
        style: { paragraph: { indent: { left: convertInchesToTwip(0.25), hanging: convertInchesToTwip(0.25) } } },
      }],
    }],
  },
  styles: { default: { document: { run: { font: SERIF, size: PT(12) } } } },
  sections: [
    { properties: { page: PAGE }, children: cover },
    {
      properties: { page: PAGE },
      headers: {
        default: new Header({
          children: [new Paragraph({
            spacing: { after: 0 },
            border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: '999999', space: 4 } },
            // Page Number style: Helvetica 10pt.
            children: [new TextRun({ text: 'ACRA User Manual', size: PT(10), font: SANS })],
          })],
        }),
      },
      footers: {
        default: new Footer({
          children: [new Paragraph({
            alignment: AlignmentType.CENTER,
            children: [new TextRun({
              children: [PageNumber.CURRENT],
              size: PT(10), font: SANS,
            })],
          })],
        }),
      },
      children: [...front, ...main, ...appendix],
    },
  ],
})

Packer.toBuffer(doc).then(buf => {
  fs.writeFileSync('docs/manual/ACRA_User_Manual.docx', buf)
  console.log('written docs/manual/ACRA_User_Manual.docx', buf.length, 'bytes')
})
