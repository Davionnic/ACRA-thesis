/**
 * Builds the ACRA evaluation Google Form from 5-Sample_Questionnaire.docx.
 *
 * One form, four branches. The respondent picks their group on page 1 and is
 * sent only to their own section, so all four groups land in a single
 * response sheet instead of four you would have to merge by hand.
 *
 * Run buildForm() once. Running it again creates a SECOND form.
 *
 * The banner image is NOT set here: the Apps Script Form class has no
 * setHeaderImage / setTheme method, so it has to be uploaded by hand in the
 * Forms editor afterwards. See survey/README.md.
 */

var TITLE = 'ACRA System Evaluation Survey';

// The banner image already carries the full study title, so the description
// does not repeat it. Forms shows this as plain text -- no bold, no markdown --
// so the shape has to come from short lines and blank lines between them.
var HEADER =
  'A Thesis Project by Torres, K.G., Martinez, J.A.M., Balcarse, M.R.G., and ' +
  'Gallo, D.A.A.\n' +
  'Technical Adviser: Luisa M. Mariano, MSCS (c)\n' +
  'Our Lady of Fatima University\n' +
  '——————————————————\n\n' +
  'ABOUT THIS STUDY\n' +
  'ACRA re-encodes colors in public visual materials — signs, posters, ' +
  'brochures, packaging — so that people with Deutan-type Color Vision ' +
  'Deficiency (deuteranopia and deuteranomaly) can tell red and green apart ' +
  'more easily.\n\n' +
  'WHAT YOU WILL DO\n' +
  'Rate the system on a set of statements using a 1 to 4 scale. It takes about ' +
  '10 minutes. Answer every item honestly — a low rating is as useful to us ' +
  'as a high one.\n\n' +
  'YOUR PARTICIPATION\n' +
  'Taking part is voluntary. You may decline or stop at any point, and no ' +
  'reason is needed. Your name is optional and results are reported as group ' +
  'totals only.';

// Shown once in full on page 1; each grid then gets the one-line reminder.
var SCALE_FULL =
  'Use this scale for every statement that follows.\n\n' +
  '4  —  Strongly Agree\n' +
  '        Excellently implemented. Fully satisfies the criterion.\n\n' +
  '3  —  Agree\n' +
  '        Adequately implemented. Mostly satisfies the criterion.\n\n' +
  '2  —  Disagree\n' +
  '        Insufficiently implemented. Minimally satisfies the criterion.\n\n' +
  '1  —  Strongly Disagree\n' +
  '        Poorly implemented. Does not satisfy the criterion.';

var SCALE_SHORT =
  '1 = Strongly Disagree   ·   2 = Disagree   ·   ' +
  '3 = Agree   ·   4 = Strongly Agree';

// The five ISO/IEC 25010 blocks, worded exactly as in the docx.
var ITEMS = {
  fs: [
    'The system effectively highlights color-conflict regions in the output image.',
    'The re-encoded output clearly improves the distinguishability of conflicting colors while preserving the semantic colors of the original image.',
    'The system handles different types of public visual materials (signs, brochures, packaging) accurately.',
    'The system correctly avoids applying color enhancement to people visible in the image or to objects that do not exhibit red-green color clashes.',
    'The outputs produced by the system are consistent with the defined scope of Daltonism enhancement for Deutan-type color vision deficiency (CVD).'
  ],
  pe: [
    'The system produces results within an acceptable amount of time.',
    'The image upload and processing workflow is responsive and does not cause unnecessary delays.',
    'The system runs smoothly without noticeable slowdowns during normal use.',
    'The time it takes to receive the corrected image and metrics is reasonable for the task.',
    'Overall, the processing speed of the system meets the demands of its intended use case.'
  ],
  ic: [
    'The interface is easy to navigate even without prior technical knowledge.',
    'The labels, controls, and options on the interface are clear and understandable.',
    'The side-by-side display of the original and corrected image makes it easy to compare results.',
    'The metrics shown (such as ΔE improvement) are presented in a way that is easy to interpret.',
    'Overall, the system is straightforward to use for its intended purpose.'
  ],
  rel: [
    'The system produces the same result when the same image is processed more than once.',
    'The system operates without crashing or producing errors during normal use.',
    'The system behaves predictably across different image types and sizes.',
    'I am confident that the system will continue to function correctly across repeated sessions.',
    'The corrected output is consistently meaningful and usable across multiple processing runs.'
  ],
  sec: [
    'The system ensures that uploaded user images are accessible only to the user who submitted them.',
    'The automatic deletion of uploaded images after 24 hours is a sufficient data protection measure for this type of system.',
    'The use of JWT-based authentication and Row Level Security provides adequate access control for the system’s data.',
    'The system handles user credentials and session data in a secure and trustworthy manner.',
    'Overall, the system’s data privacy and security mechanisms are appropriate for a web-based image processing tool.'
  ]
};

var BLOCK_TITLE = {
  fs: 'Functional Suitability',
  pe: 'Performance Efficiency',
  ic: 'Interaction Capability',
  rel: 'Reliability',
  sec: 'Security'
};

// One plain-language line per ISO/IEC 25010 characteristic, so a respondent
// who is not an IT expert still knows what they are being asked to judge.
var BLOCK_HELP = {
  fs:  'Does the system do what it is supposed to do?',
  pe:  'Is it fast enough for the job?',
  ic:  'Is it easy to understand and use?',
  rel: 'Does it keep working the same way every time?',
  sec: 'Is user data kept private and protected?'
};

