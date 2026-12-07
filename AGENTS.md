# Architecture rules
- Keep calendar ideas in `calendar_items` and personal scratch notes in `quick_notes`; both belong to the signed-in user so planning survives sessions without mixing published media and drafts.
- Generate month plans as sequential seven-day requests to `generate-month-plan`; short batches avoid gateway output truncation and persist completed weeks when a later request fails.
- Reuse the existing Research Hub, Brand Kit, and Photo Studio for source articles and visual preferences rather than maintaining duplicate settings.
- Resolve role-based UI state through `useUserRole`, never profile fields; privileges originate from the protected role table and server validation.
- Keep pending calendar strategy metadata optional in client types until its migration is applied; generated database types must reflect the live schema rather than assumed columns.
- Persist editorial versions, accessibility and assisted reviews in the calendar strategy snapshot; this keeps revisions attached to the owner’s draft without new parallel tables.
- Review only real Research Hub sources and invalidate results when the text changes; AI output is assistance, never ethical certification or verified clinical evidence.
- Store per-slide palette, position and signature in carousel slides, using Brand Kit tokens; display private photos with fresh signed URLs rather than storing expiring signatures.
- Slide look lives on each slide (`template`, `fontPair`, palette, position) and is rendered only by `CarouselSlideEditor`; the studio, previews and ZIP export share one renderer so what is seen is what is downloaded.
