

# Senior Dev Audit: Bugs & Missing Features

After auditing the codebase end-to-end, here are the real issues and what needs fixing — prioritized by user impact.

---

## P0 — Broken / Critical Bugs

### 1. Profiles are never created on signup
The `handle_new_user()` function exists in the DB but **no trigger** is attached to `auth.users`. Result: every new user has no row in `profiles`, so:
- `ProfilePage` shows blank name/email
- `AdminDashboard` patient list is empty
- `PatientManagement` can't match analyses to users

**Fix:** Migration to add `on_auth_user_created` trigger on `auth.users` calling `handle_new_user()`. Also backfill existing users.

### 2. Protected routes have no auth guard
`/analyze`, `/history`, `/profile`, `/compare`, `/admin` all render even when logged-out. They fail silently or show empty states.

**Fix:** Create `<ProtectedRoute>` wrapper that redirects to `/auth` when no session.

### 3. Mobile navigation missing
`Header` nav links are hidden behind `md:flex`. On phones, only logo + theme + auth button show — Analyze/History/About are unreachable.

**Fix:** Add a hamburger `Sheet` menu for `<md` screens.

### 4. PDF report has no embedded image
The downloaded PDF lists data but never includes the ultrasound image or the heatmap — clinically useless to share.

**Fix:** Embed `result.imageUrl` (and optional `gradcamUrl`) into the PDF using `doc.addImage`.

---

## P1 — Important Missing Features

### 5. History doesn't show TI-RADS classification
The new `classification` field (Benign/Suspicious/Highly Suspicious) is computed but never stored in the `analyses` table, so it can't be filtered or displayed in History.

**Fix:** Migration adds `classification text` and `risk text` columns; `AnalyzePage.saveAnalysis` writes them; `HistoryPage` shows badge + adds classification filter.

### 6. No "delete account" / data export
GDPR-style basics missing from `ProfilePage`.

**Fix:** Add "Export my data (JSON)" and "Delete account" buttons (delete cascades analyses + storage objects).

### 7. Onboarding never re-triggers
Once dismissed, no way to replay the tour.

**Fix:** "Show tour again" button in Profile that clears the localStorage flag.

### 8. No share-link for an analysis
Plan #7 from earlier was approved but never implemented. Skipping for scope; flag as known gap.

---

## P2 — Polish

### 9. Accessibility
Icon-only buttons (theme toggle, profile, zoom controls) lack `aria-label`. Image overlays have no alt text.

### 10. Loading states
`Header` flickers between logged-in/out on initial load (no loading state). Add skeleton.

### 11. Hospital fetch
Already has 3-endpoint fallback, but on total failure the user can't retry without re-uploading. Add retry button.

---

## Implementation Plan

### Files to create
- `src/components/ProtectedRoute.tsx` — session-aware route wrapper
- `src/components/MobileNav.tsx` — hamburger Sheet menu
- `supabase/migrations/<ts>_profile_trigger_and_classification.sql`:
  - `CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users ...`
  - Backfill: `INSERT INTO profiles SELECT id, email, ... FROM auth.users WHERE id NOT IN (SELECT id FROM profiles)`
  - `ALTER TABLE analyses ADD COLUMN classification text, ADD COLUMN risk text`

### Files to modify
- `src/App.tsx` — wrap protected routes with `<ProtectedRoute>`
- `src/components/Header.tsx` — mount `<MobileNav>`, add aria-labels, loading state
- `src/pages/AnalyzePage.tsx` — write `classification` + `risk` to DB
- `src/pages/HistoryPage.tsx` — show classification badge + filter dropdown
- `src/pages/ProfilePage.tsx` — Export Data, Delete Account, Replay Tour buttons
- `src/components/AnalysisResults.tsx` — embed image in PDF, add "Retry" button next to hospital error

### What I will NOT change
- Edge function (`analyze-thyroid`) — already correct per your TI-RADS plan
- `medicalEngine.ts` / `gradcam.ts` — working as designed
- Existing UI text / clinical wording — locked per safety constraints

### Out of scope (call out, don't build)
- Share-link feature (needs RLS rework)
- Email notifications for high-risk (needs SMTP secret)
- Real CNN inference (architecturally impossible in browser/edge)

---

## Risk Notes
- Adding the `auth.users` trigger requires a migration that touches a Supabase-managed schema only via `CREATE TRIGGER` (allowed pattern). The function is already in `public`.
- New columns on `analyses` are nullable, so no break to existing rows.
- `ProtectedRoute` waits for `getSession()` once, then subscribes — prevents flash redirect.