// Which blocks each respondent group answers, per the docx.
var GROUPS = [
  { key: 'IT', label: 'IT Expert',
    blocks: ['fs', 'pe', 'ic', 'rel', 'sec'],
    extra: [
      { q: 'Position / IT Specialization' },
      { q: 'Years of Experience',
        hint: 'Include an active IT certification here if you hold one.' }
    ] },
  { key: 'OPTO', label: 'Licensed Optometrist',
    blocks: ['fs', 'pe', 'ic'],
    extra: [
      { q: 'PRC License Verified', choices: ['Yes', 'No'] }
    ] },
  { key: 'GD', label: 'Graphic Designer',
    blocks: ['fs', 'ic'],
    extra: [
      { q: 'Design Specialization' },
      { q: 'Years of Experience' }
    ] },
  { key: 'CVD', label: 'Person with Deutan-type Color Vision Deficiency',
    blocks: ['ic', 'rel'],
    extra: [
      { q: 'Type of Color Vision Deficiency',
        hint: 'For example: Deuteranopia or Deuteranomaly. Write "not sure" if you do not know.' },
      { q: 'Method of Diagnosis',
        hint: 'For example: clinical diagnosis, or the Ishihara Color Vision Test (38-plate edition).' }
    ] }
];

function buildForm() {
  var form = FormApp.create(TITLE);
  form.setDescription(HEADER)
      .setProgressBar(true)
      .setCollectEmail(false)
      .setAllowResponseEdits(false)
      .setConfirmationMessage(
        'Thank you for your participation in this study.\n\n' +
        'Your responses have been recorded. If you have questions about the ' +
        'research, you may contact the researchers through the person who ' +
        'invited you.');

  // ---- Page 1: consent, the scale, then the branching question ------------
  form.addCheckboxItem()
      .setTitle('Informed Consent')
      .setChoiceValues(['I have read the information above and voluntarily agree to take part.'])
      .setRequired(true);

  form.addSectionHeaderItem()
      .setTitle('Response Scale')
      .setHelpText(SCALE_FULL);

  var picker = form.addMultipleChoiceItem()
      .setTitle('Which group were you invited as?')
      .setHelpText('Your answer decides which sections you are shown. Pick the ' +
                   'one the researcher named when inviting you.')
      .setRequired(true);

  // Build one page per group first; the picker can only link to pages that exist.
  var pages = {};
  GROUPS.forEach(function (g) {
    pages[g.key] = buildGroupPage(form, g);
  });

  picker.setChoices(GROUPS.map(function (g) {
    return picker.createChoice(g.label, pages[g.key]);
  }));

  Logger.log('Edit:     ' + form.getEditUrl());
  Logger.log('Send to respondents: ' + form.getPublishedUrl());
  return form.getPublishedUrl();
}

function buildGroupPage(form, g) {
  var names = g.blocks.map(function (b) { return BLOCK_TITLE[b]; });
  var page = form.addPageBreakItem()
      .setTitle(g.label)
      .setHelpText('You will be asked about ' + names.length + ' areas: ' +
                   names.join(', ') + '.\n' +
                   'That is ' + (names.length * 5) + ' statements, plus a few ' +
                   'questions about you.');

  // Respondent information. Name stays optional, as in the docx.
  form.addSectionHeaderItem()
      .setTitle('Part 1  ·  About You')
      .setHelpText('Used to describe the respondent group in the study. ' +
                   'Your name is optional.');
  form.addTextItem().setTitle('Name').setHelpText('Optional — you may leave this blank.');
  form.addTextItem()
      .setTitle('Respondent Code')
      .setHelpText('The code the researcher gave you when inviting you.')
      .setRequired(true);
  form.addTextItem().setTitle('Age').setRequired(true);
  form.addMultipleChoiceItem().setTitle('Sex')
      .setChoiceValues(['Male', 'Female']).showOtherOption(true).setRequired(true);
  g.extra.forEach(function (x) {
    var item = x.choices
      ? form.addMultipleChoiceItem().setChoiceValues(x.choices)
      : form.addTextItem();
    item.setTitle(x.q).setRequired(true);
    if (x.hint) { item.setHelpText(x.hint); }
  });
  form.addDateItem().setTitle('Date Administered').setRequired(true);

  // The Likert blocks. A grid gives one row per item and columns 1-4, which
  // is the same shape as the printed table, and exports one column per item.
  g.blocks.forEach(function (b, i) {
    form.addSectionHeaderItem()
        .setTitle('Part ' + (i + 2) + '  ·  ' + BLOCK_TITLE[b])
        .setHelpText(BLOCK_HELP[b]);
    form.addGridItem()
        .setTitle(BLOCK_TITLE[b])
        .setHelpText(SCALE_SHORT)
        .setRows(ITEMS[b])
        .setColumns(['1', '2', '3', '4'])
        .setRequired(true);
  });

  form.addSectionHeaderItem().setTitle('Part ' + (g.blocks.length + 2) + '  ·  Open Feedback');
  form.addParagraphTextItem()
      .setTitle('Anything you would add, change, or flag as a problem?')
      .setHelpText('Optional, but the most useful part of the survey for us.');

  // Every branch ends here instead of falling through into the next group.
  page.setGoToPage(FormApp.PageNavigationType.SUBMIT);
  return page;
}
