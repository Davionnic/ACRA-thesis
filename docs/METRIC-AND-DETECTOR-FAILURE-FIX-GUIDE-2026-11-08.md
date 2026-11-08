# Metric and detector-failure fixes

## Current decision

This document describes audit issues 1 and 2 and the changes they require. Those numerical and detector-failure changes have not been implemented in the image-privacy patch. The evidence comes from the backend at revision 8cbfe961f7b42266437005e4e7370a7e1a078ed9.

## Issue 1. A merged color pair can count as resolved

### What was measured

A controlled metric-only test used original LAB centers [50, 8, 20] and [50, -8, 20]. Both corrected centers were set to [50, 0, 20], making the corrected colors identical.

Simulated separation fell from 1.8878 to 0.0000. The scorer still reported one of one conflicts resolved, a 100% resolution rate and a resolution Pass. Color Separation Gain was -1.8878, so the separation result did show deterioration. This example did not pass every metric.

This is one deliberately constructed scoring counterexample. It does not demonstrate that the full image-processing algorithm creates these particular corrected colors.

### Why it happens

In code/pipeline/metrics.py, the after-pair set is detected using corrected colors as its reference. A pair can leave that set because its corrected colors have merged or become too similar to qualify. Membership disappearing is then counted as resolution.

### What to change

1. Record the original eligible conflict pairs before correction. Keep their identities and the denominator fixed.
2. Evaluate each original pair after correction using its simulated corrected separation. Require the documented resolution rule to be met.
3. A pair becoming identical, disappearing from eligibility or losing color distinction must not be counted as resolved.
4. Retain separate reporting of new conflicts and unresolved original conflicts. Do not discard unsuccessful images.
5. Choose and document the exact pair-resolution rule before rerunning comparisons. Current scoring also has an improvement-based branch, so changing only the missing-pair branch does not settle every scoring-policy question.
6. Add regression cases for identical corrected colors, improved but unresolved pairs, truly resolved pairs, newly introduced conflicts and valid zero-conflict inputs.
7. Apply the same scorer and settings to every compared method. Version the exported protocol and retain the old outputs with their original scorer identity.

### Will it change the metrics?

Yes. Conflicts Resolved can decrease when previously counted pairs no longer qualify. Related Pass rates, aggregate summaries and exported resolution counts can change too. A lower corrected score can mean the measurement is more accurate.

If only this scorer changes, detector weights, detection boxes and the recolored image can remain the same. Color Separation Gain and Naturalness should remain unchanged if their formulas and inputs are untouched. Check that explicitly on frozen inputs, because later optimization against a corrected scorer can change image outputs as well.

YOLO training precision, recall, AP and the detector confusion matrix are separate measurements. This recoloring-scoring fix does not itself retrain v124 or recalculate those detector metrics.

Do not silently overwrite thesis tables or historical experiment results. Rerun the same evaluation images for every algorithm with the new scorer and report the new version alongside the historical protocol.

## Issue 2. Required detector failure can look like success

### What was measured

In an isolated current-source test, detector readiness was forced false. Processing returned HTTP 200 with zero boxes, segmentation_active false, already_accessible true and all three metric Pass flags true.

Production health separately reported v124 loaded. The test demonstrates a failure-path defect, rather than a detector outage observed on the live website.

### What to change

1. When a request requires the detector, fail before normal processing if the model cannot load or inference fails. Return a clear unavailable response, such as HTTP 503, and a machine-readable reason.
2. Keep intentional detector-disabled research runs distinct from required-detector failures. Record the requested and actual processing mode.
3. Update the existing single and batch interfaces to show the failure and permit retry. They must not show normal success cards for that run.
4. Apply the same readiness rule to the offline engine. A worker starting successfully is not proof that its model initialized correctly.
5. If failed attempts are stored for diagnostics, mark outcome and failure reason explicitly. Leave unavailable metrics empty. Preserve valid unsuccessful processing runs in research exports.
6. Report failed-attempt counts separately from valid-result averages. Do not improve average scores by silently dropping failures. State the sample size and denominator for every summary.
7. Test model missing, corrupt model, inference exception, offline initialization failure, valid image with no detections and successful retry.

### Will it change the metrics?

Valid successful runs should produce the same image and numerical metrics when the implementation only adds readiness checks. The fabricated success state for failed required detection will disappear.

Historical averages may change if they included failed detection attempts as zero-conflict successes. Preserve the original export, identify those runs where possible, and report the correction transparently. Do not assume every zero-box run is a failure. Some images legitimately contain no matching objects.

## How to verify both fixes

- Freeze input files, model hash, settings, current outputs and current exports before editing the scorer.
- First show the counterexample failing and the required-detector failure being rejected.
- Compare image hashes, boxes, Color Separation Gain and Naturalness for valid runs before and after the guard-only change.
- Recompute conflict-resolution results under a named scorer version and compare every method on the same image set.
- Exercise the normal website, batch processing, downloads, offline mode and CSV/JSON exports.

## Issue 5. Dependency-update impact

Dependency advisories concern supporting packages. Updating them is not intended to change v124 weights or the recoloring formulas, but unchanged output cannot be promised before testing.

Web-server or multipart updates can change upload parsing and error responses. Browser build or routing updates can affect navigation, offline caching or generated bundles. Numerical-library updates can change rounding or execution behavior. Development-only test tools generally affect the build/test environment rather than the deployed image computation.

Update compatible packages in small groups, preserve the lockfile, and run regression tests. Check API authentication, private image display/download, single/batch processing and offline preparation. Compare frozen image outputs and raw metric values before publishing the update.

The image-privacy patch does not upgrade these dependencies. That keeps the security-access work separate from dependency compatibility changes.

## Relationship to the image-privacy and retention patch

Image delivery now requires an owned record and a valid authenticated request. Cloud images have a 24-hour access deadline. Cleanup checks at least once a minute while the server runs. An outage or storage failure can delay physical deletion, so exact physical erasure at the deadline cannot be promised.

Diagnostic image files follow the same deadline. Numeric diagnostic records, settings, filenames and detection coordinates remain available until diagnostic history or the account is deleted. This preserves existing research records and is stated in the privacy page.

These access, retention and explanation changes do not modify the numerical pipeline or v124 weights. Historical research files outside application storage are not affected.

Private bucket behavior and server-side download are described in the primary documentation at https://supabase.com/docs/guides/storage/buckets/fundamentals and https://supabase.com/docs/reference/python/storage-from-download.
