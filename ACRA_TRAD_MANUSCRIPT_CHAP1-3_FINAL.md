```
ACRA: ADAPTIVE COLOR RE-ENCODING ALGORITHM WITH CNN-BASED
```
SEMANTIC OBJECT DETECTION FOR DALTONISM-AWARE ENHANCEMENT OF
PUBLIC VISUAL MATERIALS
A Thesis Presented to
College of Computer Studies
Our Lady of Fatima University – Quezon City
In Partial Fulfillment for the Requirements
for the Degree of
Bachelor of Science in Computer Science
Torres, Karylle G.
Martinez, John Andrei M.
Balcarse, Mary Rose G.
Gallo, Dave Andrei A.
February 2026
ENDORSEMENT
This thesis project entitled: "ACRA: ADAPTIVE COLOR RE-ENCODING ALGORITHM
WITH CNN-BASED SEMANTIC OBJECT DETECTION FOR DALTONISM-AWARE EN-
HANCEMENT OF PUBLIC VISUAL MATERIALS" prepared by Karylle G. Torres, John
Andrei M. Martinez, Mary Rose G. Balcarse, Dave Andrei A. Gallo of BSCS 3-Y2-1, in
partial fulfillment of the requirements for the degree Bachelor of Science in Computer Sci-
ence has been examined and now recommended for Oral Examination.
This is to certify that Karylle G. Torres et al. are ready for the Oral Examination.
```
Luisa M. Mariano, MSCS (c)
```
Technical Adviser
iii
TABLE OF CONTENTS
Page
Endorsement . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . iii
Table of Contents. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . iv
List of Tables. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . vii
List of Figures . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . viii
1 CHAPTER 1 - INTRODUCTION . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 1
Background of the Study . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 1
Project Context . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 3
Purpose and Description . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 5
Statement of the Problem . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 6
Objectives of the Study . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 8
Scope and Limitation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 10
2 CHAPTER 2 - REVIEW OF RELATED LITERATURE AND STUDIES . . . . . . . . . . . . . 14
```
Human Visual Perception and Color Vision Deficiency (Daltonism) . . . . . . . . . . . . . . . . . 14
```
Accessibility in Public Visual Materials . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 17
Color-Coded Systems in Public Infrastructure . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 19
Color Visibility for Deutan Color Vision Deficiency . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 20
Luminance Shift and Contrast Behavior in Deutan Vision . . . . . . . . . . . . . . . . . . . . . . . . . . . . 21
Color Conflict, Perceptual Collapse, and Daltonism Simulation Models. . . . . . . . . . . . . 22
Image Processing, Convolutional Neural Networks, and Semantic Analysis . . . . . . . 25
CNN Detection Metrics and Threshold . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 28
Adaptive Color Re-Encoding Techniques . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 32
```
Color Difference Metrics (CIEDE2000) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 34
```
iv
```
CIE76 (∆E∗ab) as a Fast Pre-Check Metric . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 36
```
Cloud-Based Processing for Computationally Intensive Vision Tasks . . . . . . . . . . . . . . . 37
Synthesis. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 38
3 CHAPTER 3 - METHODOLOGY . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 42
Research Method . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 42
System Design . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 43
Planning . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 44
Requirements Analysis . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 47
Design . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 50
Theoretical Framework . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 51
Conceptual Framework. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 53
Implementation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 56
Testing and Evaluation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 57
Deployment . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 58
Data Collection and Preparation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 59
Data Sources and Capture Conditions . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 59
Subject Categories and Dataset Composition . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 62
Data Annotation. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 63
CNN Model Development . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 68
Model Architecture. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 68
Training Process . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 70
```
Adaptive Color Re-encoding Algorithm (ACRA). . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 71
```
Re-encoding Framework . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 71
Data Transformation Process . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 73
Output Data Structure . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 77
System Integration . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 79
Testing and Validation Framework . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 79
ISO/IEC 25010 Quality Model Evaluation. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 80
CNN Evaluation Performance Metrics . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 82
Re-Encoding Performance Metrics . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 84
Statistical Treatment of Data. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 88
Population and Sampling . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 88
Expert Respondents . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 90
```
Deutan-type Color Vision Deficiency (CVD) Respondents . . . . . . . . . . . . . 91
```
Likert Scale for System Evaluation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 93
Content Validation of the Survey Instrument . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 96
Weighted Mean . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 96
v
Standard Deviation . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 98
Overall Weighted Mean . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 99
Research Ethics . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 100
4 BIBLIOGRAPHY . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 103
```
Journals and Monographs (research publications) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 103
```
vi
LIST OF TABLES
TABLE Page
3.1 Project Activity Schedule as Established in the Planning Phase. . . . . . . . . . . . . . . 47
3.2 Dataset Composition by Subject Category . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 49
3.3 Annotation Class Definitions for the ACRA Dataset. . . . . . . . . . . . . . . . . . . . . . . . . . . . . 63
```
3.4 Per-Class Annotation Distribution (Final Dataset) . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 64
```
3.5 Annotation Decision Reference. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 65
3.6 Augmentation Parameters Applied in Roboflow . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 66
3.7 YOLOv8m Architecture Components and Their Roles in ACRA . . . . . . . . . . . . . . . 69
3.8 CNN Training Configuration - Training Stage 1 and Training Stage 2 . . . . . . . . 71
3.9 ISO/IEC 25010 Quality Characteristics and Evaluation Instruments for ACRA 81
3.10 CNN Evaluation Metrics - Thresholds and Interpretation . . . . . . . . . . . . . . . . . . . . . 84
3.11 Evaluation Conditions for ∆E Improvement per Conflict Pair . . . . . . . . . . . . . . . . . . 85
3.12 Evaluation Conditions for Conflict Resolution Rate . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 86
3.13 Evaluation Conditions for Naturalness Preservation . . . . . . . . . . . . . . . . . . . . . . . . . . . . 87
3.14 Respondent Groups, Sampling Methods, and Assigned Quality Character-
istics . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 89
3.15 Likert Scale Descriptions and Interpretations . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 94
3.16 Functional Suitability Survey Items . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 94
3.17 Performance Efficiency Survey Items . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 95
3.18 Interaction Capability Survey Items . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 95
3.19 Reliability Survey Items . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 95
3.20 Security Survey Items . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 96
3.21 Weighted Mean Interpretation Range . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 97
vii
LIST OF FIGURES
FIGURE Page
3.1 Iterative and Incremental Development . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 44
```
3.2 Conceptual Framework of Adaptive Color Re-Encoding Algorithm (ACRA). . . 55
```
3.3 Sample Data Collection Photos . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 60
3.4 Data Distribution Summary . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 62
3.5 Annotated Sample Image in Roboflow . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 67
3.6 YOLOv8m Architecture Diagram . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 69
3.7 Re-Encoding Framework . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 72
3.8 Fuzzy C-Means Clustering . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 74
3.9 Fuzzy Segmentation Output in CIELAB Space. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 74
3.10 CIEDE2000 Color-Difference Formula . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 75
3.11 Re-encoded Color Mapping. . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 76
3.12 Cluster-Center Shift Rule . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 76
3.13 Output Structure Diagram . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . . 78
viii
CHAPTER 1 - INTRODUCTION
The problem and its background refer to the context and description of an issue or
challenge that requires attention or investigation. It sets the stage for understanding the
problem’s significance, its underlying causes, and the reasons why it needs to be ad-
dressed. Providing a clear background helps to establish the context and enables re-
searchers or problem solvers to develop appropriate strategies and solutions.
Background of the Study
The importance of public infrastructure in supporting efficient transportation, enhanc-
ing disaster readiness, and ensuring quick evacuations during emergencies cannot be
overstated-and all rely heavily on color-coded regulatory signage such as transportation
maps, disaster readiness posters, and emergency exit signs. Despite the abundance of
digital and architectural specifications available today, most are inadequate because they
overlook the fact that luminance contrast, rather than hue alone, is needed for visual clar-
ity in real-world situations. Failure to properly contrast brightness in color combinations
can cause what is known as a "perceptual collapse" for people with color vision deficiency
```
(CVD) - meaning they will not be able to distinguish important safety information. This
```
risk is further exacerbated by variable outdoor lighting conditions that obscure signage
regardless of the original design intent.
Red and green color vision deficiencies are the most prevalent types of congenital
color blindness, accounting for roughly 95% of cases worldwide. The most common form,
```
known as the Deutan-type defect, and it affects approximately 6% of men (Almustanyir,
```
```
2025). The absence of inclusive design creates huge challenges throughout life. Re-
```
```
search shows that students (37%) and daily wage earners (35%) are disproportionately
```
1
impacted by these problems on a daily basis. Systemic exclusion also affects the psycho-
logical and emotional health of people in these groups by creating mental health issues
```
and strain, in addition to the risks of physical navigation (Male et al., 2023).
```
There is still a systemic lack of automated computational tools for preemptively ad-
justing visuals while preserving the original design intent, despite the fact that Brettel et
```
al. (1997) and Viénot et al. (1999) have established theoretical models that explain how
```
```
to simulate dichromacy. Also, there is a huge gap in user-testing: Geddes et al. (2025)
```
have reported that merely one in ten computer-based design tools has been evaluated on
actual users with color vision conditions. Consequently, broad efforts, such as operating
system-wide high-contrast modes, perform inadequately because they destroy important
semantic visual cues rather than enhancing them.
To bridge the gap between theoretical simulation and practical intervention, this study
```
proposes the Adaptive Color Re-Encoding Algorithm (ACRA). This research presents a
```
framework that makes perceptually conflicting colors distinct while retaining the overall
meaning of public materials. To achieve this, the study integrates a YOLOv8 Convolutional
```
Neural Network (CNN) for semantic region detection, Fuzzy C-Means (FCM) clustering for
```
```
smooth color segmentation, and the Machado et al. (2009) continuous simulation model.
```
The primary objective of this study is to develop a computational tool-ACRA-that uti-
lizes YOLOv8 object detection alongside a hybrid, two-pass color evaluation system. To
rapidly identify potential clashes in public visual materials, the system first uses the sim-
ple CIE76 metric. It then applies the more sophisticated CIEDE2000 metric to confirm
whether a genuine conflict exists - that is, whether two colors would appear indistin-
guishable to someone with Deutan-type color vision deficiency. If a clash is detected for
```
viewers with the Deutan-type color vision deficiencies (Deuteranopia or Deuteranomaly),
```
the system makes adjustments to correct it. Importantly, only the lightness values of colors
2
are changed, so the overall appearance of the design remains true to its original intention.
Project Context
```
The Adaptive Color Re-Encoding Algorithm (ACRA) framework is set up to function
```
within the regulatory landscape of the Philippines - where color-coded systems are
required for public safety, institutional compliance and urban way-finding. Even though
standard signage is the main focus of attention, the scope of the system extends to com-
plicated public visual materials - including infographics, evacuation maps and safety
posters - where color-only encoding quite often doesn’t meet accessibility requirements
```
for people with color vision deficiency (CVD).
```
```
Healthcare and Medical Facility Materials (DOH): The Department of Health requires that
```
all healthcare facilities use a color coding system for waste disposal. This is the system:
Black bins are for non-infectious dry waste. Green bins are for non-infectious wet waste.
Yellow bins are for infectious and pathological waste. Orange bins are for radioactive
waste. Red bins are for sharps and other hazardous materials. The correct colors must
be used in other areas of healthcare facilities as well-including medical infographics,
hospital maps, and emergency safety signs. Using these colors incorrectly can lead to
serious consequences, such as environmental hazards or significant institutional reper-
cussions.
```
Disaster Preparedness and Public Safety (PAGASA & LGUs): National rainfall warnings
```
```
rely upon a tri-color alert arrangement - Yellow (awareness), Orange (preparation), and
```
```
Red (emergency). Adaptive Color Re-Encoding Algorithm (ACRA) explores how these
```
alerts are converted into community-based materials - disaster preparedness posters,
evacuation maps and barangay hall announcements. To people with Deuteranomaly and
Deuteranopia, transitions between these alert colors themselves are going to become
3
very hard to see - particularly if red hues appear as lessened variants of nearby colors.
```
Transportation and Urban Wayfinding (DPWH & Metro Rail): Philippine public infrastruc-
```
ture relies upon standardized colors for regulatory requirements - traffic signs, warning
signs - and also for navigational aids like railway maps, road safety infographics and
pedestrian navigation systems. Such materials are very susceptible to environmental de-
terioration - where street lights and glare lead to reduced contrast necessary to help
individuals with color vision deficiencies get really essential details.
Local Government and Public Service Graphics: The project context includes a broad
range of Philippine regulatory graphics found in community centers and government of-
fices - fire exit diagrams, safety infographics, and public service announcements that rely
on color distinctions falling within the spectral overlap of deficient retinal cone response.
Technical Framework: To construct the training dataset for the semantic object detection
```
model, the Adaptive Color Re-Encoding Algorithm (ACRA) draws on two data collection
```
```
channels: field photographs captured using smartphone camera, and softcopy public vi-
```
sual materials formally provided by partner institutions. Together, these channels capture
real-world photographs and institution-sourced digital materials of Philippine public visual
materials across diverse environmental conditions and source types. These images are
used exclusively to build and annotate a labeled dataset for training YOLOv8m - the
CNN responsible for identifying color-critical regions of interest. Model training, server-
side inference, and color re-encoding are done in the cloud through a FastAPI application
that runs on Hugging Face Spaces. The results are saved in Supabase, from where the
users can access them using any web browser. Data collection for building the dataset
is conducted separately from the deployed system, which only receives images through
user-initiated upload via the browser.
4
Purpose and Description
```
The Adaptive Color Re-Encoding Algorithm (ACRA) was developed to enhance the
```
```
visual accessibility of public visual materials for those with Color Vision Deficiency (CVD),
```
while also enabling organizations to produce enhanced visuals using a cloud-based sys-
tem integrated with convolutional neural networks. The system operates through four key
```
functions: user-initiated image upload, in which users submit images of public visual ma-
```
terials directly through the browser-based interface, supporting both single and bulk sub-
```
missions across common image formats; a semantic object detection and re-encoding
```
framework covering object detection by means of YOLOv8m, Machado-based CVD sim-
```
ulation, CIEDE2000 and CIE76 perceptual analysis, and LCH color optimization; cloud-
```
based server processing, in which all inference and re-encoding operations take place
on a FastAPI backend deployed on Hugging Face Spaces, running the YOLOv8m ONNX
```
model and the complete ACRA algorithm framework; and objective evaluation through
```
computational color conflict metrics producing quantifiable measures of perceptual im-
provement, conflict resolution, and naturalness preservation.
```
Individuals with Deutan-type Color Vision Deficiency (CVD). The system facilitates the
```
direct involvement of people with deuteranomaly and deuteranopia in the assessment
and modification of colors used in public information. Individuals can take photographs
of signs, safety symbols, and other graphics, then upload them. The software analyses
these images and offers immediate feedback on how well different colors can be distin-
```
guished by those with the aforementioned CVD (Color Vision Deficiency), enabling them
```
to advocate for or personally apply corrections that improve their everyday visual experi-
ence.
Public Users. The system increases the visibility and legibility of publicly available ma-
5
terials such as traffic signs, safety markers, and regulatory graphics, increasing the per-
ceptible difference for people with daltonism and thereby contributing to safer navigation
of public spaces.
Institutions. Government agencies, hospitals, and organizations visible to the public can
identify color conflicts in their existing materials and apply targeted corrections - support-
ing accessibility compliance without requiring completely new designs of existing visual
output.
Designers. Signage experts and graphic designers are provided with an objective verifica-
tion layer through ACRA’s color distance scores enabling evidence-based color decisions
before printing or deploying a product.
Future researchers. This study sets up a replicable framework for developing additional
```
tools for color vision deficiency accessibility – its current limitations (support confined to
```
Deuteranomaly and Deuteranopia, processing of static images over a single frame, and a
dataset really focused on within the area of Quezon City institutional sites providing quite
```
direct starting points for subsequent investigation) provide an excellent point of entry for
```
next stage exploration.
Statement of the Problem
```
To ensure that the "Adaptive Color Re-Encoding Algorithm (ACRA) for Public Visual
```
Materials" provides a scalable solution for improving color interpretability in public com-
munications, the study aims to answer the following questions:
1. How do the researchers conceptualize and plan the proposed system entitled "ACRA:
Adaptive Color Re-Encoding Algorithm with CNN-Based Semantic Object Detec-
6
tion for Daltonism-Aware Enhancement of Public Visual Materials" using YOLOv8m-
```
based semantic object detection and the Machado et al. (2009) continuous simula-
```
tion model?
2. How do the researchers design and develop the proposed system to detect and
re-encode color conflicts in public visual materials?
3. How do the researchers evaluate the object detection performance of the CNN com-
ponent of the proposed system using the following metrics:
```
3.1 Precision;
```
```
3.2 Recall;
```
```
3.3 F1 Score;
```
```
3.4 Mean Average Precision at IoU threshold 0.50 (mAP50); and
```
```
3.5 Mean Average Precision at IoU thresholds 0.50 to 0.95 (mAP50-95)?
```
4. How do the researchers evaluate the re-encoding performance of the Adaptive Color
```
Re-Encoding (ACRA) framework using the following metrics:
```
```
4.1 ∆E Improvement per Conflict Pair;
```
```
4.2 Conflict Resolution Rate; and
```
4.3 Naturalness Preservation?
5. How do IT experts evaluate the proposed system based on ISO/IEC 25010 Sys-
```
tems and Software Quality Requirements and Evaluation (SQuaRE) in terms of the
```
following criteria:
```
5.1 Functional Suitability;
```
```
5.2 Performance Efficiency;
```
```
5.3 Interaction Capability;
```
7
```
5.4 Reliability; and
```
5.5 Security?
6. How do Licensed Optometrists evaluate the proposed system based on ISO/IEC
```
25010 Systems and Software Quality Requirements and Evaluation (SQuaRE) in
```
terms of the following criteria:
```
6.1 Functional Suitability;
```
```
6.2 Performance Efficiency; and
```
6.3 Interaction Capability?
7. How do Graphic Designers evaluate the proposed system based on ISO/IEC 25010
```
Systems and Software Quality Requirements and Evaluation (SQuaRE) in terms of
```
the following criteria:
```
7.1 Functional Suitability; and
```
7.2 Interaction Capability?
8. How do Deutan-type Color Vision Deficiency (CVD) Respondents evaluate the pro-
posed system based on ISO/IEC 25010 Systems and Software Quality Require-
```
ments and Evaluation (SQuaRE) in terms of the following criteria:
```
```
8.1 Interaction Capability; and
```
8.2 Reliability?
Objectives of the Study
This study seeks to plan, develop, and evaluate the "Adaptive Color Re-Encoding
```
Algorithm (ACRA)" by integrating CNN-based semantic object detection and Daltonism
```
simulation model for end-to-end re-encoding of public visual materials. Specifically, the
study aims to:
8
1. To conceptualize and plan the proposed system entitled “ACRA: Adaptive Color
Re-Encoding Algorithm with CNN-Based Semantic Object Detection for Daltonism-Aware
Enhancement of Public Visual Materials” using YOLOv8m-based semantic object
```
detection and the Machado et al. (2009) continuous simulation model.
```
2. To design and develop the proposed system to detect and re-encode color conflicts
in public visual materials.
3. To evaluate the object detection performance of the CNN component of the pro-
posed system using the following metrics:
```
3.1 Precision;
```
```
3.2 Recall;
```
```
3.3 F1 Score;
```
```
3.4 Mean Average Precision at IoU threshold 0.50 (mAP50); and
```
```
3.5 Mean Average Precision at IoU thresholds 0.50 to 0.95 (mAP50-95).
```
4. To evaluate the re-encoding performance of the Adaptive Color Re-Encoding (ACRA)
framework using the following metrics:
```
4.1 ∆E Improvement per Conflict Pair;
```
```
4.2 Conflict Resolution Rate; and
```
4.3 Naturalness Preservation.
5. To evaluate the proposed system by IT experts based on ISO/IEC 25010 Systems
```
and Software Quality Requirements and Evaluation (SQuaRE) in terms of the fol-
```
lowing criteria:
```
5.1 Functional Suitability;
```
```
5.2 Performance Efficiency;
```
9
```
5.3 Interaction Capability;
```
```
5.4 Reliability; and
```
5.5 Security.
6. To evaluate the proposed system by Licensed Optometrists based on ISO/IEC 25010
```
Systems and Software Quality Requirements and Evaluation (SQuaRE) in terms of
```
the following criteria:
```
6.1 Functional Suitability;
```
```
6.2 Performance Efficiency; and
```
6.3 Interaction Capability.
7. To evaluate the proposed system by Graphic Designers based on ISO/IEC 25010
```
Systems and Software Quality Requirements and Evaluation (SQuaRE) in terms of
```
the following criteria:
```
7.1 Functional Suitability; and
```
7.2 Interaction Capability.
8. To evaluate the proposed system by Deutan-type CVD Respondents based on ISO/IEC
```
25010 Systems and Software Quality Requirements and Evaluation (SQuaRE) in
```
terms of the following criteria:
```
8.1 Interaction Capability; and
```
8.2 Reliability.
Scope and Limitation
The study involves designing, developing, and evaluating an Adaptive Color Re-Encoding
```
Algorithm (ACRA) in the cloud environment for people who suffer from Color Vision De-
```
```
ficiency (CVD). The system implements YOLOv8m, a Convolutional Neural Network, for
```
10
automated semantic object detection of color-critical regions of interest within submit-
ted images, applying semantic filters to isolate informational objects while excluding non-
target background elements, decorative content, and human skin and hair. Machado Sim-
```
ulation (2009), CIEDE2000 (∆E00) and CIE76 (∆E∗76) formulas are employed to ensure
```
mathematically accurate and perceptually effective color enhancement, while the core
contribution - Adaptive Color Re-Encoding - applies luminance within LCH color space
to increase perceptual distinguishability between conflicting color pairs while preserving
the original semantic meaning and visual naturalness of the material, ∆Eoriginal < 12.
Processing runs server-side on a FastAPI backend deployed on Hugging Face Spaces.
Users submit images of real-world public visual materials directly through the browser-
based interface. All CNN inference, CVD simulation, re-encoding, and metric computation
are executed server-side. Outputs - re-encoded images and ∆E metrics - are stored
in Supabase Storage and PostgreSQL, accessible to registered users through a browser-
based interface. This front-end web UI is built using the React framework and deployed on
Vercel to ensure a responsive, optimized user experience. To use the system, individuals
must sign up for an account. The sign-up procedure separates data for each user, which
is ensured by Row Level Security. A background server deletes all uploaded pictures after
they have been stored for 24 hours. This job runs on a scheduled basis.
The system supports a single image submission pathway: manual browser-based up-
load via the React web interface, serving as the submission method for general users and
institutions. All submitted images route through the same server-side ACRA framework,
which produces ACRA output - corrected images and Computational Color Conflict Met-
rics - for every uploaded image. Both single and bulk image uploads are supported by
```
the system web interface; bulk sessions are restricted to 50 photos with a maximum file
```
size of 10 MB per image. The system takes a variety of common image formats from
11
various devices, including JPEG, PNG, WebP, GIF, BMP, TIFF, AVIF, and HEIC.
The system targets CVD, specifically Deuteranomaly and Deuteranopia, with simula-
tion and enhancement focused on enhancing the distinguishability of public visual mate-
rials including transportation signage, commercial and healthcare public displays, mete-
orological safety graphics and educational materials from selected institutions. The web
interface includes a slider component for severity adjustment, enabling users to represent
varying degrees of deutan-type deficiency within the ACRA system and apply simula-
tion and re-encoding at the deficiency level most relevant to their condition. The system
produces re-encoded images alongside Computational Color Conflict Metrics providing
quantifiable measures of perceptual improvement, conflict resolution, and naturalness
preservation. Model training follows an iterative cycle in which outputs are evaluated af-
ter each training run, and the dataset is manually cleaned and retrained until the desired
detection performance is achieved. System development and evaluation are conducted
within the research window of February to December 2026. For the evaluation phase,
purposive sampling is employed for all respondent groups, selecting individuals based on
their qualifications and relevance to evaluate the proposed system according to the qual-
ity characteristics assigned to their group.
Having outlined the scope of the study, the following section delineates its limitations,
beginning with the clarification that the system is strictly defined as a Digital Visual Aid
and does not constitute a medical treatment or biological cure for color vision deficiency.
The system processes single static images submitted by users through the browser inter-
face, with no support for video or live-stream input. Each image is processed sequentially
through the ACRA framework following user upload.
Server-side inference latency is network-dependent and may vary under high server
12
load or poor internet connectivity. The browser-based interface requires stable internet
```
access for Supabase storage and server communication; furthermore, the backend infras-
```
tructure is strictly bound to the limitations of the free tier of Supabase, as the researchers
will not avail of paid subscription tiers. This financial constraint restricts database size,
API request rates, and overall storage capacity, which directly necessitates the 24-hour
auto-deletion mechanism mentioned in the scope to prevent storage exhaustion. This
interface is restricted to desktop or laptop environments, does not include a mobile web
application, and does not support direct in-browser camera capture.
Input submissions are strictly confined to valid image file types, meaning that PDF and
other non-image formats are completely unsupported. Captured image quality is subject
to environmental conditions including insufficient lighting, glare, or physical obstruction of
target materials. System effectiveness is measured entirely through mathematical color
models and physiological simulation frameworks. The system does not address Achro-
matopsia or color deficiencies beyond the CVD spectrum targeted in this study, and algo-
rithmic fidelity is strictly bound to the Machado mathematical model. While the system is
optimized for and performs best on the collected institutional dataset, it is not restricted
from processing other visual materials, though performance on unseen datasets may
vary. Finally, the system does not implement continuous or automated learning, as man-
ual dataset curation is strictly maintained to ensure annotation quality and class balance
throughout the study.
13
CHAPTER 2 - REVIEW OF RELATED LITERATURE AND STUDIES
This chapter presents a review of related literature and studies that have relevance to
the present study. Printed books as well as eBooks, theses, journals, and articles that
are either published or unpublished were used. Electronic sources were also used to en-
hance the related theories and models.
```
Human Visual Perception and Color Vision Deficiency (Daltonism)
```
The human eye really sees color through three kinds of photoreceptive cells in the
retina known as cone cells - each one responding to a very specific range of light wave-
```
lengths themselves. They’re divided into long-wavelength (L), medium-wavelength (M),
```
```
and short-wavelength (S) cones - with peak sensitivities right around 560 nm, 530 nm,
```
```
and 425 nm respectively (Zhang et al., 2024). This three-channel system is the physio-
```
logical base for what is generally called the trichromatic theory of color vision, a model
first proposed by Thomas Young in 1802 and then further developed by Hermann von
Helmholtz - which shows that the actual perception of color comes from the brain’s in-
terpretation of the total ratio of signals produced by the three cone types themselves
```
(Pressbooks CUNY, 2025). When the visual signal leaves the retina, it’s processed further
```
through opponent-color processing, where the brain compares L against M cone outputs
to get a red-green channel, and S against the total L+M output to produce a blue-yellow
```
channel (Zhang et al., 2024).
```
Color can be represented computationally in a variety of ways and the choice of color
model has quite specific implications for how well it truly reflects the human visual ex-
perience. The RGB model - which constructs color by combining the red, green, and
blue channel values - is widely used in display technology and digital imaging but was
14
never designed with the aim of perceptual precision in mind. Two colors that differ by the
same numeric value in RGB could look completely different to the human eye, or con-
```
versely look almost identical even with a substantial numerical gap (Muratbekova et al.,
```
```
2025). A more perceptually meaningful alternative is the CIE Lab (CIELAB) color space
```
developed specifically so that numerically equal distances within the model correspond
to roughly equal subjective color differences perceived by an observer with typical color
```
vision (ITOHI, 2024). In this space, the L axis stands for lightness - ranging from the
```
absolute black of 0 to the perfect white of 100 - whilst the a and b axes capture the
red-green and blue-yellow hue dimensions. For accessibility the L axis is of the highest
```
importance: research is continually showing that for individuals who really struggle to dis-
```
tinguish certain hues the difference in brightness - or luminance contrast - between
```
adjacent colors remains their most reliable visual cue (W3C WAI, 2023).
```
```
Color Vision Deficiency (CVD), also well-known as color blindness or Daltonism, oc-
```
curs when the three cone types are either absent, damaged or function with shifted spec-
tral sensitivities. Daltonism is broadly categorized into Protan and Deutan subtypes -
both affecting the red-green channel itself. Protanopia occurs when there are no L cones,
```
therefore, individuals with this condition cannot see red colors; instead they see most of
```
```
the red colors as black or dark brown (although they may perceive other colors normally).
```
On the other hand, protanomaly is a condition in which there are L cones but they have
shifted peak sensitivities so that instead of pure red-green confusion it becomes partial
```
(Zhang et al., 2021). In contrast, deuteranopia occurs due to lack of M cones leading to
```
```
confusion of green shades with reds or yellows; while its mild form i. e., deuteranomaly
```
also follows suit but characterized by abnormal sensitivity of M cone rather than com-
```
plete lack off it (Zhang et al., 2021). Both Protan and Deutan conditions fall under the
```
red-green deficiency category and together account for approximately 95% of all congen-
```
ital color vision deficiency (CVD) cases (Almustanyir, 2025). A critical epidemiological
```
15
distinction should be noted - among all red-green deficiencies, deuteranomaly is the
most prevalent subtype, followed by deuteranopia, protanomaly, and protanopia in that
```
order (Almustanyir, 2025; VisionCenter, 2025). Almustanyir (2025) confirms that deu-
```
tan deficiencies - collectively comprising deuteranomaly and deuteranopia - are more
common than their protan counterparts across all documented global populations, with
deuteranomaly alone accounting for approximately 5% of males worldwide. Tritanopia,
which affects the S cones and impairs blue-yellow discrimination, is notably much rarer
and is not addressed in the present study. The location of genes for red-green deficiency
on the X chromosome makes the disorder common in men due to its nature as X-linked
```
recessive; internationally it is projected that about 8% male individuals as compared to
```
less than 0.5% females ones have estimated levels of CVD at around 300 million people
```
all over (VisionCenter, 2025).
```
In the Philippines specifically, an estimated 2.83% of the population - approximately
```
3 million Filipinos - are considered to be color blind (ColorblindGuide, 2024). Nationally,
```
no established screening program for color vision deficiency currently exists in the Philip-
```
pines, as confirmed by the Philippine Statistics Authority (PSA, 2021), leaving the country
```
without updated prevalence data at the population level. The most recent recorded preva-
```
lence figure originates from Cruz et al. (2010), who reported a color vision deficiency
```
```
(CVD) rate of 5.17% among male high school students in Manila - a figure itself that has
```
never been updated by a subsequent population-level study, illustrating how profoundly
underresearched the condition remains within the Philippine public health context alone.
Existing local research primarily centers on individual lived experiences rather than com-
```
prehensive epidemiological investigation. Tapang and Espineda (2024) studied the daily
```
experiences of ten Filipino CVD participants at Mapua University using a phenomenolog-
ical method, finding that designs requiring the consistent use of color created significant
```
barriers in how individuals with color vision deficiency (CVD) perceived and interacted with
```
16
visual materials in everyday Metro Manila locations - underscoring that the accessibility
problem is not theoretical, but is an active, documented issue experienced by Filipinos
within their urban environments.
```
Color Vision Deficiency (CVD) causes different and often overlooked problems be-
```
cause of what it does to people. For instance, children who have undiagnosed color
blindness find it difficult to understand the meaning of colors in charts, diagrams or class
maps leading them being referred as slow learners without considering their sight abil-
```
ity (National Medical Journal of India, 2019). Studies examining the life experiences of
```
color vision-deficient patients have revealed that besides affecting how one performs var-
ious tasks, this condition also disrupts emotional and related behaviors leading those
affected to continuously feel unfit, angry as well as isolated due to inability to integrate
```
appropriately into society’s norms due to a mismatch in perception (Male et al., 2023). In
```
```
some cases, individuals only discover their color vision deficiency (CVD) when they did
```
```
not pass a colored vision test for employment; this could lead to emotional trauma and
```
financial crises if they miss out on potential job opportunities such as electricians, pilots,
doctors or even careers like graphic designing which would require them seeing colors
```
properly (Hathibelagal, 2022). Male et al. (2023) go on to argue that among all other
```
groups CVD affects students and working population most seriously in relation to its ad-
ditional demands every day proving that considering color accessible is not mere design
issue but justice matter.
Accessibility in Public Visual Materials
The principle of universal design suggests that environments, products and commu-
nication materials should be accessible to almost all users without needing special ad-
```
justments or having completely different designs for each individual (NCDA, 2024). When
```
this principle is applied to public visual materials - especially safety signs, transit maps,
17
disaster preparedness posters and institutional charts - it means that color should never
represent the sole means of communicating information itself. International guidelines
have long recognized this imperative - though such guidelines exist, a very poor color
contrast constitutes the single most common accessibility failure in digital design - iden-
```
tified in 83.6% of all sites assessed in the 2024 million report by WebAIM (Human Stan-
```
```
dards, 2024). The gap between what is stated in policy and the actual practice itself
```
stretches from digital screens into the physical environment itself.
A highly recent study on metro wayfinding systems established that people with color
vision deficiency continually face problems with signs that totally rely on color encoding,
especially in low-light conditions where the reduced lighting reduces any color differences
```
they could make out (Yang et al., 2025). Another study, which was presented in MDPI
```
Computers in 2024, evaluated high-contrast operating system modes as an accessibility
intervention and established that though these modes really did improve some aspects
of visibility, they quite often would destroy those meaningful visual cues themselves in-
stead of making them more distinct - really highlighting the need for a more precise,
```
semantics-based approach to color correction (Jamil & Denes, 2024). These results to-
```
gether demonstrate a persisting gap between the accessibility policy intent and the actual
```
sensory experience of individuals with color vision deficiency (CVD) when they see color-
```
coded public materials.
In the Philippines, the main legislative tool for actual physical accessibility is Batas
```
Pambansa Bilang 344 (BP 344), often called the Accessibility Law. It requires that both
```
public and private spaces - from buildings to transport systems - be created so that they
```
may be used by people with disabilities (NCDA, n. d.). By 2024, the law’s Implement-
```
```
ing Rules and Regulations (IRR) had been significantly revised with much more detailed
```
technical specifications, particularly with regard to signs and orientation. These updates
18
reflect an even closer alignment with worldwide universal design principles and have be-
```
come necessities for building plan approval and occupancy certification (NCDA, 2024).
```
Among the very significant changes brought in is the requirement that transparent glass
panels will maintain at least 30% luminance contrast against surrounding surfaces - a
provision that signals a shift in regulatory direction in the Philippines to brightness-based
contrast as a quantifiable and legally enforceable standard, rather than focusing solely on
```
the difference between colors (NCDA, 2024). However, BP 344 and its 2024 revised IRR
```
```
continue primarily to focus on actual physical and mobility-related barriers; they do not
```
give particular guidance on color accessibility for individuals with Color Vision Deficiency,
nor do they establish computational methods for evaluating color conflicts in actually de-
ployed materials - such as healthcare graphics, disaster preparedness posters or mass
transit maps. This legislative gap is really quite crucial in a country where color-coded
systems are ordered across all government agencies - from the Department of Health’s
color scheme for segregating waste to PAGASA’s three-color rainfall alert gradient - yet
where there is no one standardized frame of reference for testing out whether these color
```
codes are really understandable by individuals with color vision deficiency (CVD) under
```
real world conditions.
Color-Coded Systems in Public Infrastructure
Color-coded systems have long been used in the Philippines as a straightforward way
to send safety information to the public across different areas. In hospitals, colored waste
bins and bags help workers sort hazardous waste from regular trash, yet weak and incon-
sistent segregation policies continue to put both workers and surrounding communities at
```
risk (Apostol et al., 2022). Flood and rainfall warning systems that rely on colored signals
```
face a similar problem, since these systems only do their job when the person reading
```
them can actually see and process the colors being shown (Engeset et al., 2022). From
```
hospital waste areas to daily weather bulletins, color has become one of the most relied-
19
on ways to tell people when danger is near, making it deeply tied to how public safety
works in the country. Still, depending this heavily on color as the go-to method for safety
communication raises a fair and serious question about whether these systems are truly
built for everyone.
Not everyone sees color the same way, and that simple fact is something color-coded
```
safety systems have largely failed to account for. Color vision deficiency (CVD), known to
```
most people as color blindness, is estimated to affect as many as 8% of males and 0.5%
of females around the world, meaning a significant number of people are likely misread-
```
ing or completely missing color-based safety warnings on a regular basis (Almustanyir,
```
```
2025). The stakes get even higher in healthcare settings, where professionals with color
```
```
vision deficiency (CVD) have been documented to struggle with color-dependent tasks,
```
```
and those struggles carry real consequences for patient safety and quality of care (Law-
```
```
son et al., 2025). Engeset et al. (2022) made it even clearer by showing that hazard
```
warning systems designed only around color do not just fall short for CVD users, they can
actually cause harm.
Color Visibility for Deutan Color Vision Deficiency
Among all red-green color vision deficiencies, Deutan subtypes - deuteranomaly and
deuteranopia - are particularly important for seeing public visual material, because the
specific hue confusions they create are quite different from those linked to Protan condi-
```
tions. While protanopia basically reduces the light response to long-wavelength (red) light
```
- causing reds to look untypically dark - deuteranopia results from the absence of M
```
cones and does not really change our overall perception of lightness; instead, it causes
```
```
greens, reds and yellows to merge into a single unclear hue range (Machado et al., 2009;
```
```
Zhang et al., 2021). For deuteranopes and deuteranomals, the red-green axis of the
```
CIELAB color space will be very compressed: colors that a trichromat sees as sharply
20
different in hue - such as a highly colored red safety sign on a green background, or a
yellow danger marker on a green field - will be rendered percievably identical or virtually
```
so, depending on the degree of M-cone shift (Almustanyir, 2025). This hue compression
```
will not affect lightness to the same degree as in protanopia, meaning that Deutan ob-
servers hold onto brightness discrimination relatively intact while experiencing profound
confusion on the hue axis specifically along the red-green dimension.
Implications of this perceptual pattern for color re-encoding are very significant. As
Deutan vision retain its luminance sensitivity while losing red-green hue discrimination,
interventions based purely on hue rotation - shifting reds towards orange or greens to-
wards blue - will give visible but semantically deceptive results when not accompanied
```
by a luminance contrast adjustment (Machado et al., 2009; Muratbekova et al., 2025).
```
Research in perceptual color modelling has shown that an increase in the luminance dif-
ference between colors situated within the Deutan confusion zone - specifically along the
protan and deutan confusion lines defined in the CIE xy chromaticity diagram - makes
for much improved distinguishability for Deutan observers without demanding an entirely
```
new hue (Zhang et al., 2024). The CIEDE2000 metric (∆E00) is very well adapted for
```
quantifying these adjustments, as it weighs perceived differences over the L, a and b*
axes in a manner tuned to the non-uniform sensitivity of human color vision, including the
```
red-green sensitivity reduction characteristic of Deutan deficiency (ITOHI, 2024).
```
Luminance Shift and Contrast Behavior in Deutan Vision
Deutan color vision deficiencies are made up of deuteranomaly and deuteranopia,
both of which relate to problems with the green cones. These two types of deficiencies
```
change how one sees light within the red-to-green range. The red (long wavelength) and
```
```
green (medium wavelength) cones are normally sensitive to light of overlapping wave-
```
```
lengths in people with intact trichromatic color vision; hence, any anomaly or lack of func-
```
21
tion in the green cones results in a mapping of red and green colors onto either identical
or closely related visual channels. This makes Deutan people see these colors as non-
```
interfering shades that include muted yellow, brown, or grey (Sinitsyna, 2025). In cases
```
where visual cues are based solely on differences in chrominance or hue for example, a
red apple among green leaves, individuals who suffer from Deutan see very little or no
difference because there is not enough cross-spectral contrast for them to discriminate
with.
Due to this absence of differentiation by chromaticity, people who are incapable of
perceiving some colors properly rely more on luminance contrast, as the difference be-
tween brightness or intensity of light among various visual stimuli becomes significant
to them. Studies have shown that altering luminance contrast using daltonization or re-
coloring techniques greatly enhances the ability to distinguish problematic color pairs.
The mapping of the imperceptible red-green chrominance differences as Deutan continue
to see perfectly into an otherwise blind luminance channel is achievable by researchers
```
through systematic modifications of lightness versus darkness target hues (Jakovljev et
```
```
al., 2025). These changes in luminance are more than just simple color changes; they
```
create a brightness structure contrast through which humans can distinguish between dif-
ferent objects, identify edges, and hence perform better in visually oriented tasks requiring
attention for several minutes, such as remembering positions in space or recognizing pat-
```
terns frequently (Patnaik et al., 2026).
```
Color Conflict, Perceptual Collapse, and Daltonism Simulation Models
```
Daltonism, also known as color vision deficiency (CVD), is a condition that weakens
```
```
the ability to perceive different colors as a result of faulty retinal photoreceptors (Almus-
```
```
tanyir, 2025). Confusion lines are mathematical formulations used to describe which col-
```
```
ors appear identical to an observer with dichromatic color vision (Stockman & Sharpe,
```
22
```
2000). Colors of equal brightness that lie along the same confusion line are perceived as
```
identical, and these lines converge at a single copunctal point, characterized, for example,
```
by coordinates x = 0.747, y = 0.253 in the case of protanopia (Wyszecki & Stiles, 1982).
```
This physiological limitation causes what can be referred to as “color conflict” in visual
communications – a failure whereby different messages are conveyed by colors that can-
```
not be distinguished by someone with CVD (Male et al., 2023). On such occasions, the
```
observer experiences a breakdown of perception because there is not enough chromatic
```
variability at right angles or spatial clues available to help overcome the conflict (Viénot et
```
```
al., 1999). It is known as perceptual collapse when the three-dimensional human visual
```
space is reduced to an extent of a two-dimensional plane devoid of any meaningful dif-
```
ferences among objects within it (Brettel et al., 1997). As a result, non-identical complex
```
stimuli reduce to simple homogeneous fields, thereby compromising the semantics of the
material in a systemic way and leading to an increased dependence on second-order vi-
```
sual signs during understanding (Viénot et al., 1999).
```
Perceptual collapse causes the visual system to rely on luminance contrast as it almost
loses all capacity of identifying edges and segmenting objects under low-contrast condi-
```
tions (Näsänen et al., 2001). Nevertheless, this dependence on luminance as a backup
```
is highly influenced by surrounding factors with special reference to the ambient illumi-
```
nation and glare that determine whether one sees in photopic or mesopic mode (Paulun
```
```
et al., 2015). For instance, clinical measurements show that decreasing the amount of
```
```
surrounding light (luminance) and the target’s contrast leads to a great reduction in the
```
eye’s resolving power and hence deepening the already existing problem in perception
```
(Onyszkiewicz et al., 2024). This deterioration is further accelerated by glare which is
```
characterized by scattering of light within the eye and complete wiping out of any remain-
```
ing luminance edge differences (Vos, 2003). It is worth noting that this effect of glare is
```
```
not the same across all wavelengths; there is also evidence that discomfort glare is much
```
23
more evoked by red or blue than by green or achromatic lights, thus falsifying the classical
approaches based exclusively on photopic luminosity functions in anomalous populations
```
(Jain et al., 2025). Therefore, there is often a total perceptual collapse among people
```
with color deficiency when they are confronted by static visual materials that seem clear
and easily understandable in normal laboratory conditions, especially during the day, and
under heavy glare of the sun.
To objectively measure color conflict and perceptual collapse, researchers have de-
veloped computerized Daltonism simulation models. The foundational phenomenological
model, which deduces dichromatic color confusions straight from objective colorimetry,
was established by Brettel, Viénot, and Mollon in 1997. In their approach, an algorithm
projects the three-dimensional LMS cone space for normal color vision stimuli onto the
“reduced stimulus surface” using a neutral axis and particular anchor stimuli obtained from
```
unilateral dichromats’ reports (Brettel et al., 1997).
```
With an aim to make digital video displays computationally efficient, Viénot, Bret-
```
tel, and Mollon (1999) modified the Brettel algorithm by collapsing its dual half planes
```
into one continuous plane. Although this enabled rapid verification of display legibility
through fast matrix multiplication, the approach was less accurate for tritanopic simula-
```
tions (Viénot et al., 1999). Addressing the limitations of these geometrical approximations,
```
```
Machado, Oliveira, and Fernandes (2009) introduced a physiologically-based, two-stage
```
model grounded in Hering’s opponent-color theory. Instead of using vector projection,
the Machado model represents the biological defect by shifting the spectral sensitivity
curves of the affected cones by small, continuous amounts, allowing normal color vision,
anomalous trichromacy, and dichromacy to all be simulated within one unified framework
```
(Machado et al., 2009). Although they employ advanced mathematics, these simulation
```
models have one major weakness in common: their purpose is limited to visualizing the
24
```
deficiency through destructive mathematical loss functions, rather than correcting it (Al-
```
```
mustanyir, 2025). While they indicate the areas where there is color dissonance from
```
the perspective of normal human beings like neurotypical designers, they cannot actively
remedy, adjust, or transform such data so that it could become distinguishable again for
```
those individuals who are color-blind (Male et al., 2023).
```
Image Processing, Convolutional Neural Networks, and Semantic Analysis
A strong image processing system which can function dependably under different en-
vironmental conditions is vital for accurately determining and changing the color data of
public view materials. Some basic methods like spatial filtering, change in colors spaces,
histogram equalization as well as edge detection form part of every initial stage in com-
```
puter vision (Gonzalez & Woods, 2022). Conversion of RGB to CIE L*a*b*, a perceptual
```
uniform space, is among the initial procedures that is critical to be carried out for persons
who perchance having a problem with CVD. This procedure creates an equalizing factor
within the data sets such that when one takes into account illumination, resolution, as
well as the nature of the photo sensor, the data would still appear comparable. With ref-
erence to the human perception of color, the CIE system offers a platform on which such
differences can be computed using the most advanced metric known as the CIEDE2000
```
formula (∆E00). The latter is a globally accepted approach for assessing colors, which
```
```
acknowledges known abnormalities ignored by earlier metrics (Luo et al., 2001; Sharma
```
```
et al., 2005). The formula serves two purposes; first, it aids in simulating how people with
```
color blindness perceive different colors. Secondly, it is also important in adaptive recol-
oring where it is determined whether or not two given colors can still be seen as different
```
after passing through a certain kind of deficiency (Machado et al., 2009).
```
```
Convolutional Neural Networks (CNNs) are used for object recognition and classifica-
```
tion in visual data after it has been processed into images by a preprocessing module.
25
These networks can identify different levels of hierarchy while observing an input sample,
beginning with edges and textures at the low-level followed by semantic concepts at the
high-level. This property of CNNs enables them to perform particularly well in object lo-
```
calization and segmentation (LeCun et al., 2015). As indicated by Jocher et al. (2023),
```
```
YOLOv8 (You Only Look Once, version 8) is now considered a leading CNN for detect-
```
ing objects quickly in real time among other similar frameworks available today, based
on its unique, one-step design. With the ability of processing an entire image at once,
YOLOv8 can predict bounding box, class and confidence all at the same time. This makes
it fast enough for use in edge devices with limited resources. Evaluation accomplished
on certain unique datasets reveals that YOLOv8 achieves state-of-the-art mean Average
```
Precision (mAP) figures at a real-time processing speed, but still keeps its relevance in
```
```
real-world scenarios that demand low latency (Varghese & Sambath, 2024).
```
Object detection specifies entire items while semantic segmentation gives each pixel
a class label. In other words, semantic segmentation can identify fine-grained delineation
```
of functionally distinct regions within a single image; for example, it can separate regions
```
that have different functionalities but look the same. Public signage and safety-critical
displays draw such distinctions for important reasons: the poster might have textual warn-
ings, color-coded hazard zones, directional arrows, as well as decorative backgrounds
that need special handling in terms of color-blindness adjustments. One architecture ad-
dressing this challenge is the DeepLabv3+, which utilizes atrous separable convolution
in a combined encoder-decoder structure that gathers contextual information at multiple
```
scales without compromising the continuation of edge details (Chen et al., 2018). With this
```
kind of pixel-level comprehension, the following framework can identify parts that commu-
nicate through color, such as danger symbols and hazard-related information on maps,
which will be re-enhanced while other non-important details will remain the same as be-
fore. For this particular stage, ACRA takes a lighter route toward the same goal, using
26
```
YOLOv8m to localize color-critical regions through bounding boxes (Jocher et al., 2023;
```
```
Varghese & Sambath, 2024) followed by Fuzzy C-Means clustering (Bezdek, 1981) to
```
break down color structure within each region - separating color-communicative regions
```
from non-informational ones without full pixel-level segmentation (Rigos et al., 2020).
```
A semantic-priority mapping paradigm emerges from integrating CNN-based detection
and semantic segmentation: it ranks image regions based on how much data they pro-
```
vide for addressing color vision deficiency (CVD) and then focuses computational effort
```
on parts where safety is at risk due to inappropriate colors. The approach is guided by
the semantic context of each region and is supported by some recent works on CVD en-
hancement that suggest improved recoloring at the regional level rather than globally for
```
any given image (Tsekouras et al., 2021; Choi et al., 2019). Once again, the CIEDE2000
```
metric is of utmost importance since it helps in conflict identification and also serves as
```
an objective for optimization. If any two colors are such that their (∆E00) is less than
```
the perceptibility threshold when simulated for CVD using CIEDE2000, then this poses a
problem that needs adjustment, but at the same time, it strives to find a recoloring which
will enlarge the distance and reduce the distortion among individuals with normal eyesight
```
(Troiano et al., 2008; Choi et al., 2019). In an accessibility study, even more evidence is
```
provided in support of these methods whereby elimination of color conflicts alone is not
seen as success. Success entails maintaining the aesthetic and semantic identities of an
```
original design, a feat achievable through the use of pixel-level semantic control (Schloss,
```
```
2023).
```
```
In conclusion, the merging of advanced image preprocessing (Gonzalez & Woods,
```
```
2022), some perceptually uniform color metrics (Luo et al., 2001; Sharma et al., 2005),
```
```
highspeed CNN detectors like YOLOv8 (Jocher et al., 2023; Varghese & Sambath, 2024)
```
```
and accurate semantic segmentation (Chen et al., 2018) can be used to create an an-
```
27
alytical basis for the development of a real-time and context sensitive color re-mapping
system. The literature reveals that integrating these elements into one framework can
detect well and change colors in line with human perception, addressing the core acces-
```
sibility needs of individuals with color vision deficiency (CVD) when interacting with public
```
visual materials.
CNN Detection Metrics and Threshold
```
The convolutional neural network (CNN) stage of ACRA, which uses the YOLOv8m
```
model for detection, is evaluated with respect to detection accuracy using the following
```
metrics: overall mAP50, mAP50-95, Precision, Recall, and F1-Score. The above-stated
```
criteria are used collectively to give an indication as to how well the system performs
```
based on the data fed into it (detection accuracy) and how dependable it is when put into
```
```
operation (operational reliability).
```
The main measure used to evaluate CNNs is the Mean Average Precision at IoU =
```
0.50 (mAP50), since it takes into account how precision and recall change with respect
```
to every level of confidence for each of the five detection categories. In object-detection
literature, the prevailing view is that the predicted bounding box should only be regarded
as a true positive if there is an overlap with the ground-truth annotation of not less than
```
fifty percent (50%). This is because using it as a criterion creates a reasonable compro-
```
```
mise that is greatly strict on the accuracy of localization; on the other hand, it is forgiving
```
```
on slight box offsets (Varghese & Sambath, 2024). YOLOv8 models are evaluated using
```
this single-threshold metric, which serves as a conventional reference point in applied
```
computer-vision research. Jocher et al. (2023) report it as the main criterion for as-
```
sessing detection quality under the Ultralytics YOLOv8 framework. Likewise, Alashrafi et
```
al. (2025), in a peer-reviewed benchmarking study of YOLO-based object detectors for
```
real-time IoT-integrated compliance monitoring, identify mAP50 as the standard baseline
28
metric for coarse localization assessment. For ACRA’s five-class custom dataset of ap-
proximately 2,000 images derived from Filipino institutional materials-a domain without
an existing labeled benchmark-a pass floor of 0.50 and a performance target of 0.70 are
calibrated as defensible thresholds. Values below 0.50 indicate that the model fails to de-
tect objects reliably and cannot consistently supply the re-encoding framework, whereas a
value of 0.70 is consistent with the level that applied YOLOv8 studies regard as sufficient
for domain-specific deployment. The training process is paused, and annotation quality is
checked if the total mAP50 is less than 0.40 upon completion of the first phase of training.
This is because such a level of performance shows that there is a problem with the way
data has been labeled consistently, and not that the model is weak.
The evaluation is further extended by mAP50-95 which takes the mean of the Aver-
age Precisions at ten IoU thresholds starting from 0.50 to 0.95 with a step size of 0.05.
With this strict measure, any predicted bounding box which locates well but has inaccu-
rate boundaries will be penalized. It is a good way to check whether or not the predicted
localization ROI boxes are spatially compact so as to hinder the re-encoding mechanism
```
from getting into pixels neighboring on, but off, the real semantic target (Alashrafi et al.,
```
```
2025; Jocher et al., 2023). According to Varghese and Sambath (2024), stricter over-
```
lap criteria significantly decreased mAP50-95 compared to mAP50, with values generally
falling between 40-55%, as indicated by mAP50-95 figures in custom-domain YOLOv8
research papers. Hence, this study will use 0.30 as the least acceptable value and aim
for a performance of 0.45. These ratios have been considered together with the fact that
```
there are five (5) categories to detect and the dataset comprises around 2,000 photos.
```
Precision indicates the ratio of correctly identified areas of interest to all predicted
```
bounding boxes. In such cases, there is a high price for errors; therefore, precision deter-
```
mines the frequency with which a system takes action based on false alarms, having an
29
```
effect on false positive errors, but not false negative ones (Alashrafi et al., 2025). In ACRA,
```
low precision makes the model see regions of interest in the surrounding environment, like
background walls, additional details, as well as in empty spaces. The re-encoding frame-
work receives these false positive detections and applies color optimization where it is
not necessary because the information content of such zones is not related to their color.
This way of operating under the system’s naturalness-preservation mode can decrease
naturalness and also lead to possible visual distortions among people with normal color
perception. To minimize the risk of cross-contamination, a minimum acceptable precision
of 0.60 is employed. Nonetheless, a target precision of 0.70 ensures that color enhance-
ment remains semantically accurate across the majority of processed images.
The Recall indicates the percentage of actual areas of interest that the model could
identify in the test data. It is seen as the other side of the precision coin related to safety,
since failure to detect targets leads to areas without enhancement. In ACRA, each false
negative equates to a region excluded from the color re-encoding process, leaving it in-
accessible to individuals affected by deuteranomaly or deuteranopia. This interpretation
is supported by accessibility literature, stating that when a color-conflict region goes un-
detected, it is like those users who need the accessibility enhancement most have been
```
denied it (Male et al., 2022; Almustanyir, 2025). Based on this, ACRA uses a minimum
```
recall threshold of 0.55 and aims for a performance target of 0.65, which aligns well with
recall statistics in the literature for custom-domain YOLOv8 detection tasks. When recall
falls below 0.60 for the exclude-person class, the confidence threshold is lowered to 0.30
by default, since it is considered a more significant operational failure than generating a
false-positive detection on a background object.
F1-Score, which represents the combination of detection Precision and Recall, is an-
other way of measuring whether or not a model detects objects properly. It is important to
30
note that a model can have high precision and still miss many valid detections, and vice
versa. Nevertheless, neither of these two metrics on their own would show that there is
an imbalance. Given that the F1-Score is a function of precision and recall rather than a
separately defined measure, it follows that the threshold for it must be calculated using
those for its composing metrics. By finding the harmonic mean of the minimum precision
```
threshold (0.60) and the minimum recall threshold (0.55), an implied pass floor of about
```
0.57 is obtained. On the other hand, calculating the harmonic mean of target precision
```
(0.70) and target recall (0.65) provides an implied performance target of around 0.67. Al-
```
though these values are derived, they are still mathematically in line with the set precision
```
and recall thresholds; unlike the earlier drafts that had a rounded figure of 0.60, which
```
```
was a bit stricter than this (Varghese & Sambath, 2024; Alashrafi et al., 2025; Jocher et
```
```
al., 2023).
```
In conclusion, ACRA does not give each class its own detection threshold. Instead, it
```
uses the same overall mAP50 standard for all five detection classes; namely roi-object,
```
roi-text, roi-color, roi-symbol, and exclude-person. This follows what is now called best
practice in the industry for commercial-level object detection systems, whereby one over-
all mAP50 is used to judge whether the model is ready. According to this convention,
an mAP50 above 0.50 is generally seen as suitable for production deployment, while
anything above 0.70 denotes excellent performance, especially in relation to the given
```
domain (Gad et al., 2025). Real-time systems with a detection accuracy trade-off for in-
```
```
ference speed enhancement often have lower performance ranges of about 0.30 to 0.50;
```
however, this does not apply in the case of ACRA’s offline-capable re-encoding framework
```
(Gad et al., 2025). Applying a single overall threshold also reflects the operational design
```
of ACRA, in which all five detection classes contribute to the same re-encoding decision
chain and therefore require a consistent level of detection reliability. ACRA, therefore,
uses a lowest limit of 0.50 for the mAP50 as a whole, with a performance target of 0.70
31
that is spread evenly among all five classes. This position is supported by the industry
```
convention as summarized by Gad et al. (2025) and, on the other hand, also takes into
```
```
account custom domain calibration contributed by Varghese and Sambath (2024).
```
Adaptive Color Re-Encoding Techniques
Various computational techniques have been used in the past to enhance the accessi-
```
bility of images to individuals with color blindness; they tried to achieve a trade-off between
```
how easily the modified colors could be distinguished and the natural appearance of the
images. The first strategies for recoloring were seen as reducing dimensions where peo-
ple applied linear transformations of projecting color clusters into a dichromat’s restricted
```
gamut while attempting to maintain overall luminance consistency (Rasche et al., 2005).
```
Nonetheless, applying these global changes required extensive calculations, often result-
```
ing in unnatural visual distortions across the image (Kuhn et al., 2008). To overcome
```
such algorithmic bottlenecks, researchers developed contrast enhancement models that
employ mass-spring optimization and treat colors as particles of matter to separate dis-
sonant tones, maintaining overall color integrity and minimizing deviation from the original
```
palette (Kuhn et al., 2008).
```
Later investigations showed that changing luminance is more effective for making
things easily distinguishable than making extreme changes in chroma, as it manages
```
to separate the visual components while maintaining their original colors (Tsekouras et
```
```
al., 2021). At the same time, recoloring techniques that depend on perception arose.
```
These methods modify the hue channel by taking into account the geometry of the confu-
sion line. They work by moving only some of the conflicting components to vacant points
on the CIE 1931 chromaticity diagram instead of changing them all into a uniform color
```
as done before (Rigos et al., 2020). Physiological and environmental factors exacerbate
```
the collapse of perception, a recognition that has driven researchers to develop more
32
```
adaptive solutions. This led to the development of Situation-Specific Models (SSMs) that
```
determine a user’s precise color perception capacity in situ, so recoloring algorithms can
be flexible enough to accommodate all viewing-condition peculiarities and overcome dis-
```
play hardware issues (Flatla & Gutwin, 2012).
```
Regardless of these efficiency gains from algorithms, the main challenge engineers
face in making things easily accessible at present is ensuring that users receive the same
```
message as originally intended and that no meaning gets lost along the way (Jiang et al.,
```
```
2023). In visual communication, color is based on something people see first. It depends
```
greatly on “assignment inference,” where some colors mean things like culture, hierar-
```
chy, or danger information that matters (Schloss, 2023). These important signals may be
```
flipped in meaning or made ineffective through indiscriminate recoloring algorithms. For
example, changing the color of a red regulation sign or a hazardous waste container from
one confusing color to another non-confusing one may fix a problem of mathematical con-
trast, but at the same time it wipes out the semiotic caution inherent in the initial shade
```
(Almustanyir, 2025).
```
Similarly, cognitive anchors are created through data visualization encodings and cer-
tain brand colors, which, when changed by algorithms, hinder users’ understanding and
```
go against the memory color effect (Nuñez et al., 2018). Therefore, it is important to keep
```
the images looking natural, which involves making sure that there is little difference in how
the original and recolored pictures appear. If this is not done well, it may make the image
```
look poor and undo the style the creator intended (Tsekouras et al., 2021). Empirical
```
evidence from research on recoloring aids shows that it is important to keep some of the
psychological reaction factors that are tied to the original colors chosen by the designer
and are related to vision, such as activity level and visual temperature, so as to promote
```
fair and accurate user experiences (Flatla et al., 2013).
```
33
Recent advancements in artificial intelligence have been employed to manage the con-
flict between chromatic discriminability and semantic preservation. This has led to a shift
in paradigm from global pixel manipulation to context-aware, non-local color enhancement
```
(Lin et al., 2025). Continuous severity scaling and perception-guided diffusion have been
```
integrated into generative architectures and deep learning frameworks such as CVD-GAN
and ColorAssist. With these, the systems produce customized outputs which are consis-
```
tent with how humans see them and are not only based on mathematical models (Jiang
```
```
et al., 2023; Lin et al., 2025). Convolutional Neural Networks (CNNs) can be applied in
```
semantic segmentation to give the intelligent algorithms the ability to separate particular
important data from the general background noise. Through this, it is possible to increase
```
local contrasts while keeping the wider visual context as it is (Rigos et al., 2020).
```
```
Color Difference Metrics (CIEDE2000)
```
```
Troiano et al. (2008) stated that, to cater for color vision deficiency using computational
```
methods, it is important to have a way of measuring color differences that is unbiased and
perceived in a similar manner by the human eye. The historical development of color
difference metrics started with CIE76, utilizing unweighted Euclidean distances in the
CIELAB space. Nevertheless, this measure was flawed in that it assumed a consistent
perceptual space and greatly exaggerated dissimilarities for colors with a high saturation
```
and chroma (Luo et al., 2001). Positional weighting functions were added in later mod-
```
els, for example, CMC and CIE94, to adjust discrimination ellipses with regard to their
exact positions within the color gamut. Nonetheless, they maintained some very serious
weaknesses within their structures. It is important to note that these two models made
an erroneous assumption that every chromatic ellipse is aimed at the neutral origin, a
```
hypothesis that was proved wrong by all experimental data available (Luo et al., 2001).
```
In order to address these continuing spatial distortions, the International Commission on
34
```
Illumination formulated CIEDE2000 (∆E00), which serves as the standardized physiologi-
```
```
cal color difference metric in both trade and academic sectors (Luo et al., 2001). Instead
```
of just measuring geometric distances, the CIEDE2000 formula determines color vari-
```
ance using very complex modified differences of lightness (∆L′), chroma (∆C′) and hue
```
```
(∆H′) (Sharma et al., 2005). In order to deal with the fact that human visual sensitivity
```
is inherently non-uniform, each of these component differences is divided by specialized
```
weighting functions with parametric factors of (kL, kC , kH ) set by the user to overcome
```
```
some physical viewing conditions like texture or background separation (Sharma et al.,
```
```
2005). On top of that, it is very important that the formula contains a parametric enhance-
```
```
ment factor referred to as the rotation term (RT) which makes a great contribution towards
```
```
achieving true perceptual uniformity; this factor compensates for the strong dependence
```
on hue angle observed in the blue area and rotates the mathematical discrimination el-
lipses so that they are in accordance with human vision whereas previous metrics consis-
```
tently fell short on this aspect (Sharma et al., 2005).
```
CIEDE2000’s architectural corrections give it clear empirical advantages over earlier
metrics, especially in how it handles low-chroma and near-neutral regions. The intro-
duction of a non-linear scaling function which extends the red-green axis for colors near
true gray by CIEDE2000 eliminates the overestimation of chromatic differences in neutral
tones that was common in history. It achieves statistically superior alignment with human
discrimination thresholds than its predecessors such as CIE94, as reported by Melgosa et
```
al. (2004) in their study on this issue. Due to this unique property of CIEDE2000, it is now
```
recognized as a vital tool in determining the quality of digital accessibility enhancements,
since one can mathematically ascertain whether a daltonization or recoloring algorithm
preserves necessary visual contrast or instead degrades semantic color relationships
```
(Choi et al., 2019). In physiological simulation models of dichromacy, researchers use
```
the ∆E00 distance between neighboring interface elements to determine how severe the
35
perceptual collapse is, in an unbiased way. This indicates that a visual cue is considered
empirically inaccessible when the resulting color difference is below the level of detectabil-
```
ity (Troiano et al., 2008).
```
Consequently, CIEDE2000 is heavily utilized in modern color enhancement research
as a boundary constraint and optimization index to guide algorithmic interventions. The
∆E00 formula was employed in creating precise confusion line databases by Choi et al.
```
(2019). As a result, their assistive system could shift only the specific pixels causing
```
a CVD conflict, while keeping those shifts as close as possible to the original design
```
in mathematical distance. Troiano et al. (2008) also utilized CIEDE2000 as the fitness
```
```
function in their evolutionary genetic algorithms for the automatic generation of user in-
```
terface palettes, which would be highly distinguishable to individuals with red-green color
blindness while maintaining aesthetic harmony. Contemporary assistive technologies can
guarantee mathematically verifiable improvements in Daltonic observers’ ability to differ-
entiate between various colors because they rely on the ∆E00 metric when evaluating the
```
systems (Choi et al., 2019).
```
```
CIE76 (∆E∗ab) as a Fast Pre-Check Metric
```
Detecting color conflicts, validating re-encoding outcomes, and scoring naturalness
preservation can be effectively done using CIEDE2000 since it provides a highly accurate
and perceptually uniform measure. However, there is a need at times for a less complex
metric where computational efficiency becomes important, and this may require fast ini-
tial filtering at the conflict detection stage. Compared to CIEDE2000, the CIE76 metric
```
(∆E∗ab), which determines the Euclidean distance between two colors in CIELAB space,
```
is simpler computationally and thus ideal for first-pass screening prior to thorough ∆E00
```
analysis (Proskuriakov et al., 2021).
```
36
```
ACRA employs CIE76 in its two-pass hybrid conflict-detection scheme; this means
```
that initially, a fast CIE76 pre-check is used to single out candidate cluster pairs, while
subsequently CIEDE2000 is applied to ascertain if there was any perceptual collapse.
Such progressive filtering aligns with a well-known practice in computer vision, wherein
CIEDE2000’s computational expense is handled by initially using a less expensive mea-
```
sure to prune down candidates for applying the complete formula (Pereira et al., 2020).
```
CIE76 is not the pass/fail metric for Naturalness Preservation. The formal naturalness
score is computed exclusively with CIEDE2000 on FCM cluster centers in normal-vision
```
(non-simulated) space. By assigning speed computation in conflict detection to CIE76
```
and using CIEDE2000 for every evaluation threshold, the system maintains perceptual
accuracy in deciding moments that make the system either pass or fail, while remaining
responsive on the server end in terms of detection.
Cloud-Based Processing for Computationally Intensive Vision Tasks
Computer vision frameworks that depend on deep learning inference increasingly of-
fload computationally intensive tasks to cloud servers rather than performing them on
the client or capture device. It is practically impossible to do high-accuracy inference
with CNNs, load large models, or carry out iterative optimization without having enough
processing power. Specifically, one requires substantial memory, continuous computing
capabilities, often with the aid of GPU acceleration, which are not easily attainable on
budget or consumer-level hardware. In an extensive review of architectures used in de-
```
ploying machine learning on different platforms, Jouini et al. (2024) observed that with an
```
increase in dataset sizes and complicated models, it becomes less feasible to utilize low-
resource devices for hosting the expanding artificial intelligence functions. Nevertheless,
they argued that offloading to the cloud is a proper and scalable solution for ML inference
tasks.
37
This design choice is further reinforced by the broader literature on cloud-assisted im-
```
age processing. Ali et al. (2024) illustrated the suitability of using either the client-side or
```
local devices as data gathering points, but emphasized the role of the cloud server as the
right place for processing image data through machine learning. Their findings confirm
the hypothesis that it is possible to separate data submission from computation taking
place at the server-side while maintaining a coherent structure that supports reliability
and effective inference even with increased amounts of data.
Synthesis
Based on the reviewed literature, there is a general agreement that color vision defi-
```
ciency, especially the Deutan-type which is common among males globally (about 5% of
```
```
males), and estimated to affect around three million Filipino individuals, results in a well-
```
documented compression of the red-green perception among those who are affected,
```
while leaving luminance sensitivity largely intact (Almustanyir, 2025; VisionCenter, 2025;
```
```
ColorblindGuide, 2024). This physiological asymmetry is compounded by the near-total
```
absence of CVD-aware design in Philippine public visual materials: the color-coded sys-
tems mandated across government agencies - PAGASA’s tri-color rainfall alert gradient,
the Department of Health’s waste segregation scheme, and DPWH and metro rail nav-
igational signage - each rely on color distinctions that fall directly within the Deutan
```
confusion zone (Apostol et al., 2022; Engeset et al., 2022). The 2024 revised Implement-
```
ing Rules and Regulations of Batas Pambansa Bilang 344 now contains provisions on
luminance contrast for some architectural features, yet it does not include any compu-
tations for solving or checking the compliance of color combinations used in institutional
```
materials. This entails a legislative gap that is both technical and civic in nature (NCDA,
```
```
2024). According to Tapang and Espineda (2024), individuals with CVD in the Philippines
```
experience difficulty moving around freely in the urban environment of Metro Manila on
```
a daily basis. Male et al. (2023) also show that being blind to certain colors can lead
```
38
to psychosocial problems like leaving out jobs, feeling emotional pain, and isolating from
others, which are experienced more by school-going children and adults in their prime
age. Hence, it can be said that inclusive public visual design goes beyond being a techni-
```
cal issue; it relates to fairness and justice.
```
The simulation model literature traces a progression toward greater physiological fi-
delity, yet reveals a shared and critical limitation. The continuous spectral-shift framework,
```
physiologically grounded and developed by Machado et al. (2009), replaced the simpli-
```
```
fied versions of the projection model of Brettel et al. (1997) initially modified by Viénot
```
```
et al. (1999) for computational efficiency. This new framework allows for simulating how
```
humans with normal vision see things as well as those with anomalous trichromacy and
dichromacy under one umbrella model. Regardless of their complexity, these three frame-
works function as diagnostic tools that show perceptual collapse by means of destructive
```
loss functions but do not produce any correcting vision (Almustanyir, 2025; Male et al.,
```
```
2023). This distinction between simulation and enhancement defines the most conse-
```
quential gap in the current body of literature. All the developments on re-encoding meth-
```
ods beginning from global linear transforms (Rasche et al., 2005), mass-spring contrast
```
```
optimizations (Kuhn et al., 2008), and moving towards luminance prioritization and con-
```
```
fusion line guidance techniques (Tsekouras et al., 2021; Rigos et al., 2020) have led to
```
certain conclusions. They state that adjusting luminance in a perceptually uniform color
space is better for Deutan separability than rotating hues, while maintaining naturalness
```
as close to the original as possible, so as to avoid semantic distortion (Schloss, 2023;
```
```
Jakovljev et al., 2025; Sinitsyna, 2025). Nevertheless, no known system has ever com-
```
bined such physiological modeling of re-encoding strategies and applied them to Philip-
pine institutional materials.
A second gap lies in the near-total absence of semantic awareness in existing color
39
```
accessibility tools. As Jamil and Denes (2024) demonstrated, universal high-contrast
```
operating system modes - the most widely deployed current intervention - frequently
destroy meaningful visual cues by applying indiscriminate contrast transformations across
the entire image field, a failure mode that is especially pronounced for complex materi-
als such as multi-zone evacuation maps or tri-color alert posters, where different image
regions carry fundamentally different informational priorities. It is directly addressed in
the literature on CNN and semantic analysis: Evaluations of YOLOv8 by Varghese and
```
Sambath (2024) and Jocher et al. (2023) reveal that the model attains high identification
```
accuracy for specialized domain datasets while operating in real time, which is feasible
```
for cloud deployment. The studies conducted by Tsekouras et al. (2021), Choi et al.
```
```
(2019), and Rigos et al. (2020) demonstrate that implementing re-encoding strategies
```
targeting only specific areas of semantic relevance, as opposed to modifying the entire
image, leads to better visual results. Within this paradigm, the optimization objective and
```
conflict detection threshold are embodied by CIEDE2000 (∆E00) – a tool that identifies
```
colors which cannot be perceived as different by those with Deutan deficiencies, for sub-
```
sequent adjustment aimed at increasing the inter-color distance; whereas CIE76 assists
```
in this process by providing an initial stage that is computationally cheap and reduces the
```
number of potential color pairs to be validated later on through CIEDE2000 (Luo et al.,
```
```
2001; Sharma et al., 2005; Choi et al., 2019; Pereira et al., 2020). The integration of
```
these two metrics as a dual evaluation framework ensures that re-encoding outputs are
assessed against both accessibility improvement and visual fidelity simultaneously.
The compounded gaps are directly dealt with by ACRA through four combined inputs,
which are unique according to the literature review. Primarily, the physiological simu-
```
lation model of Machado et al. (2009) is linked with a conflict evaluation layer based
```
on CIEDE2000 by ACRA to provide mathematically verifiable, perceptually uniform esti-
mates of re-encoding effectiveness. Secondly, the system incorporates semantic object
40
detection of YOLOv8m to prioritize high-value regions. This means that changes made
on the luminance axis of the LCH color space will not affect all parts of the picture equally,
but will only target those areas that contain valuable information. Perceptually consis-
tent regional segmentation is made possible by Fuzzy C-Means clustering in the CIELAB
space. Third, the system deploys entirely on a cloud-based FastAPI architecture - a
separation of client-side image submission from server-side inference validated by Jouini
```
et al. (2024) and Ali et al. (2024) as both practically necessary and structurally sound
```
for computationally intensive assistive computer vision systems. Fourthly and most dis-
tinctively, this framework takes into consideration the unique institutional color schemes
and regulatory visual materials in the Philippines, thereby filling a gap in research related
to both technology and civic life. When combined, these elements form the first docu-
mented integrated, semantic-aware cloud system for re-encoding of colors for those with
color blindness, specifically tailored to public materials in the Philippines. This means that
ACRA goes beyond being a study input and takes the form of an example that can be
followed in making evidence-based decisions about visual accessibility policy.
41
CHAPTER 3 - METHODOLOGY
This chapter presents the research design and the methods used by the researcher
in conducting the study. It includes a discussion on the research methods used, research
instruments, data-gathering procedures, and statistical treatment of data.
Research Method
This study uses an applied developmental research design, employing quantitative
techniques to evaluate computational performance and quantitative survey-based method
to assess the user-based system. The intent behind this study is not to produce theories
```
but to develop, build, and evaluate Adaptive Color Re-Encoding Algorithm (ACRA) – a
```
fully computational system. Through a two-tier framework which involves objective and
subjective evaluations, the study evaluates ACRA. The objective aspect is explained with
the use of math-defined metrics while the subjective aspect involves perception evaluation
whereby an instrument aligned with ISO/IEC 25010, described later on in the chapter, is
used for this purpose and contains a Likert scale. The objective tier comprises CNN de-
tection performance - Precision, Recall, F1-Score, mAP50, and mAP50-95 - together
with re-encoding performance metrics - ∆E00 color-difference improvement, conflict res-
olution rate, and naturalness preservation. The objective tier is set up and documented in
this chapter. As for the subjective tier, it is structurally a part of the assessment stage that
follows the completed cloud deployment. This shows a positivist perspective in action,
whereby the effectiveness of a system is seen in relation to meeting numerical criteria
under controlled test conditions.
The development process is grounded in an Iterative and Incremental Software De-
```
velopment Lifecycle (SDLC), which is aligned with Agile principles. This model was se-
```
42
lected for ACRA because its two principal components - the YOLOv8m convolutional
neural network and the adaptive re-encoding framework - were developed in parallel
and closely interdependent, necessitating a lifecycle structure capable of managing over-
lapping work streams and enabling evidence-based adjustments across cycles. The de-
```
ployment target is a cloud-based FastAPI server (Hugging Face Spaces), which performs
```
all CNN inference, re-encoding computation, and database processing.
System Design
This section outlines the total architectural design of ACRA before continuing to component-
level detail. It covers the planning, requirements analysis, and design phases of the de-
velopment cycle, and presents the theoretical and conceptual foundations of the system
prior to the technical documentation in subsequent sections.
The development process is governed by an Iterative and Incremental Software De-
```
velopment Life Cycle (SDLC) - a model in which the system is developed and delivered
```
through successive cycles, each producing a working, assessable version refined on the
```
basis of results from the previous iteration. As Sommerville (2016) states, iterative devel-
```
opment enables teams to identify and resolve issues much earlier in the process because
evaluation takes place with each increment rather than only at the conclusion of the en-
tire development process. The governing iterative and incremental model applied to all
phases is illustrated in Figure 3.1.
43
Figure 3.1: Iterative and Incremental Development
```
(Sommerville, 2016)
```
Figure 3.1 shows the iterative and incremental development model used for ACRA.
The lifecycle starts with an initial planning phase which feeds into a central cyclical pro-
cess composed of five interdependent stages: planning, requirements analysis, design,
implementation and testing and evaluation. Solid, colored arrows show the continuous se-
quential flow amongst these stages, with a very significant feedback loop returning from
testing and evaluation back to the planning phase so as to enable metric-driven feedback
to determine the next steps in the iterations. Once an increment is completely realised
and validated, the process passes straight to the deployment box from the implementation
phase, marking the delivery of the final product.
Planning
```
Within the Iterative and Incremental Software Development Life Cycle (SDLC), the
```
planning phase defines the scope, team responsibilities, and tool selection that govern
each development cycle. In the case of ACRA, planning was conducted at the start of the
project and then reviewed at the beginning of each iteration to reflect the latest techno-
logical decisions and the system’s ever-changing requirements.
ACRA is scoped to develop single still-frame images from the Philippine public visual
44
material - especially traffic and road signs, institutional brochures, food packaging, infor-
mative maps and color-coded public announcements - for Deutan-type color vision defi-
ciency, encompassing both deuteranopia and deuteranomaly itself. The system does not
support video input or live streaming. In accordance with the data gathering rules for this
research, firsthand information was gathered through photographs taken by smartphones
within institutional premises situated in Quezon City, and also from materials that are put
for public view in different parts of Metro Manila. Additional data was obtained through
electronic files provided by the participating institutions. It is important to note that these
data gathering exercises were separate from the operation of the system, which can re-
ceive images uploaded via an internet browser. These parameters are consistent with the
scope outlined in the introductory chapter of the study.
Throughout the research period, different team members had different duties depend-
ing on their areas of specialization. The Machine Learning Lead was responsible for
developing the CNN architecture, training the model, and then transferring the trained
network to the server in ONNX format. As for re-encoding, the Re-Encoding Lead im-
plemented ACRA and handled mathematical operations in color space transformations.
It was the duty of the Data Collection Lead to plan and carry out image capturing and
the acquisition of soft copies for the purpose of creating datasets with uniformly labeled
images indicating their sources for further annotation. In addition, there was a Commu-
nications Lead who played a supporting role by guaranteeing that everything was going
according to plan in terms of dataset collection and any other necessary external matters
with the institutions. Lastly, there was a Documentation Lead whose work involved cre-
ating, improving, and archiving the thesis document via Overleaf to provide an account
of all technical inputs in an organized manner, while ensuring their proper presentation
within the manuscript itself.
45
The key tools and platforms selected for development are grouped by phase. For
```
Phase 1 (dataset development, model training and re-encoding framework): YOLOv8m
```
```
via Ultralytics trained on Kaggle using an NVIDIA T4 GPU environment; Roboflow for
```
```
dataset annotation and augmentation; Python served as the primary programming lan-
```
```
guage for the simulation and re-encoding framework; ONNX Runtime for model export
```
and Streamlit for rapid prototyping and framework validation during early development
```
cycles. For Phase 2 (real-time inference framework): FastAPI (Python) was deployed
```
```
on Hugging Face Spaces as the server backend; Supabase for authentication, image
```
```
storage and PostgreSQL database management; and React with Vercel for the browser-
```
accessible web interface. For data collection, images were captured using smartphones
and supplemented with institution-provided and publicly sourced softcopy materials.
In the planning phase, the researchers defined an initial activity schedule running from
February to May 2026, allocating preparatory activities within the expected project win-
dow. This plan indicates what was supposed to happen first: setting up the environment,
preparing for data collection, arranging the tools and platforms, assigning duties among
the team members, and developing the initial design of the system. These preparations
lead to implementation, training, and evaluation, which occur during other stages of the
SDLC as explained further. Planned activities over three consecutive months are repre-
```
sented by • • • in the Gantt chart below (Table 3.1) for the scheduling phase.
```
46
Table 3.1: Project Activity Schedule as Established in the Planning Phase
Activity / Milestone Feb 2026 Mar 2026 Apr 2026 May 2026
System Conceptualization &
Development Environment
Setup
• • •
Data Collection Planning and
Protocol Definition
• • • • • •
Tool and Platform Selection &
Environment Configuration
• • • • • •
Team Role Assignment and
Responsibility Distribution
• • •
Requirements Analysis and
System Scoping
• • • • • •
Initial System Design and Ar-
chitecture Planning
• • • • • •
Documentation and Thesis
Writing
• • • • • • • • • • • •
Requirements Analysis
The core problem ACRA addresses is the failure of existing public visual materials to
```
remain informative under color vision deficiency (CVD). Deuteranomaly and Deuteranopia
```
- the two most prevalent forms of CVD - cause red-green confusion, a color pair that ap-
pears throughout critical real-world information systems: traffic signage, pharmaceutical
labels, hazard symbols, and food packaging warnings. Existing accessibility interventions
fall into two inadequate categories. Uniform color modifications are carried out on im-
ages by global recoloring tools, as well as operating system filters such as Daltonize and
DaltonLens. This leads to image distortion for individuals with normal vision, since the
process does not consider which areas of the picture are color-critical. However, prede-
termined, readily usable content needs to be modified again at the point of origin and is
unable to incorporate any random photographs taken on site. Neither approach is suit-
able for a system that must accept unmodified photographs of existing public materials
and apply targeted, semantically scoped corrections through a cloud-based processing
framework accessible from any device.
47
The system requirements emerge directly from these problem constraints. ACRA, in
relation to its functionality, should perform the following: Firstly, it should be able to iden-
tify and locate important visual areas on any given image, especially where colors have
communicative value. Secondly, it should emulate the perception of Daltonism with re-
gard to user-inputted severity values ranging from anomalous trichromacy to complete
dichromacy. Thirdly, it should recognize those pairs of colors that appear alike under the
simulated conditions. Fourthly, it should rectify such pairs in a way that maintains the
picture’s inherent appearance for normally sighted viewers. On top of that, the system
should allow one to easily access it through any internet-enabled device without having
to first install anything or make changes to their operating system.
The system should meet the following non-functional requirements: The server-side
processing delay should be less than five seconds during the entire process of receiving
an image and sending back a corrected output. The overall response time accounts for
network conditions between the client and the FastAPI server hosted on Hugging Face
Spaces, which is an additional factor in the total response time. Detection accuracy must
meet a minimum mAP@0.5 of 0.50 and a performance target of 0.70, applied uniformly
across all five annotation classes. Supporting localization metrics require a minimum
mAP50-95 of 0.30, a minimum Precision of 0.60, a minimum Recall of 0.55, and a mini-
```
mum F1-Score of 0.57. Firstly, under color vision deficiency (CVD) simulation, the system
```
should be able to provide an improvement of ∆E00 greater than 15.0 for every ROI in the
context of the re-encoding framework. Secondly, it should solve more than 80% of the
conflicts that arise from flagged pairs. Thirdly, the corrected output should have a natu-
ralness and preservation score less than ∆E00 = 12.0 while being viewed by people with
normal vision, especially for graphical content. Supabase Row Level Security should be
used to enforce per-user path isolation for storing every user’s image data, such that a
48
user will not be able to see images or job files submitted by other users at any layer of the
system. The back-end server should carry out a scheduled deletion whereby it perma-
nently and automatically deletes uploaded images and their corrected versions every 24
hours. The system should not keep any image for processing beyond the session, except
when the user clearly directs it to do so. The combination of these constraints led to the
development of a cloud-based architecture with two stages. The first stage employed a
YOLOv8m CNN for semantic region localization, while the second stage contained an in-
telligent perception-aware module that re-encoded data and was hosted on Hugging Face
Spaces using FastAPI.
Table 3.2: Dataset Composition by Subject Category
Subject Category Image Count Primary Source
Safety & Emergency Protocols 178 Real-world photography / Digital
Format
Public Infrastructure & Naviga-
tion
129 Real-world photography / Digital
Format
Commercial & Health 41 Real-world photography / Digital
Format
Institutional & Educational Mate-
rials
906 Real-world photography / Digital
Format
Testing Null 20 Real-world photography / Digital
Format
Pre-Augmentation Total 1,274 images /
33,774 annotations
All sources combined Before
Augmentation
Post-Augmentation Total 3,312 images All sources combined After Aug-
mentation
Note. Dataset categories are organized by subject type and source, showing image counts
before and after augmentation.
In building the training dataset for the CNN stage, real-world photographs taken in
the Philippines of public visual content were primarily used. To augment this, some ed-
ucation and institution-related graphics were collected, supplementing the field-captured
images. The most valuable part of the dataset consists of real-world photographs and
materials, as they capture true differences in natural conditions, such as sunlight, photo
distance, and background elements that are not possible with common universal datasets.
49
Classes with minimal depiction in the field-captured photos are supplemented by educa-
tional graphics and institutional materials in annotation classes. The number of images
in the pre-augmentation dataset is 1,274, with a total of 33,774 annotations for all five
detection classes. Post-augmentation via Roboflow - applying horizontal flip, ±15° rota-
tion, ±5° horizontal and vertical shear, hue shift of ±10°, ±15% saturation and brightness
variation, ±10% exposure adjustment, up to 2.5px Gaussian blur, and up to 0.1% pixel
noise, with three augmented outputs generated per training example - the final dataset
```
expands to 3,312 images, split into a training set of 2,650 images (80%), a validation set
```
```
of 331 images (10%), and a test set of 331 images (10%).
```
Design
The design phase is not merely a conceptual placeholder but is implemented directly
as a distributed, cloud-based computational architecture that primarily focuses on improv-
ing perception at the cluster level. The end-to-end system comprises a web framework
with a responsive front-end client for user orchestration and a back-end written in Python
that can handle complex algorithms. Essentially, this core framework follows a two-step
computational procedure within the backend. In the first step, a conflicting representa-
tion is formed for the chromatic structures of images using semantic segmentation with
```
YOLO, normalization, Machado et al. (2009) simulation, projection onto CIELAB space,
```
fuzzy clustering, and finally identifying conflicts among cluster centroids. The second
stage then performs constrained re-encoding and full-image reconstruction by propagat-
ing optimized center shifts back to pixels. By being implemented, design decisions are
operationalized as fixed numerical constraints, deterministic module boundaries, and ex-
plicit pass/fail criteria. Therefore, the design remains methodological and becomes asyn-
chronously executable in a scalable cloud environment.
50
Theoretical Framework
The CNN stage of ACRA is built on YOLOv8m - the medium variant of the YOLOv8
```
single-stage object detection architecture developed by Ultralytics (Jocher et al., 2023).
```
YOLOv8 is a single-stage detector that performs bounding box prediction and confidence
scoring in a single forward pass, making it well-suited for accurate and efficient region
localization. The medium variant was selected for its 25.9 million parameter count, which
provides a strong balance between detection accuracy and computational feasibility within
the resource constraints of the system’s cloud-based training and inference environment.
This variant offers meaningfully higher detection quality than the nano and small variants
while remaining deployable without exceeding the available memory and processing con-
straints.
YOLOv8m consists of three structural components that work together to produce bound-
ing box predictions. The backbone - a CSPDarknet convolutional network - performs
hierarchical feature extraction, learning to identify edges, textures, shapes, and semantic
structures through successive convolutional layers at multiple spatial scales. The neck,
implemented as a C2f Feature Pyramid Network, combines these multi-scale feature
maps to ensure consistent detection quality regardless of whether a region of interest
appears large or small within the frame - a property critical for detecting both close-up
signs and distant signage within the same image. Specifically trained for the five-class
detection task of ACRA, the detection head makes predictions of bounding box coordi-
nates and confidence scores across 8,400 anchor points distributed within the 640×640
inference grid.
```
In line with Machado et al. (2009), the backend inference engine uses a severity-
```
interpolated simulation model that is explicit and functions in linear color space, not display
gamma space. Here, the code builds a severity matrix that represents the convex interpo-
51
lation of two matrices, namely the identity matrix and the deficiency-related LMS transform
matrix, while ensuring that severity remains within the range of zero to one [0, 1]. This ma-
trix is embedded into a full linear RGB transform via fixed Hunt-Pointer-Estévez matrices
```
(Hunt, 1991) and is reused both for full-image simulation and for simulated assessment of
```
individual cluster centers during optimization. The objective landscape, which determines
if two colors are perceived to have fused, is where the Machado framework is structurally
embedded, specifically with regard to Deutan or Protan types of observers.
In the server, the clustering module complies with the Fuzzy C-Means framework as
```
per Bezdek (1981). Nevertheless, it has been tailored to suit the particular needs of
```
image-scale efficiency and segmentation stability. For this, the following adjustments have
```
been made: (i) calculation of memberships from ratios of distances elevated to the expo-
```
```
nent 2/(m − 1), whereby m is set at 2.0, and (ii) updating of centers through membership
```
powers wm. Initialization uses k-means++ rather than random centroids, and optimization
stops when the maximum absolute membership change falls below 0.006 or after 40 iter-
ations. In cases where the images are large, clustering is done on a random subsample
of not more than 12,000 pixels. This is then projected onto all the pixels using chunked
full-membership recomputation, which maintains fuzzy memberships while keeping the
computational load for the cloud server manageable.
```
This perceptual discrimination criterion is based on the work of Sharma et al. (2005),
```
who proposed a two-fold approach for full CIEDE2000 implementation. The first step
involves using a quick CIE76 pre-check, while the second step is more complex and in-
cludes validation of detected conflicts using CIEDE2000 if the simulated ∆E value is less
than 20. This creates a hybrid detector-validator that operates in two passes: first, possi-
ble conflicting pairs are flagged through CIE76 filtering and then confirmed or otherwise
by CIEDE2000 calculations. The simulated center-pair ∆E increases serve as a measure
52
for assessing the progress of the optimization. The analysis of quality at the end will show
the way ∆E changed with time before and after, the percentage of conflicts resolved,
which is equal to the size of the initial set minus the size of the final set of conflicting pairs,
as well as naturalness retention that would be evaluated by employing CIEDE2000 on
cluster centers within normal vision space. While there is a pure CIE76 mode option for
use in cases of high priority and speed, the default and ultimate logic applies CIEDE2000
to determine whether any threshold has been passed.
Conceptual Framework
A decoupled end-to-end cloud framework forms the conceptual framework. Through
the client-side entry point, user uploads of images together with certain parameters for
```
the algorithms (such as severity, Deutan type, confidence threshold) are accepted and
```
sent off through RESTful APIs to the stateless backend. During the initial stage of pro-
cessing at the server, CLAHE-aided normalization and gamma inversion in linear RGB
are performed by the system. At the same time, it uses an ONNX-optimized YOLO model
```
to extract semantic regions; afterward, it simulates color vision deficiency (CVD) and con-
```
verts to CIELAB to create a perceivable feature space structure. Soft cluster centers
representing dominant color regions are produced by Fuzzy C-Means. These centers are
instantly verified in a simulated CVD environment to detect any paired colors that merge
together and fall under the level of distinguishability.
The cloud service clearly defines the roles at each stage. The first stage ends with the
generation of conflict pairs sets from the simulation of center distances. In other words, it
changes raw pixels data into conflicts graphs on cluster indexes which are further utilized
by the second stage. In this stage, any conflicting pairs are cleaned of artifacts that are
```
either very close to neutral or duplicates of one another; then they are ordered accord-
```
```
ing to their isolation precedence; finally, they undergo optimization within set-bounded
```
53
naturalness budgets. Therefore, in this implementation, there is a division between dis-
```
covery and intervention, as stage one (1) identifies where failures in perception happen
```
and stage two calculates bounded fixes for them using a thread pool executor so that it
does not hinder other web queries.
In stage 2, re-encoding does not involve modifying individual pixels directly but is
based on optimization carried out in multiple passes over cluster centers. The first and
second pass optimizations employ raising naturalness budgets, while an additional hue-
only pass with tighter angular control is applied on all leftover unresolved pairs. Every
```
modification passes through simulated color vision deficiency (CVD) space where it is as-
```
```
sessed using CIEDE2000; also, saturation has been limited to some level related to em-
```
pirical luminance-dependent chroma. Once all the updates on centers have converged or
used up their limits, then there is pixel-level reconstruction, which makes one interpolate
inverse distance weights of center movement, hence creating a smooth shift.
The framework is also made functional at the front-end interface where there are user
controls, display of four important image conditions, as well as handling of information
stored in the embedded database at the back end. Regardless of this interaction with
users, the core algorithm remains unchanged in this layer. However, it validates the con-
ceptual model as it fetches and displays both pre-enhancement and post-enhancement
behaviors, together with the organized JSON/CSV data, using the same simulation model
that is employed internally for optimization and assessment.
54
```
Figure 3.2: Conceptual Framework of Adaptive Color Re-Encoding Algorithm (ACRA)
```
The diagram above shows the complete structure of the adaptive color re-encoding
```
system, which is hosted on a cloud platform. It consists of two main levels; the Client
```
Tier also known as Frontend, and the Cloud Server Tier or Backend. In the client in-
```
terface, users upload images and set up color vision deficiency (CVD) parameters that
```
are sent through REST APIs to the backend. The backend functions independently and
asynchronously to first direct the image to a semantic region extractor, which is an ONNX-
optimized YOLOv8 model, then within itself, the core five-step adaptive algorithm frame-
work comprising preprocessing, CIELAB conversion, FCM clustering, conflict detection,
and re-encoding in that order. To conclude, the SQL database tracks jobs in the system,
```
while corrected image files and structured data (in the form of JSON/CSV) are generated.
```
These are then sent back safely to the frontend, where they help in visual evaluation on
the dashboard.
55
Implementation
In this phase of ACRA, an attempt is made to bring together the two parts, which were
developed separately – YOLOv8m CNN detection stage and ACRA re-encoding frame-
work. This subsection gives a brief overview of the implementation structure, followed by
the complete technical specifications and processing workflows in subsequent sections.
```
FastAPI (Python) was used for backend development and handles requests on image
```
uploads, execution of inferences, validation of requests, control of re-encoding and gen-
eration of metrics. Exporting of YOLOv8m model occurred under ONNX format and its
integration through ONNX Runtime, initializing the inference session only once but hav-
ing it used throughout all the coming requests so as to decrease overheads related with
repeated loading while at work.
Authentication, database operations, and temporary image storage were facilitated by
integration of Supabase into the system. Authentication features comprise login through
JWT, with an option for integrating Google OAuth. PostgreSQL is used for storing struc-
tured job records with detection outputs as well as calculated evaluation metrics contained
in JSONB format. To prevent data mixing during processing, every uploaded or corrected
image is linked to a storage path whose access is limited to a specific user. The produc-
tion web interface for the application was developed with React and had features such as
the ability to upload images, select parameters for deutan, view metrics, present a bound-
ing box overlay, and obtain corrected images in online mode through any conventional
browser. There is only one way to submit a single image, i.e., through manual file upload
using the web interface.
There is a stable interface agreement that links the identification and re-encoding mod-
ules in the integration design. In the CNN module, bounding boxes are generated based
on the coordinates of pixels in the initial image and then associated with appropriate class
56
labels and confidence scores. On its part, the re-encoding framework takes in the outputs
as well as the user-defined severity-level parameters, with each component operating in-
dependently of the other’s internal implementation. This ensures that each part can be
developed separately, tested in isolation, and not affect or depend overly on others during
implementation.
Testing and Evaluation
The testing and evaluation processes occurred side by side with implementation in cy-
cles, as stated in the iterative and incremental model of the SDLC. To ensure the system
was correctly implemented and integrated, tests were conducted at the component level
as well as end-to-end, and they took two phases to complete. Standard CNN performance
metrics were used to evaluate the YOLOv8m detection model in Phase 1, which happened
before deploying the entire system. These metrics included mean Average Precision at
```
IoU threshold 0.50 (mAP50), mAP50-95, Precision, Recall, as well as F1-Score. This
```
evaluation aimed at confirming the detection capability of the model. The re-encoding
```
framework, on the other hand, was evaluated with respect to CIEDE2000 (∆E00) and
```
```
CIE76 (∆E∗76) color-difference metrics. In Phase 2, integration testing was done in a real
```
environment to ensure that the detection stage and re-encoding stage function properly,
and that the back-end, which is meant for uploading images and running inference, is
performing well.
Assessment of software quality will involve applying the ISO/IEC 25010 quality model,
which examines attributes such as functional suitability, performance efficiency, interac-
tion capability, reliability, and security. Structured instruments like Likert-scale surveys
will be used for evaluation to determine the user-perceived quality. The chapter refers to
quantitative thresholds and evaluation instruments elaborated in the Testing and Valida-
tion Framework section, and these are also referenced accordingly.
57
Deployment
In the deployment phase of ACRA, the focus was on developing the operational host-
ing environment and runtime configurations for the finished system design. After imple-
mentation and integration, the system was deployed through a cloud architecture that
offered centralized processing, was accessible via browsers, and offered scalable opera-
tional management. Within the Hugging Face Spaces hosting platform, the FastAPI back-
end handles image uploads, runs the ONNX Runtime inference engine, carries out the
full ACRA workflow, and sends back amended images plus evaluation metrics. Through
Vercel, the frontend interface is deployed using React, enabling user access via common
desktop web browsers with no requirement for local installations. For authentication, Post-
greSQL database services and ephemeral image storage management, Supabase acts
as a centralized cloud platform.
The operational deployment configuration incorporates numerous cloud-based secu-
rity and data management mechanisms. User authentication is set up through Supabase
Auth using JWT-based authentication, with optional Google OAuth integration available.
```
Row Level Security (RLS) policies are enabled to provide per-user data isolation across all
```
uploaded images and processed records stored there. Images that have been uploaded
and then corrected are briefly kept in Supabase Storage and automatically removed after
```
24 hours through a scheduled deletion process executed by the backend server; thus
```
minimizing long-term storage exposure. Public HTTPS API endpoints are set up to sup-
port secure communication between the frontend interface and the cloud backend.
58
Data Collection and Preparation
The quality, diversity, and contextual realism of the training data all hinge on the reliabil-
ity of the semantic detection model in the ACRA system. In this investigation, images were
not taken from a specially assembled source but were combined from several sources,
represented by two different types of channels: field photos made on smartphones and
softcopy public visual materials either provided formally by partner institutions or available
in open-access network repositories. This combination was a deliberate methodological
choice. Field-captured images expose the model to the full, uncontrolled variability of
real-world conditions - differences in sensor characteristics, focal behavior, lighting, and
color rendering across devices - while institution-sourced and online softcopy materials
expand class coverage and introduce visual characteristics that are difficult to reproduce
through field capture alone. On the field-capture side, researchers used smartphones to
photograph safety labels, traffic and road signs, institutional brochures, public information
materials, and similar content as they naturally appear in the environment. On the soft-
copy side, select institutions made available printed or digital copies of their public-facing
```
materials; both were incorporated into the dataset alongside the field-captured images.
```
Both data streams were processed through the same annotation framework on Roboflow
before being used for model training.
Data Sources and Capture Conditions
59
Figure 3.3: Sample Data Collection Photos
The bulk of the images came from direct field capture using smartphones - the
researchers brought these devices to road intersections, public buildings, institutional
premises, and commercial areas where the kinds of materials the system is designed
to process actually show up in daily life. Using multiple capture devices also introduced a
useful layer of sensor-level variation - differences in color rendering, compression han-
dling, and dynamic range - that helps the model hold up across inputs from a range of
devices rather than a single source.
No attempt was made to standardize or control lighting during field collection. The
model is expected to operate across the full range of conditions encountered in real pub-
lic environments - bright outdoor sunlight, overcast sky, indoor fluorescent lighting, and
shaded or mixed-light settings were all captured and retained. The focal distance was
60
```
not fixed; the camera was positioned at a natural tilt of approximately 10 to 15 degrees
```
off perpendicular, which mirrors how a person would realistically hold a device when pho-
tographing a sign or posted notice. Images with mild soft focus, slight motion blur, or
surface glare were retained intentionally, on the basis that a model trained on imperfect
images is better equipped to handle imperfect real-world inputs. Only images that were
entirely unreadable - where no recognizable visual content could be extracted - were
removed from the set.
The second source was softcopy public visual materials formally provided by partner
```
institutions - Our Lady of Fatima University (OLFU), Quezon City government offices,
```
select Barangay offices, and other institutions - supplemented by materials obtained
from publicly available online repositories. These contributed institutional brochures, pub-
lic information displays, and educational graphics that would have been genuinely hard
to track down through field collection alone, either because they are not posted publicly
or because consistent access to them in physical environments could not be guaranteed.
The origin of each image - whether it was field-captured or obtained as softcopy from
an institution or online source - is kept on record so that the makeup of the training data
can be traced back at any point.
Recognizing that certain material categories were difficult to encounter through un-
planned field collection alone, the dataset was further supplemented through a controlled
physical capture process. Specific traffic signs and standardized warning symbols - cat-
egories with lower natural encounter frequency in the field - were freshly printed on var-
ious physical media, including A4 sheets and cardstock, and subsequently photographed
using the same smartphones used for the rest of the field data collection, under varied
conditions. The controlled approach helped cover more edge-case materials within the
specified categories without changing the way data was collected. On top of that, it in-
61
creased diversity in terms of surface texture and print medium, which enhanced support
for model generalization. In addition, photographs of screens and monitors served as
extra resources for some digital screen materials. The additional takes were labeled sim-
ilarly with regard to the same five-class identification scheme used in the original set.
Subject Categories and Dataset Composition
Figure 3.4: Data Distribution Summary
The photographs belonged in one of the four groups of materials. Safety and Emer-
gency Protocols, with items like evacuation plans and emergency signage, made up 178
images. Public Infrastructure and Navigation Materials, which included traffic and road
signs, contributed 129 images. The highest number of images was contributed by Insti-
tutional and Educational Materials, which were mainly brochures and other documents
meant for public consumption, totaling 906. Commercial and Health instances, such as
food packaging labels, added 41 images to complete the set, while 20 images were in-
cluded as a null background reference for testing purposes. Therefore, there were 1,274
62
images in total in the pre-augmentation raw dataset from all categories and both sources
combined.
Data Annotation
```
There are five annotation classes utilized by ACRA; each one relates to a certain
```
kind of visual area that aids in the re-encoding framework’s process. For roi-text and roi-
symbol, annotations are made on those which have colors. This means that any black
and white or completely colorless texts and symbols are not labeled because they carry
```
no color-conflict risk under color vision deficiency (CVD) simulation, and hence the re-
```
encoding framework would not be activated by them even if detected.
Table 3.3: Annotation Class Definitions for the ACRA Dataset
Class What It Covers What to Exclude
roi-object Full outer boundary of a sign, label,
or packaging unit as one complete ob-
ject
Backgrounds, uncolored sur-
faces, regions fully covered by
more specific boxes
roi-text All text, letters, numbers, and al-
phanumeric content visible in the
frame, provided the text appears in
color
Completely unreadable text
```
(100% glare, total darkness)
```
and black or white and fully
achromatic text
roi-color Regions where color itself is the entire
message - colored panels, bands,
and zones where color carries mean-
ing independent of text or symbol
Incidental or decorative colored
surfaces where color carries no
communicative function
roi-symbol All icons, pictograms, graphic sym-
bols, and government icons where the
symbol carries meaning, provided the
symbol appears in color - hazard tri-
angles, medical crosses, emergency
exit pictograms, government seals, of-
ficial insignia, and any symbol regard-
less of origin
Logos and brand marks where
```
color is purely decorative; no
```
```
color to correct; black or white or
```
fully achromatic symbols
exclude-person Any real human visible in the frame -
full body, partial body, face, or hand
Cartoon or illustrated human fig-
```
ures on signs (label as roi-
```
```
symbol); animals; clothing with-
```
out a person attached
63
```
Table 3.4: Per-Class Annotation Distribution (Final Dataset)
```
Class Annotation Count Percentage of Total
roi-text 22,241 65.9%
roi-symbol 6,183 18.3%
roi-color 2,726 8.1%
roi-object 1,929 5.7%
exclude-person 695 2.1%
Total 33,774 100%
Roboflow is a platform on the internet that enabled the researchers to do all the mark-
ing needed for the ACRA CNN dataset. It offers facilities such as uploading images,
adding annotations with bounding boxes, image augmentation, and exporting datasets
that can work well with YOLOv8m. The full dataset consisting of 1,274 images was an-
notated by the researchers. These images were uploaded in batches that followed the
order of the subject categories. Before the labeling, there were only five confirmed class
names, written in lowercase letters with a hyphen included in each name - otherwise
any difference in capitalization might lead to the creation of a new class by Roboflow
instead of linking it to the existing one, which would corrupt the class distribution unno-
ticed. The annotators received the uploaded images for annotation, with a quality check
done after every 100 images labeled to detect any omitted labels or tight/loose bounding
boxes. From this, an aggregate of 1,274 figures was obtained that were properly tagged
in the end, together with 33,774 other similar annotations for different objects across five
classes.
64
Table 3.5: Annotation Decision Reference
```
Situation Action Class(es) Used
```
Full stop sign with text and
red background
Three separate tight boxes roi-object + roi-text
- roi-color
Hazard warning triangle sym-
bol
One tight box around symbol
only
roi-symbol
Government seal or official in-
signia on a sign
One tight box around the seal roi-symbol
Any visible text regardless of
color
One tight box around the text
region
roi-text
Person holding a product be-
ing photographed
Two separate boxes - one
per subject
exclude-person +
roi-object
Green running man on exit
sign
One tight box - graphic sym-
bol, not a person
roi-symbol
Cartoon person on a warning
sign
One tight box - illustrated
figure is a symbol
roi-symbol
Sign partially cut off at image
edge
Box over visible portion only
- do not skip
Appropriate class
Sky, road, wall, floor, grass Never label - always back-
ground
Do not label
Completely unreadable im-
```
age (100% glare or darkness)
```
Delete the image from the
dataset
N/A
Six rules govern all annotation work regardless of annotator. Boxes must be drawn
tightly, with edges nearly touching the boundary of the object - loose boxes with large
margins teach the model incorrect object extents and directly degrade localization ac-
curacy. All important areas should have labels, even the little ones that appear on the
background. This is because if some labels are not included, the model will consider
them part of the background during training, which will lower the recall rate. Different
regions get different boxes: if there are three signs hanging on a single pole, then three
```
separate roi-object boxes are required; also, one front label box together with one side
```
warning label box should be used for such a product. Partial regions visible at image
edges are labeled over their visible portion and not skipped. Background elements -
sky, road, wall, floor, grass - are never labeled under any class. The exclude-person
class is always applied when any part of a real person is visible, regardless of whether
65
the person is the subject of the photograph.
Roboflow augmentation was applied to expand the dataset and introduce realistic vari-
ation after annotation was complete, quality-reviewed and checked. This framework for
augmentation uses the transformations below:
Table 3.6: Augmentation Parameters Applied in Roboflow
Augmentation Parameter
Horizontal flip Applied
Rotation ±15◦
Shear ±5◦ horizontal and vertical
Hue ±10%
Saturation ±15%
Brightness ±15%
Exposure ±10%
Gaussian blur Up to 2.5px
Noise Up to 0.1% of pixels
Outputs per training example 3
The changes imitate different capturing environments, which include changes in light-
ing, slight changes in the way the camera is positioned, and covering only a fraction,
without needing to shoot again for this. The exported dataset used YOLOv8m PyTorch
TXT format, which gave rise to a data.yaml file with the train, valid, and test image and
label folders. Prior to commencement of training, it was ensured that in data.yaml, nc=5
and all five class names were properly aligned as per the annotation project.
66
Figure 3.5: Annotated Sample Image in Roboflow
Figure 3.5 illustrates a captured real-world street scene, with bounding box annota-
```
tions applied across the five defined ACRA classes. A roi-object annotation (purple)
```
```
marks a no-U-turn regulatory sign mounted on a post, while a roi-color annotation (or-
```
```
ange) captures a decorative green "SPEN" lettering installation along the roadside -
```
where color itself serves as the primary visual signal. The readable text region has been
```
identified and labeled through an roi-text annotation (red). Also, there is a directional road
```
```
sign indicating routes over which extra roi-symbol annotations (blue) have been added,
```
and the arrow icons are annotated apart from everything else due to their different se-
mantic roles. The people and tricycle in the lower-left corner were each tagged under
the exclude-person class - partial figures included - so they get screened out before
ACRA begins its analysis. This image alone captures nearly all five annotation classes
in one frame, which reflects just how layered real-world scenes can get and why careful,
deliberate labeling was necessary throughout the dataset.
67
CNN Model Development
Model Architecture
YOLOv8m, the moderate version of YOLOv8 developed by Ultralytics for single-stage
```
object detection and having about 25.9 million parameters (Jocher et al., 2023), is what
```
the ACRA CNN stage employs. This edition of YOLOv8m provides localization accuracy
detection at the level required by ACRA for its five-class semantic task, while remaining
operable through the FastAPI server, which is in turn hosted by Hugging Face Spaces.
Given that the deployment is server-side, it is logical to choose the medium variant instead
of the lighter YOLOv8n or YOLOv8s: In edge or on-device inferences, smaller models are
preferred due to limited RAM and processing power, but in a cloud server environment
these limitations are completely eliminated, and hence the more capable medium variant
can be used without causing any delays. YOLOv8m, as stated by Varghese and Sambath
```
(2024), continually outperforms its lighter versions in terms of mAP50 on custom domain
```
```
datasets. In addition, Alashrafi et al. (2025) concluded that for multi-class detection tasks
```
that need accurate positioning and are deployed in a stable manner on server-grade ma-
chines, the preferred baseline is the medium-sized YOLO models.
The architecture consists of three structural components working in sequence:
68
Table 3.7: YOLOv8m Architecture Components and Their Roles in ACRA
Component Role Key Property
```
Backbone (CSP-
```
```
Darknet)
```
Hierarchical feature extraction
through successive convolu-
tional layers
Learns edges, textures, shapes, and
semantic patterns at multiple spatial
```
scales; pretrained on COCO 80-class
```
dataset
```
Neck (C2f + FPN) Combines multi-scale feature
```
maps from the backbone
Ensures detection quality is main-
tained for both large close-up regions
and small distant regions in the same
frame
Detection Head Predicts bounding boxes and
confidence scores across 8,400
anchor points in the 640×640 in-
ference grid
Trained from scratch for ACRA’s 5-
class task - output layer is incompat-
ible with pretrained weights and must
be retrained
The following diagram illustrates the flow of an input image through the three compo-
nents to produce bounding box predictions.
Figure 3.6: YOLOv8m Architecture Diagram
69
Training Process
The training process took place in Kaggle Notebooks and made use of an NVIDIA T4
GPU, which has a memory of 16GB VRAM. This GPU was made available at no cost via
```
Kaggle’s free-tier compute allocation. Ultralytics YOLOv8 (Python) served as the frame-
```
work of choice. Upon completion of training, the top checkpoint was converted to ONNX
format for deployment in a FastAPI server hosted on Hugging Face Spaces. During server
startup, ONNX Runtime loads this but does not reload it for every subsequent inference.
There are two stages of training in CNN, which are different from the first and second
phases at the system level, as outlined under the conceptual framework, i.e., Phase 1
```
(Dataset Development and Model Training) and Phase 2 (Real-time Inference Frame-
```
```
work). The dataset was prepared by manual review, cleaning, and annotation before
```
training. This is a common methodology in applied research with YOLO-based detectors,
where the labeled training data is fixed and prepared before training rather than changed
through continuous learning cycles. The ACRA methodology for dealing with custom-
domain CNNs of this magnitude does not consider annotation-level manual interference
a drawback because such practice is widely accepted and used. This is evidenced by
```
the fact that Alashrafi et al. (2025) trained all models using datasets that were prepared
```
statically, verified manually, and did not undergo any form of continuous retraining, while
```
Varghese and Sambath (2024) also approached dataset curation as an initial one-off ex-
```
ercise prior to training.
Training consisted of two stages:
70
Table 3.8: CNN Training Configuration - Training Stage 1 and Training Stage 2
Parameter Training Stage 1 -
Frozen Backbone
Training Stage 2 - Full
Fine-tuning
```
Starting weights yolov8m.pt (COCO pre-
```
```
trained)
```
Stage 1 best.pt
```
Frozen layers Backbone (first 10 layers) None - entire network
```
trains
Epochs 25 30
```
Learning rate (lr0) 0.01 0.001
```
Batch size 16 16
Expected duration ∼1.5 hours ∼2 hours
Purpose Train detection head only
- protects backbone fea-
tures from early noisy gra-
dients
Refine all parameters at
low learning rate toward
ACRA’s specific visual
domain
```
The best checkpoint was exported in ONNX format (opset 12, simplified) for server
```
deployment after the completion of training stage 2. It is important that the learning rate
is decreased from stage 1 to stage 2 since any attempts to fine-tune using high learning
rates during stage 2 will erase the kinds of feature representations that were purposefully
put in place by stage 1. Every time a complete training run is done, weights get different
```
versions (best_v1.onnx, best_v2.onnx) so that one does not overwrite and lose a check-
```
point that was previously validated. At the FastAPI startup in the Hugging Face Spaces
server environment, the exported best.onnx is loaded only once and does not require any
additional loading when receiving incoming requests.
```
Adaptive Color Re-encoding Algorithm (ACRA)
```
Re-encoding Framework
The framework is implemented and runs on a cloud server-based architecture, but
not on a local edge device, and it begins with input intake as either a file system image
path or a preloaded RGB uint8 tensor. For processing, the system uses down-sampled
71
proxies if the image is larger than 1,500,000 pixels, although this will be restored to its
original size using bicubic interpolation. The approach ensures that the server runtime
remains limited without any change to the algorithmic order. Normalization involves ap-
plying CLAHE onto the LAB L channel followed by transforming sRGB into linear RGB.
With this approach, it is guaranteed that any subsequent simulation based on LMS as well
as other colorimetric measurements will operate using physically appropriate coordinates.
Figure 3.7: Re-Encoding Framework
Upon preprocessing, a chromatic representation that is aware of conflicts is calculated
in the first stage. Conversion of the image to CIELAB takes place, followed by segmenta-
```
tion through Fuzzy C-Means, then mapping onto simulated color vision deficiency (CVD)
```
space for the detection of conflicts between pairs. The second stage involves constrained
central re-encoding, with adjustments at the center being spread out to each pixel via
weighting inversely proportional to distance. The final step converts it back to corrected
72
sRGB uint8 output, along with the metrics interactive interface, maintaining consistency
in methodology and demonstration.
Data Transformation Process
Prior to running the simulation, the input transformation undergoes explicit lineariza-
tion. Initially, the code applies CLAHE on the luminance channel in LAB space before
converting back to RGB where it is normalized to range from 0 to 1. After this, it cal-
culates the inverse of sRGB gamma by applying the piecewise exponent 2. 4 function.
The next step involves CVD simulation that utilizes an LMS-domain matrix adjusted for
```
severity via interpolation; also, there is an option for negative clamping of Deutan kind in
```
the simulated linear values. For perceptual computation, the system changes linear RGB
into XYZ space, applies D65 normalization, and then converts it into CIELAB using the
```
widely known piecewise f(t) nonlinearity. All these transformations determine the basis
```
upon which clustering, conflict detection, and finally enhancement will be carried out.
Fuzzy C-Means with m = 2.0, k − means + + initialization, and a stopping criterion
```
max |Wt − Wt−1| < 0.006 (up to 40 iterations) is utilized in segmentation. For each region
```
```
identified by the merging of bounding boxes, the algorithm assigns clusters; however, if
```
there are any red and green colors in the region, it will take at least eight clusters. On
```
top of that, if there is a high number of pixels (more than 12000), then the system will
```
apply some subsampling to ensure it scales well. This is how the membership function is
formulated and used in code:
73
Figure 3.8: Fuzzy C-Means Clustering
```
(Bezdek, 1981)
```
Figure 3.9: Fuzzy Segmentation Output in CIELAB Space
Only those pairs of clusters are taken back for re-encoding whose simulated center
distance does not satisfy the set perceptual threshold. A hybrid approach in two passes
is used for identifying any conflicts, starting with a fast CIE76 estimation and continuing
with an accurate CIEDE2000 calculation. The usual CIEDE2000 threshold of 20.0 is in-
creased to 35.0 for red-green couples in order to require greater distinguishability. Any
pairs that have a ∆E of less than 12.0 and are nearly identical will be thrown out during
this stage, as will be done for any clusters that are close to neutral and pinned so that
74
their color does not change.
```
To satisfy a target simulated separation (∆E ≥ 24.0) and ensure that there is a vis-
```
ible lightness gap between red and green colors, the optimization engine carries out a
restricted search for candidates that tests low and conservative chroma and lightness
shifts. However, it ensures that the total divergence stays within set limits of the natu-
ralness budget. The perceptual difference employed in this decision loop is as per the
```
Sharma et al. (2005) model, assuming default parameter values kL = kC = kH = 1.
```
Figure 3.10: CIEDE2000 Color-Difference Formula
```
(Sharma, Wu, & Dalal, 2005)
```
75
Figure 3.11: Re-encoded Color Mapping
After center optimization, pixel reconstruction in the orchestrator is performed through
inverse-distance weighting of center shifts. Let ci denote pixel i in LAB space and tj
denote original center j. The weighting function implemented is in Figure 3.8. Then, the
corrected pixel is then formed as:
Figure 3.12: Cluster-Center Shift Rule
```
(Bezdek, 1981; Dunn, 1973 for fuzzy sets)
```
The optimized center shift is represented by ∆tj . Unlike hard assignment, this weight-
ing approach maintains gradient continuity. In addition, the independent reconstruction
module provides another representation of canonical fuzzy blending as a function of mem-
bership powers, compatible with the initial-stage design.
76
Output Data Structure
This algorithm produces an output object consisting of two parts: a metrics dictio-
nary and a corrected image tensor. The corrected image is in the form of uint8 sRGB
values sized H×W×3, which are upsampled to the initial size if downsampling was ap-
plied during processing. On the other hand, the metrics dictionary comprises scalar qual-
ity indicators as well as pass/fail booleans, such as de_improvement, de_before_mean,
```
de_after_mean, conflict_resolution_rate (set-difference resolution rate over P airsbefore),
```
```
n_conflicts_total, n_conflicts_resolved, naturalness_preservation (mean CIEDE2000 drift
```
```
between original and corrected cluster centers), pass_de_improvement, pass_resolution_rate,
```
and pass_naturalness. In addition, there is also an internal simulated preview tensor de-
noted as _sim_srgb.
77
Figure 3.13: Output Structure Diagram
The structure is transformed at the interface layer to artifacts that can be used by
the PNG exports for the corrected and simulated views and CSV of some selected met-
```
rics that have cvd_type and severity context fields. These outputs are meant for: (i)
```
Color Reencoding Performance Metrics, as they contain reproducible forms of perceptual-
```
distance data and decision flag information that have been thresholded; and (ii) facilitating
```
visual inspections whereby quantitative metrics are analyzed alongside their correspond-
ing images, which include the original, simulated-original, corrected, as well as simulated-
corrected ones.
78
System Integration
Once an image is received via user upload through the browser interface, the server
```
performs all the computational tasks: CNN inference, Color Vision Deficiency (CVD) sim-
```
ulation, and ACRA re-encoding. The resulting re-encoded images and ∆E metrics are
saved in Supabase Storage and PostgreSQL, then made available to the submitting user
via the React-based web interface on Vercel, thus completing the end-to-end integration
between the browser-based client and the cloud infrastructure.
Testing and Validation Framework
```
This section defines the testing and validation framework for ACRA; the instruments,
```
standards, and metric definitions that will be used to assess the system. It does not
present actual results or measured values.
This evaluation framework uses two separate forms of evidence. The first is objective
system metrics, which include mAP50, mAP50-95, Precision, Recall, F1-Score, Delta-E
Improvement, Conflict Resolution Rate, and Naturalness Preservation. These are com-
puted directly by the system and are used to determine whether ACRA meets its prede-
fined pass/fail thresholds. The second is the subjective ISO/IEC 25010 evaluation, which
is gathered through the 4-point Likert-scale survey instruments given to the four respon-
dent groups. This captures each group’s perception of the system rather than a direct
measurement of its internal outputs. Objective metrics and Likert responses are consid-
```
ered distinct sources of data; the former deal with technical performance, while the latter
```
deal with perceived quality and usability. Although they can evaluate functional suitability,
they do not substitute for each other.
79
ISO/IEC 25010 Quality Model Evaluation
The system will be evaluated against the ISO/IEC 25010 quality model, which offers a
standardized framework for determining both the quality of a product and its use-quality
features. Adopting this framework ensures that the assessment of ACRA will have its
basis in a well-known international standard - rather than in ad-hoc criteria.
The quality characteristics of relevance to ACRA comprise Functional Suitability, Per-
formance Efficiency, Interaction Capability, Reliability, and Security. Each characteristic
carries an established meaning within the standard independent of any single system,
and is applied here in its formal sense before being operationalized for ACRA specifically.
Functional Suitability looks at the system’s accuracy in identifying color conflict areas and
generating appropriate outputs that satisfy the given perception thresholds. Performance
Efficiency checks if the server side framework complies with the latency requirements.
Interaction Capability is concerned with the ease of navigation and proper functional-
ity of the web interface for every targeted user group. Reliability examines whether the
system generates consistent results across repeated runs. Security assesses whether
user-uploaded images and associated data are handled securely with appropriate ac-
cess control and automatic deletion enforced throughout the system lifecycle.
Each of these characteristics will be matched with a particular set of evaluation instru-
ments mentioned in the subsections that follow. Table 3.9 gives a brief summary of this
mapping.
80
Table 3.9: ISO/IEC 25010 Quality Characteristics and Evaluation Instruments for ACRA
Quality Char-
acteristic
What Is Being As-
sessed
How It Is Measured
Functional
Suitability
Correctness and com-
pleteness of color con-
flict detection and re-
encoding outputs
System-side validation through CNN
evaluation and re-encoding framework
```
testing (Conflict Resolution Rate, ∆E
```
Improvement Rate, Naturalness Preser-
```
vation); respondent perception captured
```
through a 4-point Likert survey admin-
istered to IT Experts, Licensed Op-
tometrists, and Graphic Designers
Performance
Efficiency
System responsiveness
within defined time con-
straints on the server
System-side validation through end-to-
end timed runs on the deployed FastAPI
```
server (full framework latency target
```
```
<5s); respondent perception captured
```
through a 4-point Likert survey admin-
istered to IT Experts and Licensed Op-
tometrists
Interaction Ca-
pability
Ease of use, clarity of
interface, and effective-
ness of interaction for all
target user groups
Respondent perception captured
through a 4-point Likert survey admin-
istered to all four respondent groups
- IT Experts, Licensed Optometrists,
Graphic Designers, and Deutan-type
```
Color Vision Deficiency (CVD) Respon-
```
dents
Reliability Consistency and stabil-
ity of outputs across re-
peated framework exe-
cutions
System-side validation through end-
to-end framework repeated tests on
```
the same images (pass/fail consistency
```
```
check); respondent perception captured
```
through a 4-point Likert survey admin-
istered to IT Experts and Deutan-type
```
Color Vision Deficiency (CVD) Respon-
```
dents
Security Protection of user-
uploaded image data
and access control
integrity throughout the
system lifecycle
System-side validation through a tech-
nical audit of Supabase Row Level Se-
curity policies, the 24-hour automated
deletion mechanism, and JWT authen-
```
tication; respondent perception captured
```
through a 4-point Likert survey adminis-
tered to IT Experts only
81
CNN Evaluation Performance Metrics
Five metrics are used to evaluate the CNN performance, with mAP50 being the main
metric. mAP50 refers to Mean Average Precision calculated with respect to IoU thresh-
olds of 0.50 in object detection. To evaluate YOLOv8 models in applied object detection
research, one uses the standard benchmark, which captures precision and recall across
```
the full confidence threshold range (Jocher et al., 2023; Varghese & Sambath, 2024).
```
mAP50, being the standard first-reported metric for multi-class custom-domain detection
```
models, is corroborated by Alashrafi et al. (2025), who also add that it is normally em-
```
ployed in evaluating models against baselines and for coarse localization assessment.
For commercial-grade object detection deployment, ACRA is consistent with the general
industry convention in that it requires that there be a minimum mAP50 of 0.50 and a target
of 0.70, which should be applied evenly to all five annotation classes.
```
mAP50-95, which stands for mean average precision at intersection over union(IoU)
```
threshold ranging from 0.50 to 0.95, is also given, although it is an extra indicator that
shows if the prediction of tightness of bounding box around semantic targets is working
well or not in terms of avoiding extra encoding of areas next to but not within the seman-
```
tic target (Alashrafi et al., 2025). A minimum mAP50-95 of 0.30 is required, calibrated
```
against the typical 40–55% ratio this metric holds relative to mAP50 in custom-domain
YOLOv8 studies.
Precision is a measure of how many of the predicted bounding boxes actually hit the
target, and it helps to prevent too many false positives at the background level that would
otherwise make the re-encoding system add color enhancement where no communica-
tive color function exists. The precision should not be less than 0.60. Recall measures
the fraction of all real regions of interest in the test images that the model successfully
```
detects-missed detections correspond directly to color vision deficiency (CVD) inacces-
```
82
sible regions that receive no color enhancement, making Recall a safety-relevant metric,
```
particularly for the exclude-person class (Alashrafi et al., 2025). A minimum Recall of 0.55
```
is required.
The composite indicator also includes the F1-Score, which is the harmonic mean of
Precision and Recall. This is because it is possible for precision and recall alone to be
above the set level but still not indicate a reasonable trade-off. For instance, a system that
favors avoiding false positives even if it means missing actual targets, as well as the other
way round, can lead to high scores in one measure but an ineffective detection process
as a whole. The simple average does not penalize much for any imbalance between the
two component metrics, unlike the harmonic mean. Therefore, F1-Score brings out the
hidden precision-recall trade-offs that occur when only one of the two metrics is consid-
```
ered (Jocher et al., 2023). Because F1-Score is mathematically derived from Precision
```
and Recall rather than set independently, its minimum threshold follows directly from the
```
values above: the harmonic mean of the Precision minimum (0.60) and the Recall mini-
```
```
mum (0.55) is 0.57, which is the minimum F1-Score ACRA requires.
```
83
Table 3.10: CNN Evaluation Metrics - Thresholds and Interpretation
```
Metric Minimum (Pass) Target (Good) Interpretation
```
mAP50 ≥0.50 ≥0.70 Primary metric measuring de-
tection quality across all 5
classes jointly
mAP50-95 ≥0.30 ≥0.45 Stricter localization metric av-
eraged across IoU 0.50–0.95
- confirms predicted boxes
are spatially tight, not just
overlapping
Precision ≥0.60 ≥0.70 Of all boxes predicted, frac-
tion that are genuine ROIs
Recall ≥0.55 ≥0.65 Of all real ROIs, fraction
the model finds - low re-
call means missed enhance-
ments
F1-Score ≥0.57 ≥0.67 Harmonic mean of Precision
and Recall - flags imbalance
between false positives and
missed detections
If mAP50 falls below 0.40 after Training Stage 1, training is halted and annotation qual-
ity is reviewed before proceeding - at that performance level the bottleneck is labeling
consistency rather than model capacity. If a specific class shows consistently low recall,
targeted data collection for that class is prioritized before the next training run. For the
exclude-person class specifically, the confidence threshold is lowered to 0.30 if recall falls
below 0.60, as failing to detect a person and inadvertently applying color enhancement to
human skin is treated as a more serious failure than a false positive detection.
Re-Encoding Performance Metrics
The assessment of re-encoding processes is based on three indices of perceptual
distinguishability and efficiency. These indicators are only calculated at the end of the
re-encoding framework. Below are the definitions and formulas:
84
```
∆E Improvement per Conflict Pair: The change in perceptual color difference (CIEDE2000)
```
between every two conflicting clusters, both pre- and post-re-encoding with regard to
CVD-simulated evaluation, is what this metric measures. Assuming Csim_before and Csim_after
are the simulated Lab coordinates of a given cluster center prior to and following its re-
```
encoding. For all identified conflicted pairs (i, j):
```
```
∆Eimprovement = mean(∆E2000(Csim_afteri , Csim_afterj )) − mean(∆E2000(Csim_beforei , Csim_beforej ))
```
```
Only pairs satisfying two eligibility conditions are included: (i) the original (non-simulated)
```
```
∆E2000 between them must be ≥ 8.0 (they were originally distinct), and (ii) at least one cen-
```
```
ter must have a chroma value ≥ 15 (near-neutral pairs are excluded). The improvement
```
formula calculates the means before and after by taking membership-weighted averages
across all applicable conflict pairs, with reference to the FCM cluster weights that have
been integrated within the module metrics together with other components. In the pass
condition, the weighted mean distance at re-encoding of simulation center pairs used for
threshold ∆Eimprovement > 15 is the same as the post-encoding mean ∆E2000, which should
be ∆E2000 ≥ 20.
Table 3.11: Evaluation Conditions for ∆E Improvement per Conflict Pair
Condition Result
```
No conflict pairs detected Pass (no enhance-
```
```
ment needed)
```
∆Eimprovement > 15 Pass
Mean ∆E2000 after re-encoding ≥ 20 Pass
∆Eimprovement ≤ 15 and mean ∆E2000 after
< 20
Fail
An image can be accepted or rejected based on the three-way criteria as given in Ta-
ble 3.11. Pass is given to an image that is adequate as it is, one that needs enhancement
85
beyond the set target, or an image with a mean simulated separation after encoding and
re-encoding that is at least as great as the ∆E2000 ≥ 20.0 criterion for detecting conflicts.
The third criterion avoids punishing situations where separability improves sufficiently af-
ter re-encoding, but the increase is not significant in numerical terms.
Conflict Resolution Rate: This metric indicates how many of the identified pairs with color
```
conflict were corrected through re-encoding. A pair (i, j) is said to be conflicting if its
```
simulated ∆E2000 < 20.0. Pairs are re-evaluated after re-encoding, using simulation:
Resolution Rate =
|P airsbefore − P airsafter|
|P airsbefore|
In re-encoding, there are some pairs that existed but now do not satisfy the condition
```
for conflict (∆E2000_sim < 20.0). The numerator shows these set differences. Nonethe-
```
less, this structure does not take into account new conflicts occurring during optimiza-
tion, nor does it give any credit to such. P airsbefore in the deployed system is obtained
through application of the entire conflict detection mechanism comprising CIE76 pre-
check, CIEDE2000 validation, red-green thresholds, and eligibility filters on FCM cluster
centers before re-encoding while P airsafter is obtained similarly but on cluster centers post
re-encoding. Resolved pairs are those found only in P airsbefore and not in P airsafter.
```
Target: > 80% of original conflict pairs resolved.
```
Table 3.12: Evaluation Conditions for Conflict Resolution Rate
Condition Result
Resolution Rate > 80% Pass
Resolution Rate ≤ 80% Fail
```
Naturalness Preservation (∆Eoriginal): This metric quantifies the visible change perceived by
```
viewers with normal vision by measuring the perceptual color disparity in CIELAB space
86
```
using CIEDE2000 (without CVD simulation) between each initial cluster centroid and its
```
corresponding re-encoded centroid:
```
∆Eoriginal = mean(∆E2000(Corigi , Ccorri )) for all i
```
```
The mean does not consider duplicate cluster centers (∆E2000 < 1.0 from any previ-
```
```
ously evaluated center) since that would increase the results, and they are also known
```
artifacts of FCM convergence. The deployed system weights each center by its FCM
membership proportion, ensuring that larger areas dominate and are proportionally rep-
resented in the final score. The normal vision space CIEDE2000 is used to calculate
the metric, regardless of whether an optional CIE76 fast track is employed in conflict pre-
screening.
```
Target: mean ∆Eoriginal < 12.
```
Table 3.13: Evaluation Conditions for Naturalness Preservation
Condition Result
Mean ∆Eoriginal < 12 Pass
Mean ∆Eoriginal ≥ 12 Fail
In contrast to the CNN detection metrics, it should be noted that although YOLOv8
benchmark ratios are published for calibrating CNN detection thresholds, no standard-
ized benchmarks have been published for acceptable ∆E improvement levels, conflict
resolution rates, or naturalness thresholds in Daltonism re-encoding systems. As a result,
the thresholds had to be set using certain criteria. However, the thresholds employed in
this study relied on some design judgment anchored on the CIEDE2000 perceptual scale
```
(Sharma et al., 2005) as well as luminance-shift behavior (Jakovljev et al., 2025; Sinit-
```
```
syna, 2025). Specifically, the ∆E improvement threshold of 15 indicates that there should
```
```
be correction of conflict pairs into suprathreshold separations; on the other hand, high
```
conflict resolution rates above 80% imply that most conflicts identified should be resolved
87
```
fully and not just reduced; finally, the naturalness threshold at 12 means that the average
```
perceived drift among individuals with normal vision should stay under the improvement
gain level. These are intentional calibrations specific to this research and are indicated as
such in the study.
Statistical Treatment of Data
Population and Sampling
The population of this study comprises professionals with expertise and individuals
with Daltonism who can provide their assessment of the system. Since the system con-
siders technical aspects as well as perceptual accessibility for individuals with Deuter-
```
anopia or Deuteranomaly (red-green color vision deficiency), the study needed respon-
```
dents from different categories, with their unique evaluation angles contributing to a well-
rounded quality assessment. Purposive sampling is employed for all respondent groups,
selecting individuals based on their qualifications and relevance to evaluate the proposed
system according to the quality characteristics assigned to their group. The four respon-
dent groups, their sampling methods, target sizes, and assigned quality characteristics
are summarized in Table 3.14 below.
88
Table 3.14: Respondent Groups, Sampling Methods, and Assigned Quality Characteris-
tics
Respondent
Group
Sampling Method Target n Quality Characteristics
Evaluated
IT Experts Purposive Sampling 5 Functional Suitability, Perfor-
mance Efficiency, Interaction
Capability, Reliability, Secu-
rity
Licensed Op-
tometrists
Purposive Sampling 5 Functional Suitability, Perfor-
mance Efficiency, Interaction
Capability
Graphic Design-
ers
Purposive Sampling 5 Functional Suitability, Interac-
tion Capability
Deutan-type
Color Vision De-
```
ficiency (CVD)
```
Respondents
Purposive Sampling 5 Interaction Capability,
Reliability
Established guidelines in systems evaluation and sampling research are used to de-
termine the number of respondents to target in each expert group: IT Experts, Licensed
```
Optometrists, and Graphic Designers. According to Nielsen and Landauer (1993), a mini-
```
mum of 5 respondents per group is acceptable, as they mathematically demonstrated that
```
most usability problems can be found by five (5) evaluators. The five Deutan-type color
```
```
vision deficiency (CVD) respondents are selected as end users to evaluate the system
```
based on their experience with Daltonism, and their sample size is justified by the same
usability research principle, as this group is sampled for its perceptual and lived expe-
rience as a low-prevalence population rather than for evaluative expertise. Nielsen and
```
Landauer’s (1993) model is expressed as:
```
```
N = U · (1 − (1 − L)n) ,
```
where N is the expected number of problems identified, U is the total number of prob-
lems, L is the probability of a single user detecting a problem, and n is the number of
users tested. With L ≈ 0.31, five users are predicted to reveal approximately 85% of
89
issues, thereby validating the methodological sufficiency of the chosen sample size for
evaluators, in which the purpose is to gather qualified assessments against the defined
ISO/IEC 25010 quality characteristics, and not to generalize findings to a larger popula-
tion.
Expert Respondents
```
The group comprises fifteen (15) individuals; of these, five (5) each are IT experts,
```
licensed optometrists, and graphic designers. These individuals were selected through
purposive sampling based on their formal credentials and domain expertise. Five respon-
```
dents from each category were selected, following the Nielsen and Landauer (1993) rule
```
that posits that, on average, about 85% of system quality and usability issues can be
identified by five expert evaluators, which remains the accepted minimum benchmark for
expert respondent groups in system evaluation studies.
IT experts evaluate the system across all five ISO/IEC 25010 quality characteristics
assigned to their group - Functional Suitability, Performance Efficiency, Interaction Ca-
pability, Reliability, and Security - from a technical standpoint, assessing correctness
of system behavior, processing speed, interface quality, system stability, and data secu-
rity. Validation of the system’s accuracy in identifying and correcting color conflict regions
relevant to red-green color vision deficiency is given by licensed optometrists, who as-
sess Functional Suitability, Performance Efficiency, and Interaction Capability both clini-
cally and perceptually. From the perspective of visual communication and design, graphic
```
designers consider how well a system works and how users interact with it (Functional
```
```
Suitability and Interaction Capability), testing its ability to detect color incompatibilities
```
in actual graphic objects and re-encode them while preserving the semantic and aes-
thetic integrity of the original design. As practitioners who regularly work with color-coded
materials - including informational posters, safety signage, wayfinding systems, and in-
90
stitutional brochures - graphic designers are positioned to validate the system against
the same categories of public visual materials it is designed to process. Their inclusion
is further motivated by the documented gap between accessibility policy intent and actual
```
design practice: Geddes et al. (2025) confirm that fewer than 10% of computer-based
```
design tools have been tested with individuals possessing Color Vision Deficiency, and
that resources guiding designers in accessible color selection remain underdeveloped.
Inclusion criteria for this group require verifiable minimum qualifications specific to
each respondent type. IT Experts must hold a bachelor’s degree in Information Tech-
```
nology, Computer Science, or a related field, with at least one (1) year of professional
```
```
experience in software development, quality assurance, or systems testing; an active IT
```
certification may be accepted in place of the degree requirement. Licensed Optometrists
must hold a current and valid license to practice optometry issued by the Professional
```
Regulation Commission (PRC). Lastly, to be qualified as a Graphic Designer, one should
```
possess a degree certificate from the university or a professional training certificate in
Graphic Design, Visual Communication, or Multimedia Arts, and must have practiced for
```
a minimum period of two (2) years with experience in developing public-facing visual mate-
```
rials including signage, posters, infographics, and brochures as evidenced by a portfolio.
Respondents who do not meet the minimum qualification for their respective group are
excluded from participation.
```
Deutan-type Color Vision Deficiency (CVD) Respondents
```
```
Local research on the type distribution of color vision deficiency (CVD) among Fil-
```
ipinos remains limited, and individuals living with this condition have seldom been treated
as a distinct user population in system evaluation contexts. A cross-sectional study car-
```
ried out by Cruz et al. (2010) among 1,258 male Filipino high school students in Manila,
```
```
and quoted by Ching et al. (2023) in their paper on the genetics of eye disorders in the
```
91
Philippines, revealed a color vision deficiency rate of 5.17% among that sample, with
Deutan being the commonest type. As of this writing, that study remains the only peer-
```
reviewed, locally conducted research to identify color vision deficiency (CVD) type distri-
```
bution among Filipinos, presenting a strong case for deliberately including Deutan-type
```
color vision deficiency (CVD) individuals in studies that concern system usability and ac-
```
cessibility.
```
Including individuals with Deuteranopia or Deuteranomaly (red-green color blindness)
```
ensures a user perspective for those interacting with the digital interface, especially in
view of color-related factors. As a prerequisite, respondents must be clinically diagnosed
with Deuteranopia or Deuteranomaly, or must be identified as such by the Ishihara Color
```
Vision Test (38-plate edition) prior to participating in system evaluation under ISO/IEC
```
25010. Their viewpoint is crucial for assessing two quality characteristics: “Interaction
```
Capability” and “Reliability.” These two are directly related to what they see (or fail to see)
```
during normal use of the system, and how consistent its behavior is on repeated runs.
```
The target of five (5) respondents reflects the total accessible population of qualified
```
```
Deutan-type Color Vision Deficiency (CVD) individuals reachable within the scope and
```
```
timeframe of the study. According to Birch (2012), the worldwide prevalence of deuter-
```
anopia and deuteranomaly in males is about 5% to 8%. Due to its low prevalence and
difficulty in obtaining people with the condition, it is challenging to obtain large sample
```
sizes for research studies on color vision deficiency (CVD) (Baffour et al., 2026). Pur-
```
posive sampling is most appropriate in these contexts as it prioritizes specific, relevant
```
characteristics over numerical representation (Memon et al., 2024). Usability research
```
has shown that studies involving small, carefully selected samples can provide valid re-
```
sults-indeed, Nielsen and Landauer (1993) have established that five users are sufficient
```
to identify most usability problems. Since the study employs purely descriptive statistics
92
that do not require inferential generalizability, the sample of five is sufficient and method-
```
ologically sound (Hennink & Kaiser, 2022).
```
Likert Scale for System Evaluation
The four-point Likert scale consists of points 1 through 4, which correspond respec-
tively to “Strongly Disagree,” “Disagree,” “Agree,” and “Strongly Agree.” As described ear-
lier in the previous section, this measuring instrument was selectively given to different
categories of respondents based on an evaluation of their expertise. IT experts, as do-
main specialists, respond to items covering all five quality characteristics - Functional
Suitability, Performance Efficiency, Interaction Capability, Reliability, and Security. Li-
censed optometrists respond to Functional Suitability, Performance Efficiency, and Inter-
action Capability from a clinical and perceptual standpoint. Graphic designers respond to
Functional Suitability and Interaction Capability, validating the system from a visual com-
munication and accessibility design perspective. Deutan-type Color Vision Deficiency
```
(CVD) Respondents evaluate Interaction Capability and Reliability, as these characteris-
```
tics most directly measure the accessibility of the interface and the consistency of color
enhancement from the perspective of the system’s primary intended beneficiaries.
For the objectives of this study - evaluating the developed system using ISO/IEC
25010 - structured Likert-scale instruments are employed to capture respondent percep-
tions of the system’s Functional Suitability, Performance Efficiency, Interaction Capability,
Reliability, and Security. These instruments provide quantifiable measures of subjective
evaluation that are then analyzed using weighted mean and standard deviation.
The following table defines the response scale and its corresponding interpretations
as applied throughout the evaluation:
93
Table 3.15: Likert Scale Descriptions and Interpretations
Scale Description Interpretation
4 Strongly Agree The quality characteristic is excellently imple-
mented and fully satisfies the evaluation crite-
rion.
3 Agree The quality characteristic is adequately imple-
mented and mostly satisfies the evaluation cri-
terion.
2 Disagree The quality characteristic is insufficiently imple-
mented and minimally satisfies the evaluation
criterion.
1 Strongly Disagree The quality characteristic is poorly implemented
and does not satisfy the evaluation criterion.
The complete set of survey items, aligned to ISO/IEC 25010 quality characteristics, is
presented in Table 3.16 to Table 3.20. Each item is positively worded and assessed on
the same 4-point scale to ensure consistency across respondent groups.
Table 3.16: Functional Suitability Survey Items
```
No. Survey Item (1 = Strongly Disagree, 4 = Strongly Agree)
```
1 The system effectively highlights color-conflict regions in the output image.
2 The re-encoded output clearly improves the distinguishability of conflicting colors
while preserving the semantic colors of the original image.
```
3 The system handles different types of public visual materials (signs, brochures,
```
```
packaging) accurately.
```
4 The system correctly avoids applying color enhancement to people visible in the
image or to objects that do not exhibit red–green color clashes.
5 The outputs produced by the system are consistent with the defined scope of
```
Daltonism enhancement for Deutan-type color vision deficiency (CVD).
```
94
Table 3.17: Performance Efficiency Survey Items
```
No. Survey Item (1 = Strongly Disagree, 4 = Strongly Agree)
```
1 The system produces results within an acceptable amount of time.
2 The image upload and processing workflow is responsive and does not cause
unnecessary delays.
3 The system runs smoothly without noticeable slowdowns during normal use.
4 The time it takes to receive the corrected image and metrics is reasonable for the
task.
5 Overall, the processing speed of the system meets the demands of its intended
use case.
Table 3.18: Interaction Capability Survey Items
```
No. Survey Item (1 = Strongly Disagree, 4 = Strongly Agree)
```
1 The interface is easy to navigate even without prior technical knowledge.
2 The labels, controls, and options on the interface are clear and understandable.
3 The side-by-side display of the original and corrected image makes it easy to
compare results.
```
4 The metrics shown (such as ∆E improvement) are presented in a way that is
```
easy to interpret.
5 Overall, the system is straightforward to use for its intended purpose.
Table 3.19: Reliability Survey Items
```
No. Survey Item (1 = Strongly Disagree, 4 = Strongly Agree)
```
1 The system produces the same result when the same image is processed more
than once.
2 The system operates without crashing or producing errors during normal use.
3 The system behaves predictably across different image types and sizes.
4 I am confident that the system will continue to function correctly across repeated
sessions.
5 The corrected output is consistently meaningful and usable across multiple pro-
cessing runs.
95
Table 3.20: Security Survey Items
```
No. Survey Item (1 = Strongly Disagree, 4 = Strongly Agree)
```
1 The system ensures that uploaded user images are accessible only to the user
who submitted them.
2 The automatic deletion of uploaded images after 24 hours is a sufficient data
protection measure for this type of system.
3 The use of JWT-based authentication and Row Level Security provides adequate
access control for the system’s data.
4 The system handles user credentials and session data in a secure and trustwor-
thy manner.
5 Overall, the system’s data privacy and security mechanisms are appropriate for a
web-based image processing tool.
Content Validation of the Survey Instrument
Prior to administering the survey instrument, a content validation was conducted to
verify whether each item was consistent with the ISO/IEC 25010 quality characteristics
under which it was classified and appropriate for the intended respondents. A statistician
examined the instrument to assess the relevance and clarity of each item in relation to the
study’s objectives and the nature of the respondent groups. Before the final distribution of
the instrument, unclear or inappropriate items were revised, and the whole process was
carefully documented in the Certificate of Methodology and Statistical Validation, which
was issued by the reviewing statistician.
Weighted Mean
The weighted mean was used as the primary descriptive statistic to summarize and
interpret Likert-scale survey responses across all respondent groups and quality charac-
teristics. With this measure, there is one numerical value for each item in the question-
```
naire and each quality assessed; therefore, it allows respondents’ views to be compared
```
in a consistent, direct manner across different groups. In line with the convention used
by most researchers in applied computing and system evaluation, the responses on the
96
four-point Likert scale have been considered as interval data in this study for calculating
the weighted mean. This is in agreement with the standard practice for quality evaluation
of software under ISO/IEC 25010.
The formula given below was employed in computing the weighted mean of each sur-
vey item.
W M =
```
(x1 × 4) + (x2 × 3) + (x3 × 2) + (x4 × 1)
```
n
In this case, W M represents the weighted mean of responses to a particular question,
```
whereby; x1 indicates respondents who chose Strongly Agree, x2 denotes those who se-
```
lected Agree, x3 signifies individuals who picked Disagree, while x4 stands for individuals
who opted for Strongly Disagree, and finally n refers to the total number of respondents
who answered the item. This computation was applied individually to each survey item
within each respondent group, producing item-level weighted mean scores that serve as
the basis for characteristic-level and overall system-level interpretation.
A scale that splits the four-point range into four identical parts of 0.75 units each was
used to interpret the weighted mean scores obtained:
Table 3.21: Weighted Mean Interpretation Range
Range Interpretation
3.26 – 4.00 Strongly Agree
2.51 – 3.25 Agree
1.76 – 2.50 Disagree
1.00 – 1.75 Strongly Disagree
A weighted mean falling within the Agree or Strongly Agree range indicates that the
respondent group collectively assessed the corresponding system characteristic as sat-
isfactorily or excellently implemented. A weighted mean falling within the Disagree range
signals that the characteristic does not adequately meet evaluation criteria and warrants
97
further refinement. Weighted mean scores in the Strongly Disagree range indicate that
the characteristic does not satisfy the evaluation criterion and requires substantive system
improvement.
Standard Deviation
The weighted mean was calculated together with the standard deviation for every item
of the survey in order to gauge the degree of variability in respondent ratings. Although
the weighted mean indicates where most answers lie, the standard deviation reveals how
consistently people rated each individual item. This study interprets standard deviation
```
values in relative terms; lower SD values indicate greater agreement among respondents,
```
while higher SD values indicate more varied opinions. No fixed numerical cutoff is used
for interpretation.
The standard deviation for each survey item was computed using the sample standard
deviation formula:
```
SD =
```
sP
k
```
i=1 fi (wi − W M )
```
2
n − 1
Where SD is the standard deviation for a given survey item, f is the frequency of
respondents who selected a particular response category, w is the numerical weight as-
signed to that category, W M is the weighted mean for the item, and n is the total number
of respondents who answered the item. The sample standard deviation formula, which
```
uses (n − 1) as the denominator, was applied because the respondents in each group, al-
```
though purposively selected based on defined criteria, represent a sample from a broader
population of qualified experts or intended users and not the entire population.
98
Overall Weighted Mean
The overall weighted mean was computed at two levels to provide both characteristic-
level and system-level summary assessments of the ACRA system’s evaluated quality.
At the characteristic level, the weighted means of all individual survey items belong-
ing to a given ISO/IEC 25010 quality characteristic were averaged to produce a single
composite score representing respondent perception of that characteristic as a whole.
This characteristic-level weighted mean was computed separately for each respondent
group, reflecting the distinct evaluative scope assigned to each group. For example, the
weighted characteristic-level average score for Interaction Capability was determined in-
dividually among four groups: IT experts, licensed optometrists, graphic designers, and
```
Deutan-type color vision deficiency (CVD) respondents. This facilitated comparison be-
```
tween groups in how they perceived the ease of using the interface, given their technical
knowledge, clinical input, design considerations, and accessibility-priority angles.
The total weighted average at the system level was determined separately for each
respondent group, considering only the ISO/IEC 25010 quality characteristics that each
group is assigned, and not combining all of them into one total. This is necessary because
the four respondent groups evaluate different subsets of the five quality characteristics -
```
IT experts evaluate all five (Functional Suitability, Performance Efficiency, Interaction Ca-
```
```
pability, Reliability, and Security), licensed optometrists evaluate three (Functional Suit-
```
```
ability, Performance Efficiency, and Interaction Capability), graphic designers evaluate
```
```
two (Functional Suitability and Interaction Capability), and Deutan-type color vision defi-
```
```
ciency (CVD) respondents evaluate two (Interaction Capability and Reliability) - making
```
a unified cross-group grand mean methodologically unsound without this clarification. A
composite system-level interpretation is then derived by discussing the characteristic-level
scores of each group in relation to one another in Chapter 4.
99
The overall weighted mean provides the basis for answering the evaluation-related
statements of the problem in this study, specifically with respect to how each respon-
dent group perceives the system’s performance across the defined ISO/IEC 25010 quality
characteristics. Any characteristic-level or system-level weighted mean falling at or above
2.51 - corresponding to the Agree interpretation - is considered a passing threshold
indicating that the system satisfactorily meets the evaluated quality criterion from the per-
spective of the corresponding respondent group.
Research Ethics
All data from government-produced visual materials that are distributed publicly -
```
such as traffic signs made by the Department of Public Works and Highways (DPWH),
```
warning graphics created by the Philippine Atmospheric, Geophysical and Astronomical
```
Services Administration (PAGASA) and the Philippine Institute of Volcanology and Seis-
```
```
mology (PHIVOLCS), and color-coded charts from Quezon City government offices and
```
barangay units-are regarded as part of the public domain under Philippine legislation,
and thus were employed accordingly. The study did not collect or use any private, pro-
prietary, or personal data. Research materials from Quezon City government offices,
Our Lady of Fatima University, and associated barangay offices were solely for academic
use and not disseminated, published, or commercially exploited. Where appropriate, the
research team liaised with various institutional offices to verify that publicly available ma-
terials could be used for research purposes, and obtained permission to use the materials
transparently and ethically.
There were no human participants in the creation or training of ACRA. The system
was entirely developed using computer-based techniques and a combination of publicly
available datasets and visual materials provided to the study, all for use in non-invasive
research. Thus, throughout the course of its development, there was no recruitment of
100
any volunteers or conduct of any observational or experimental studies on them.
Human participants will be involved exclusively during the evaluation phase of the
study. The evaluation will include four distinct respondent groups: IT Experts, Licensed
Optometrists, Graphic Designers, and Deutan-type Color Vision Deficiency Respondents.
All participants will evaluate the system using structured Likert-scale survey instruments
aligned to the ISO/IEC 25010 quality characteristics assigned to their respective group.
Recruitment materials that describe the study and the criteria for participation will be dis-
tributed through social media and other relevant communication channels in order to invite
eligible participants. Participation is voluntary, and informed consent will be obtained from
each respondent prior to any evaluation activity. No personally identifiable data beyond
professional credentials - used solely to verify inclusion eligibility - will be collected or
retained beyond the evaluation period.
The distinction between development and evaluation phases underpins the ethical
classification within this study-with the former being regarded as non-human-subject
```
research and the latter involving human respondents; therefore, the latter is conducted
```
under a structured, consent-based protocol.
Images captured in public institutional settings may incidentally include people in the
background. The exclude-person class - one of the five annotation classes in the CNN
- ensures that no color enhancement is ever applied to any person found in an image,
including their skin, hair, or clothing. Images showing recognizable individuals were not
collected for annotation, and no non-consensual imagery of a private individual was re-
tained in the labeled dataset.
All uploaded user images are stored in Supabase Storage with per-user path isola-
101
tion enforced through Row Level Security - users can only access their own uploaded
images and results. Uploaded images are automatically and permanently deleted after
24 hours through a scheduled deletion process executed by the backend server. No user
image is retained beyond the processing session without explicit user action. These data
privacy policies are disclosed to users in the web interface at the time of registration. No
uploaded image is used for any purpose other than the single processing request that
initiated the upload.
ACRA is defined, both operationally and in all outputs, as a digital visual aid. It is a
computational tool created to improve the perceptual distinguishability of color in public
visual materials for individuals with Daltonism - particularly the Deutan subtype. It does
not constitute a medical treatment, a clinical intervention, or a biological cure for any form
of color vision deficiency. This disclaimer applies to all versions of the system and all
derivative works.
Upon completion of the study, the results will be disseminated using appropriate re-
search channels within the University. The findings may also be presented at academic
conferences or submitted to peer-reviewed journals for publication, as per University pol-
icy.
102
BIBLIOGRAPHY
```
Journals and Monographs (research publications)
```
```
Alashrafi, L., Badawood, R., Almagrabi, H., Alrige, M., Alharbi, F., & Almatrafi, O. (2025).
```
Benchmarking lightweight YOLO object detectors for real-time hygiene
```
compliance monitoring. Sensors, 25(19), 6140.
```
```
https://doi.org/10.3390/s25196140
```
```
Ali, I., Wassif, K., & Bayomi, H. (2024). Dimensionality reduction for images of IoT using
```
```
machine learning. Scientific Reports, 14(1), Article 7205.
```
```
https://doi.org/10.1038/s41598-024-57385-4
```
```
Almustanyir, A. (2025). A global perspective of color vision deficiency: Awareness,
```
```
diagnosis, and lived experiences. Healthcare, 13(16), 2031.
```
```
https://doi.org/10.3390/healthcare13162031
```
```
Apostol, G. L. C., Acolola, A. G. A., Edillon, M. A., & Valenzuela, S. (2022). How
```
comprehensive and effective are waste management policies during the
COVID-19 pandemic? Perspectives from the Philippines. Frontiers in Public
Health, 10, 958241. https://doi.org/10.3389/fpubh.2022.958241
```
Baffour, S., Löwe, B., Braun, A., & Uhlenbusch, N. (2026). Optimizing recruitment in rare
```
disease research: A cross-sectional online study evaluating sampling strategies
for hard-to-reach populations. Orphanet Journal of Rare Diseases.
```
https://doi.org/10.1186/s13023-025-04192-3
```
```
Bezdek, J. C. (1981). Pattern recognition with fuzzy objective function algorithms.
```
Plenum Press. https://doi.org/10.1007/978-1-4757-0450-1
```
Birch, J. (2012). Worldwide prevalence of red-green color deficiency. Journal of the
```
```
Optical Society of America A, 29(3), 313–320.
```
103
```
https://doi.org/10.1364/JOSAA.29.000313
```
```
Brettel, H., Viénot, F., & Mollon, J. D. (1997). Computerized simulation of color
```
```
appearance for dichromats. Journal of the Optical Society of America A, 14(10),
```
2647–2655. https://doi.org/10.1364/JOSAA.14.002647
```
Chen, L.-C., Zhu, Y., Papandreou, G., Schroff, F., & Adam, H. (2018). Encoder-decoder
```
with atrous separable convolution for semantic image segmentation. In V. Ferrari,
M. Hebert, C. Sminchisescu, & Y. Weiss (Eds.), Computer Vision – ECCV 2018
```
(Lecture Notes in Computer Science, Vol. 11211, pp. 801–818). Springer.
```
```
https://doi.org/10.1007/978-3-030-01234-2_49
```
```
Ching, P. R., Collantes, E. R. A., Lingao, M. D., Cabrera, P. E., & Cubillan, L. D. P. (2023).
```
Ocular genetics and genetic eye research in the Philippines. In Genetic eye
```
research in Asia and the Pacific (2nd ed., pp. 51–74). Springer Nature.
```
```
https://doi.org/10.1007/978-981-99-4436-1_4
```
```
Choi, J., Lee, J., Moon, H., Yoo, S. J., & Han, D. (2019). Optimal color correction based
```
on image analysis for color vision deficiency. IEEE Access, 7, 154466–154479.
```
https://doi.org/10.1109/ACCESS.2019.2948653
```
```
ColorblindGuide. (2024). Colorblind people population statistics.
```
```
https://www.colorblindguide.com/post/
```
colorblind-people-population-live-counter
Cruz, E. M., Cerdana, H. G. S., Cabrera, A. M. B., Garcia, C. B., Santos-Morabe, E. T., &
```
Nañagas, M. L. R. (2010). Prevalence of color-vision deficiency among male
```
```
high-school students. Philippine Journal of Ophthalmology, 35(1), 20–25.
```
```
https://paojournal.com/index.php/pjo/article/view/294
```
```
DaltonLens. (2021, October 19). Review of open source color blindness simulations.
```
```
https://daltonlens.org/opensource-cvd-simulation/
```
104
```
DataCamp. (2025, November 12). ONNX: Train in any framework, deploy on any
```
hardware. https://www.datacamp.com/tutorial/onnx
```
Dunn, J. C. (1973). A fuzzy relative of the ISODATA process and its use in detecting
```
```
compact well-separated clusters. Journal of Cybernetics, 3(3), 32–57.
```
```
https://doi.org/10.1080/01969727308546046
```
```
Engeset, R. V., Pfuhl, G., Orten, C., Hendrikx, J., & Hetland, A. (2022). Colours and
```
maps for communicating natural hazards to users with and without colour vision
deficiency. International Journal of Disaster Risk Reduction, 76, 103034.
```
https://doi.org/10.1016/j.ijdrr.2022.103034
```
```
Flatla, D. R., & Gutwin, C. (2012). SSMRecolor: Improving recoloring tools with
```
situation-specific models of color differentiation. In Proceedings of the SIGCHI
```
Conference on Human Factors in Computing Systems (pp. 2297–2306).
```
Association for Computing Machinery.
```
https://doi.org/10.1145/2207676.2208388
```
```
Flatla, D. R., Reinecke, K., Gutwin, C., & Gajos, K. Z. (2013). SPRWeb: Preserving
```
subjective responses to website colour schemes through automatic recolouring.
In Proceedings of the SIGCHI Conference on Human Factors in Computing
```
Systems (pp. 2069–2078). Association for Computing Machinery.
```
```
https://doi.org/10.1145/2470654.2481283
```
```
Gad, A. F., Skelton, J., & Mukherjee, S. (2025, August 5). Evaluating object detection
```
```
models using mean average precision (mAP). DigitalOcean Community Tutorials.
```
```
https://www.digitalocean.com/community/tutorials/
```
mean-average-precision
```
Geddes, C., Eggertson, E. C., Sutton, J., & Tigwell, G. W. (2025). Designing for colour
```
vision deficiency: A scoping review of resources that support designers in
choosing accessible colours. Proceedings of the 27th International ACM
105
SIGACCESS Conference on Computers and Accessibility.
```
Gonzalez, R. C., & Woods, R. E. (2022). Digital image processing (4th ed.). Pearson.
```
```
https://www.pearson.com/en-us/subject-catalog/p/
```
Gonzalez-Digital-Image-Processing-Subscription-4th-Edition/
P200000003224
```
Guo, M.-H., Lu, C.-Z., Hou, Q., Liu, Z., Cheng, M.-M., & Hu, S.-M. (2022). SegNeXt:
```
Rethinking convolutional attention design for semantic segmentation. Advances in
Neural Information Processing Systems, 35, 1140–1156.
```
https://proceedings.neurips.cc/paper_files/paper/2022/hash/
```
08050f40fff41616ccfc3080e9cf98be-Abstract-Conference.html
```
Hathibelagal, A. R. (2022). Implications of inherited color vision deficiency on
```
```
occupations: A neglected entity! Indian Journal of Ophthalmology, 70(1),
```
256–260. https://doi.org/10.4103/ijo.IJO_1100_21
```
Hennink, M., & Kaiser, B. N. (2022). Sample sizes for saturation in qualitative research:
```
A systematic review of empirical tests. Social Science & Medicine, 292, 114523.
```
https://doi.org/10.1016/j.socscimed.2021.114523
```
```
Hermens, F. (2024). Automatic object detection for behavioural research using YOLOv8.
```
Behavior Research Methods, 56, 7397–7410.
```
https://doi.org/10.3758/s13428-024-02420-5
```
```
Human Standards. (2024). Colour and accessibility. https://www.
```
humanstandards.org/perception/vision/colour-accessibility/
```
Hunt, R. W. G. (1991). Revised colour-appearance model for related and unrelated
```
```
colours. Color Research & Application, 16(3), 146–165.
```
```
https://doi.org/10.1002/col.5080160307
```
```
ITOHI. (2024, December 12). CIE LAB color space.
```
```
https://itohi.com/snippets/colors/cie-lab/
```
106
```
Jain, S., Wienold, J., Hellwig, L., & Andersen, M. (2025). Influence of color on glare
```
perception revealed when seeing the sun through colored glazing. Scientific
Reports, 15, Article 21737.
```
https://doi.org/10.1038/s41598-025-21737-5
```
```
Jakovljev, I., Mili´c-Keresteš, N., & Zdravkovi´c, S. (2025). Daltonization enhances working
```
memory performance in color vision-deficient observers. Primenjena Psihologija,
```
18(4). https://doi.org/10.19090/pp.v18i4.2610
```
```
Jamil, A., & Denes, G. (2024). Investigating colour-blind user-interface accessibility via
```
```
simulated interfaces. Computers, 13(2), Article 53.
```
```
https://doi.org/10.3390/computers13020053
```
```
Jiang, S., Liu, D., Li, D., & Xu, C. (2023). Personalized image generation for color vision
```
deficiency population. In Proceedings of the IEEE/CVF International Conference
```
on Computer Vision (pp. 22514–22523). IEEE.
```
```
https://doi.org/10.1109/iccv51070.2023.02063
```
```
Jocher, G., Chaurasia, A., & Qiu, J. (2023). Ultralytics YOLO (Version 8.0.0) [Computer
```
software]. https://github.com/ultralytics/ultralytics
```
Jouini, O., Sethom, K., Namoun, A., Aljohani, N., Alanazi, M. H., & Alanazi, M. N. (2024).
```
A survey of machine learning in edge computing: Techniques, frameworks,
```
applications, issues, and research directions. Technologies, 12(6), Article 81.
```
```
https://doi.org/10.3390/technologies12060081
```
```
Kuhn, G. R., Oliveira, M. M., & Fernandes, L. A. F. (2008). An efficient
```
naturalness-preserving image-recoloring method for dichromats. IEEE
```
Transactions on Visualization and Computer Graphics, 14(6), 1747–1754.
```
```
https://doi.org/10.1109/TVCG.2008.112
```
```
Lawson, E., Khan, A., Wessels, Q., & Taylor, A. (2025). Congenital colour vision
```
deficiency in healthcare professionals: A scoping review protocol of the impact on
107
```
clinical practice and patient safety. BMJ Open, 15(1), e088563.
```
```
https://doi.org/10.1136/bmjopen-2024-088563
```
```
LeCun, Y., Bengio, Y., & Hinton, G. (2015). Deep learning. Nature, 521(7553), 436–444.
```
```
https://doi.org/10.1038/nature14539
```
```
Lin, L., Xie, S., Wang, Y., Chen, B., Xue, Y., Zhuang, X., & Zhao, T. (2025). ColorAssist:
```
Perception-based recoloring for color vision deficiency compensation. IEEE
Transactions on Image Processing, 34, 5658–5671.
```
https://doi.org/10.1109/TIP.2025.3602643
```
```
Luo, M. R., Cui, G., & Rigg, B. (2001). The development of the CIE 2000
```
```
colour-difference formula: CIEDE2000. Color Research & Application, 26(5),
```
340–350. https://doi.org/10.1002/col.1049
```
Machado, G. M., Oliveira, M. M., & Fernandes, L. A. F. (2009). A physiologically-based
```
model for simulation of color vision deficiency. IEEE Transactions on Visualization
```
and Computer Graphics, 15(6), 1291–1298.
```
```
https://doi.org/10.1109/TVCG.2009.113
```
```
Male, S. R., Shamanna, B. R., Bhardwaj, R., Bhagvati, C., & Theagarayan, B. (2022).
```
Color vision devices for color vision deficiency patients: A systematic review and
```
meta-analysis. Health Science Reports, 5(5), e842.
```
```
https://doi.org/10.1002/hsr2.842
```
Male, S. R., Shamanna, B. R., Bhardwaj, R., Gandhi, R., Bhagvati, C., & Theagarayan,
B. (2023). Impact of color vision deficiency on the quality of life in a sample of
Indian population: Application of the CVD-QoL tool. Indian Journal of
```
Ophthalmology, 71(5), 2204–2211.
```
```
https://doi.org/10.4103/ijo.IJO_1975_22
```
```
Male, S. R., Shamanna, B. R., Gandhi, R., & Theagarayan, B. (2023). Global prevalence
```
of color vision deficiency: A systematic review and meta-analysis. Investigative
108
```
Ophthalmology & Visual Science, 64(8), 5363.
```
```
https://iovs.arvojournals.org/
```
article.aspx?articleid=2790714
```
Male, S. R., Shamanna, B. R., & Gandhi, R. (2024). Towards conceptualizing a policy
```
and promoting advocacy for people with color vision deficiency. Disability and
```
Rehabilitation: Assistive Technology. Advance online publication.
```
```
https://doi.org/ 10.1177/23727322231220276
```
```
Melgosa, M., Huertas, R., & Berns, R. S. (2004). Relative significance of the terms in the
```
CIEDE2000 and CIE94 color-difference formulas. Journal of the Optical Society
```
of America A, 21(12), 2269–2275.
```
```
https://doi.org/10.1364/josaa.21.002269
```
```
Memon, M. A., Thurasamy, R., Ting, H., & Cheah, J. H. (2024). Purposive sampling: A
```
review and guidelines for quantitative research. Journal of Applied Structural
```
Equation Modeling, 9(1), 1–23.
```
```
Microsoft. (2022, April 19). Scaling-up PyTorch inference: Serving billions of daily NLP
```
inferences with ONNX Runtime. Microsoft Open Source Blog.
```
https://opensource.microsoft.com/ blog/2022/04/19/
```
scaling-up-pytorch-inference-
serving-billions-of-daily-nlp-inferences-with-onnx-runtime/
Muratbekova, M., Toganas, N., Igali, A., Shagyrov, M., Kadyrgali, E., Yerkin, A., &
```
Shamoi, P. (2025). Color models in image processing: A review and experimental
```
comparison. Discover Applied Sciences, 7, Article 408.
```
https://doi.org/10.1007/s42452-025-08192-7
```
```
Näsänen, R., Ojanpää, H., & Kojo, I. (2001). Effect of stimulus contrast on performance
```
```
and eye movements in visual search. Vision Research, 41(14), 1817–1824.
```
```
https://doi.org/10.1016/S0042-6989(01)00056-6
```
109
```
National Council on Disability Affairs. (n.d.). IRR of BP 344. https://ncda.gov.ph/
```
disability-laws/implementing- rules-and-regulations-irr/
irr-of-bp-344/
```
National Council on Disability Affairs. (2024). 2024 Revised Implementing Rules and
```
Regulations of Batas Pambansa Bilang 344. https://ncda.gov.ph/
revised-2024-rules-and- regulations-implementing-
batas-pambansa-344/
```
National Medical Journal of India. (2019). Psychosocial aspects of colour vision
```
```
deficiency: Implications for a career in medicine. The National Medical Journal of
```
```
India, 32(1), 35–40. https://nmji.in/ psychosocial-aspects-
```
of-colour-vision-deficiency-
implications-for-a-career-in-medicine/
```
Nielsen, J., & Landauer, T. K. (1993). A mathematical model of the finding of usability
```
problems. Proceedings of the INTERACT ’93 and CHI ’93 Conference on Human
Factors in Computing Systems, 206–213.
```
https://doi.org/10.1145/169059.169166
```
```
Nuñez, J. R., Anderton, C. R., & Renslow, R. S. (2018). Optimizing colormaps with
```
consideration for color vision deficiency to enable accurate interpretation of
```
scientific data. PLoS ONE, 13(7), Article e0199239.
```
```
https://doi.org/10.1371/journal.pone.0199239
```
```
Onyszkiewicz, M., Hilmers, J., Rejdak, R., Zrenner, E., & Straßer, T. (2024). Effects of
```
miosis on the visual acuity space under varying conditions of contrast and
```
ambient luminance in presbyopia. Journal of Clinical Medicine, 13(5), Article
```
1209. https://doi.org/10.3390/jcm13051209
```
Patnaik, S., Mishra, B. P., Patro, P. K., Rao, P. S. K., & Mahakuda, S. (2026).
```
```
ColorInsightX: A personalized AI-powered mobile assistive system for color vision
```
110
deficiency using object detection and daltonization. International Journal of
```
Creative and Open Research in Engineering and Management, 2(3), 1–9.
```
```
https://doi.org/10.55041/ijcope.v2i3.146
```
```
Paulun, V. C., Kawabe, T., Nishida, S., & Fleming, R. W. (2015). Seeing mirror surfaces
```
```
in different ambient illuminations. Journal of Vision, 15(12), Article 777.
```
```
https://doi.org/10.1167/15.12.777
```
```
Pereira, A., Carvalho, P., Coelho, G., & Côrte-Real, L. (2020). Efficient
```
CIEDE2000-based color similarity decision for computer vision. IEEE
```
Transactions on Circuits and Systems for Video Technology, 30(7), 2141–2154.
```
```
https://doi.org/10.1109/TCSVT.2019.2914969
```
```
Philippine Statistics Authority. (2021, March 26). Reply to FOI request: Latest national
```
statistics of the population in the Philippines diagnosed with colorblindness [FOI
ticket #PSA-865767305089]. https://www.foi.gov.ph/
requests/latest-national- statistics-of-the-population-
in-the-philippines-diagnosed-with-colorblindness/
```
Pressbooks CUNY. (2025). Trichromatic theory of color vision and color vision deficiency.
```
```
In Sensation and Perception (Open Textbook). CUNY.
```
```
https://pressbooks.cuny.edu/sensationandperception/chapter/
```
tri-chromatic-vs-color-opponent-processing/
```
Proskuriakov, N. E., Yakovlev, B. S., & Arkhangelskaia, N. N. (2021). Features of the
```
CIE76, CIE-94, and CIE-2000 methods that affect the quality of the determining
process of the image average color. Journal of Physics: Conference Series,
```
1791(1), 012107.
```
```
https://doi.org/10.1088/1742-6596/1791/1/012107
```
```
Rasche, K., Geist, R., & Westall, J. (2005). Re-coloring images for gamuts of lower
```
```
dimension. Computer Graphics Forum, 24(3), 423–432.
```
111
```
https://doi.org/10.1111/j.1467-8659.2005.00867.x
```
```
Rigos, A., Chatzistamatis, S., & Tsekouras, G. E. (2020). A systematic methodology to
```
modify color images for dichromatic human color vision and its application in art
paintings. International Journal of Advanced Trends in Computer Science and
```
Engineering, 9(4), 5015–5025.
```
```
https://doi.org/10.30534/ijatcse/2020/119942020
```
```
Roboflow. (n.d.). How to augment data for YOLOv8 training.
```
```
https://roboflow.com/augment/yolov8
```
```
Roboflow. (n.d.). How to train YOLOv8 object detection on a custom dataset. https://
```
blog.roboflow.com/how-to-train-yolov8-on-a-custom-dataset/
```
Roboflow. (n.d.). Roboflow + YOLOv8.
```
```
https://roboflow.com/integration/yolov8
```
```
Schloss, K. B. (2023). Color semantics in human cognition. Current Directions in
```
Psychological Science. https://doi.org/10.1177/09637214231208189
```
Sharma, G., Wu, W., & Dalal, E. N. (2005). The CIEDE2000 color-difference formula:
```
Implementation notes, supplementary test data, and mathematical observations.
```
Color Research & Application, 30(1), 21–30.
```
```
https://doi.org/10.1002/col.20070
```
```
Sinitsyna, V. V. (2025). Image recoloring method for people with protanopia and
```
```
deuteranopia. System Analysis and Applied Information Science, (3), 59–66.
```
```
https://doi.org/10.21122/2309-4923-2025-3-59-66
```
```
Sommerville, I. (2016). Software engineering (10th ed.). Pearson.
```
```
Stockman, A., & Sharpe, L. T. (2000). Spectral sensitivities of the middle- and
```
long-wavelength sensitive cones derived from measurements in observers of
```
known genotype. Journal of the Optical Society of America A, 17(12), 2226–2240.
```
```
https://doi.org/10.1364/JOSAA.17.002226
```
112
```
Tapang, R. K., & Espineda, M. N. E. (2024). Empowering inclusivity: Understanding and
```
designing for color vision deficiency in consumer behavior and product packaging.
```
Archives of Design Research, 37(4), 27–41.
```
```
https://doi.org/10.15187/adr.2024.08.37.4.27
```
```
Troiano, L., Birtolo, C., & Miranda, M. (2008). Adapting palettes to color vision
```
deficiencies by genetic algorithm. In Proceedings of the 10th Annual Conference
```
on Genetic and Evolutionary Computation (GECCO ’08) (pp. 1065–1072). ACM.
```
```
https://doi.org/10.1145/1389095.1389291
```
```
Troiano, L., Birtolo, C., & Russo, P. (2008). A genetic algorithm to improve color-based
```
user interface accessibility. In Proceedings of the 2008 International Conference
```
on Signal Processing and Multimedia Applications (pp. 303–308). IEEE.
```
```
https://doi.org/10.5220/0001931303030308
```
Tsekouras, G. E., Rigos, A., Chatzistamatis, S., Tsimikas, J., Kotis, K., Caridakis, G., &
```
Anagnostopoulos, C. N. (2021). A novel approach to image recoloring for color
```
```
vision deficiency. Sensors, 21(8), Article 2740.
```
```
https://doi.org/10.3390/s21082740
```
```
Varghese, R., & Sambath, M. (2024). YOLOv8: A novel object detection algorithm with
```
enhanced performance and robustness. In 2024 International Conference on
```
Advances in Data Engineering and Intelligent Computing Systems (ADICS) (pp.
```
```
1–6). IEEE. https://doi.org/10.1109/ADICS58448.2024.10533619
```
```
Viénot, F., Brettel, H., & Mollon, J. D. (1999). Digital video colourmaps for checking the
```
```
legibility of displays by dichromats. Color Research & Application, 24(4),
```
```
243–252. https://doi.org/10.1002/(SICI)1520-6378(199908)24:
```
```
4<243::AID-COL5>3.0.CO;2-3
```
```
VisionCenter. (2025, March 24). Prevalence of color blindness: Global and regional
```
statistics. https:
113
//www.visioncenter.org/resources/color-blind-statistics/
```
Vos, J. J. (2003). Reflection on glare. Lighting Research & Technology, 35(2), 163–176.
```
```
https://doi.org/10.1177/136578280303500206
```
```
W3C Web Accessibility Initiative. (2023). Understanding success criterion 1.4.3:
```
```
Contrast (minimum). W3C. https:
```
//www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html
```
W3C WAI. (2023). Web Content Accessibility Guidelines (WCAG) 2.1. W3C.
```
```
https://www.w3.org/TR/WCAG21/
```
Wang, W., Dai, J., Chen, Z., Huang, Z., Li, Z., Zhu, X., Hu, X., Lu, T., Lu, L., Li, H., Wang,
```
X., & Qiao, Y. (2023). InternImage: Exploring large-scale vision foundation
```
models with deformable convolutions. Proceedings of the IEEE/CVF Conference
```
on Computer Vision and Pattern Recognition (CVPR), 14408–14419.
```
```
https://doi.org/10.1109/CVPR52729.2023.01385
```
```
Wyszecki, G., & Stiles, W. S. (1982). Color science: Concepts and methods, quantitative
```
```
data and formulae (2nd ed.). John Wiley & Sons.
```
```
https://archive.org/details/colorscienceconc0000wysz
```
```
Yang, H., Zhang, Y., Yao, M., Li, Z., Yan, T., Wang, Z., & Li, Y. (2025). Perceived ability
```
and influencing factors of the signage system for color vision deficiency groups: A
case study of metro travel process. Acta Psychologica, 257, 105096.
```
https://doi.org/10.1016/j.actpsy.2025.105096
```
```
Zhang, B., Zhang, R., Zhao, J., Yang, J., & Xu, S. (2024). The mechanism of human
```
color vision and potential implanted devices for artificial color vision. Frontiers in
Neuroscience, 18, Article 1408087.
```
https://doi.org/10.3389/fnins.2024.1408087
```
Zhang, F., Kurokawa, K., Bernucci, M. T., Jung, H. W., Lassoued, A., Crowell, J. A.,
```
Neitz, J., Neitz, M., & Miller, D. T. (2021). Revealing how color vision phenotype
```
114
and genotype manifest in individual cone cells. Investigative Ophthalmology &
```
Visual Science, 62(2), Article 8. https://doi.org/10.1167/iovs.62.2.8
```
115