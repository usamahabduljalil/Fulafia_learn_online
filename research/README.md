# FULAFIA exploratory evaluation pack

Protocol: **fulafia-pilot-1**. Prepared 15 December 2026. This pack contains instruments and software checks, **not collected participant results**. Synthetic unit/database fixtures must never enter the study dataset.

## Stop/go before recruiting

The investigator and supervisor must verify that the existing ethics approval explicitly covers adult participants, biometric templates, independent observation, conferencing, feedback-on/off allocation, retention, withdrawal and accessibility overrides. Record the approval reference, responsible investigator, approved retention dates and consent version privately. A checkbox in the application is not ethics approval. Do not recruit until these checks are complete.

Use a dedicated research class with 12 consenting adults and two trained observers. Do not reuse historical classroom records as labelled accuracy data. Keep the account-to-participant key and consent records outside Git and outside the shared research exports, in institution-approved restricted storage. Pseudonymous data are not anonymous: precise timestamps and group/session identifiers can enable reidentification. Do not publish the exports without approved disclosure review.

## Freeze and deployment

1. Coordinate a maintenance window with no active classes. Apply the additive research migration and deploy `ingest-engagement` and `finalize-session-report` through the normal Supabase workflow, then publish the matching frontend. These versions change the engagement payload and explicit session-completion contract; do not leave mixed versions serving live classes. Frontend-only Vercel deployment does **not** update database functions or Edge Functions.
2. Code follows `codex/complete-classroom-deployment` → PR → user merges `main` → automatic Vercel deployment. No participant evaluation before the migration/functions and matching frontend are deployed.
3. Record Git commit, Vercel deployment ID, Supabase project, LiveKit region, browser/OS/CPU/RAM, camera/microphone, network and model artifact hashes in `instruments/environment.csv`. Local builds marked `dirty-not-frozen` are not evaluated release versions. The export contains the build's commit identifier.
4. Run all readiness cases. Resolve collection-blocking defects, then freeze the version, threshold `<50`, formulas, coverage rules and observer rubric. Any later fix creates a new evaluated version; analyse versions separately.
5. Verify backend availability, model loading, permissions, device controls and remote media in **separate physical browsers/devices**, not merely fake-media automation. Log any model fallback.

## Design and running order

Four groups of three students attend two visits. Each visit contains separate 15-minute lecture and 15-minute interactive sessions, with matched materials and a break. Exclude setup/familiarisation. G1/G2 receive enabled feedback first then shadow; G3/G4 receive shadow first then enabled. Counterbalance material sets A/B against visit order; document allocation before study. Use the same teacher, pacing, prompts and intervention script where feasible. Do not change the condition mid-session.

There are up to `12 × 2 visits × 2 modes × 15 minutes × 2 windows/minute = 1,440` planned participant-windows. This is a planning denominator, not a collection result. Actual attendance, upload losses, exclusions and usable coverage must be reported. Have observers record a synchronized UTC start time and a 30-second window index independently of the app's clock. App windows begin per student on joining; align observer timestamps with the exported start/end times and record alignment uncertainty. Do not force a match across gaps or ambiguous boundaries.

Teachers enable the research checkbox only for approved, consented sessions and select the group code and feedback condition when scheduling. Shadow computes hypothetical triggers but emits no nudge or teacher-alert event. Ordinary scores remain visible to students in both conditions: this comparison tests **nudges/alerts**, not removal of all monitoring feedback. Record this limitation and avoid displaying predictions to observers. Hypothetical triggers are not delivered interventions. An issued notification is not evidence that the person read it.

## Observer rubric and independence

Train both observers on separate practice material not used for evaluation. Discuss practice disagreements, freeze the rubric, then label study windows independently. Observers must not access the app's scores or each other's labels. Where practical keep them unaware of feedback condition; record unavoidable unblinding and whether teacher interventions were visible.

* **on-task:** task-relevant listening, note-taking, discussion, answers, reading or permitted activity supported by observable context. Silence or looking down while writing is not automatically off-task.
* **off-task:** clear, sustained task-incompatible behaviour supported by context or an observable failure to respond accompanied by corroborating behaviour. A head turn or hidden tab alone is insufficient.
* **uncertain:** insufficient view, technical disruption, ambiguous task, or conflicting evidence. Record a short non-identifying rationale; do not infer mental state or disability.

Record in `observer_observations.csv` using participant code, session, UTC interval and observer A/B. An independent linker aligns these intervals to exported UUID windows without sharing predictions. Retain the original observations. Copy aligned IDs into `labels.csv`; never overwrite A/B labels. Calculate agreement first, then optionally add a separate `consensus` row for disputed windows. Both A/B originals remain mandatory. Quiet lecture listening is valid on-task behaviour.

## Signals and missingness

Attention is a face-presence/head-orientation proxy, not emotion or precise eye tracking. Focus is browser visibility plus window focus, not knowledge of other websites. Audio activity is energy-based VAD; noise can activate it. Whisper supplies a local word count where the model completes in time, not an assessment of relevance. Face detection runs about every two seconds, focus sampling every second, upload every 30 seconds. Eligible face coverage requires ≥10 successful samples; focus ≥24 samples; audio ≥24 seconds. Missing signals remain `null` in exports, not zero. Do not use the legacy heuristic confidence values as calibrated probabilities.

Lecture overall = round(0.60 attention + 0.40 focus), voice separate. Interactive overall = round(0.40 attention + 0.25 focus + 0.35 voice). Voice = min(100, round(7 × speaking seconds + 10 × detected turns)). All required inputs must be available. These weights and thresholds are engineering rules, not learned or validated parameters. Two consecutive low windows qualify a nudge; four qualify a teacher alert, or three face-absent windows qualify an alert. Events have five-minute per-type cooldowns. Missing windows break consecutive runs. Timing depends on window completion/network latency.

## Data collection and privacy

Export each research session from teacher Analytics before the 30-day metric purge. Store the original JSON read-only and hash it. Export includes pseudonyms, UTC windows, condition, mode, app version, numeric signals, coverage, attendance intervals, issued events and overrides without override free-text reasons. Keep observers' labels separate from predictions. No classroom transcript, raw webcam frame or microphone buffer belongs in this pack.

LiveKit necessarily transmits audiovisual conferencing media. Local engagement workers also download model artifacts; distinguish these requests from transmission of participant samples. Inspect browser requests and Edge logs using consenting test fixtures before human sessions. Verify that images/audio/transcripts are not sent to engagement endpoints or persisted in application storage. This is a test to perform, not a completed privacy certification. Review hosting-provider logs and conferencing terms with the institution.

Raw metrics have a configured 30-day purge function; deployment/scheduling and actual deletion must be verified. Summaries persist until class deletion and biometric templates until reset/account deletion in the application design. Research-export retention must follow the approved protocol, not an invented duration. Provide an accessible withdrawal route, explain deletion limits after approved aggregate publication, and record requests privately. No session recording is required or authorised by this pack.

## Analysis and outputs

Run locally with Python 3.12 (standard library only):

```powershell
python -m unittest discover -s research -p "test_*.py"
python research/analyze.py --exports research/data --labels research/instruments/labels.csv --output research/results
```

Place only approved original exports under `research/data`; `.gitignore` excludes these, private keys and generated results. Empty inputs yield `no_data` and undefined metrics, not manufactured zero accuracy. The script rejects duplicate windows, invalid scores, unknown labels and mixed application versions. Preserve output JSON/CSV, export hashes, label hash and execution logs with the dissertation evidence.

Off-task is the positive class. Use `<50` for all three scores. Compare full-system, visual-only (attention) and focus-only on the **same eligible independently labelled windows** within lecture/interactive strata. Report confusion counts, accuracy, precision, recall, F1, balanced accuracy, per-participant outcomes and exclusions. Undefined denominators remain unavailable. Cohen's kappa and raw agreement precede consensus; uncertain/unresolved observations remain in coverage, not classification. The analysis includes seeded group-cluster bootstrap intervals for accuracy; four planned groups make intervals exploratory and unstable. Do not treat 1,440 windows as 1,440 independent students.

Feedback analysis uses paired within-participant on-task proportions separately by mode. Inspect group/material/order effects and missingness; log actual teacher responses independently. Describe associations as exploratory, not proof of learning improvement. Published XGBoost accuracy on another dataset is context, never a direct paired comparator.

Assess attendance error against independently timed joins/leaves; upload completeness against attended eligible windows; alert latency against the qualifying window end; duplicates by stable event/window identities; PDF/CSV values against the same secured report query. Use `reliability.csv`, and retain failed cases.

Evaluate face verification separately with approved genuine/impostor attempts. Report false accepts / completed impostor attempts, false rejects / completed genuine attempts, all completion failures and overrides; do not silently omit failed captures. Evaluate VAD using independently labelled speech/silence/noise fixtures. For WER use a fixed, publicly licensed reference-audio manifest with URLs, licence, hashes and text-normalisation policy; run locally with `word_error_rate` in `analyze.py`. Do not transcribe classroom recordings for this test. No reference clips have been selected or evaluated yet.

Student/teacher questionnaires use 1–5 responses plus open favourable/unfavourable comments. Report the response denominator, distributions and nonresponse, not a single unsupported satisfaction claim. Use only de-identified quotations permitted by consent.

## Database harness limitations

`replay-database.ps1` refuses containers lacking `fulafia.research=true`. Use a **fresh**, disposable Supabase PostgreSQL image with no published ports, then run the script. It applies all migrations and transactional pgTAP tests. `-LegacyFixture` inserts synthetic records after the 2025 schema and verifies eight preservation/backfill assertions during the upgrade. This is a limited fixture, not a production snapshot. The bootstrap supplies a minimal Storage schema contract because the Storage HTTP service is absent. Passing these SQL tests does not validate Storage HTTP signing, Supabase Auth HTTP, LiveKit, or every existing RLS policy. Separate full-service integration and representative legacy-file access checks remain required.

`capture_evidence.py` records commands, UTC times, exit codes, log hashes and source hashes. Use `--database-container NAME --replay --legacy-fixture` only with a fresh labelled disposable database; omit `--replay` for an already migrated one. Add `--browser-executable PATH` for Chromium smoke tests. `summarize_evidence.py DIRECTORY` verifies the logs' hashes and creates a reproducible software-results table. Retain failed setup runs as well as successful reruns; do not reinterpret a harness failure as a participant result.

## Completion gate for Chapters Four and Five

Implementation sections may describe inspected code and explicitly bounded test evidence. Accuracy, feedback effects, verification rates, speech performance and usability findings stay pending until the approved dataset is collected. Every numerical claim must cite an evidence file/run or dataset hash. Review unresolved literature references with the supervisor. Word drafts must pass final every-page rendering/inspection before submission; a structurally valid DOCX alone is not publication-ready.
