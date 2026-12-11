# Unfinished

These are not done. The sign-in buttons for the first four are on the approved screens and only explain that they are not ready.

- Google sign-in
- Apple sign-in
- Yahoo sign-in
- Phone number sign-in
- Custom SMTP for auth emails. Supabase’s built-in mailer is rate-limited, so password resets and confirmations will stall once that limit is hit.
- Running `supabase/APPLY_ME.sql` in the new project (`mfulqwlmodtgbbddbjzv`). This repo does not have the database password or the service-role key, so the SQL was not applied there.
- Supabase Auth site URL and redirect allow-list (see `docs/DEPLOY_PLAN.md`)
- Supabase email template copy and the reset-password redirect
- Updating GitHub Actions secrets if they still point at the old project `ppivpejdagvzjodfrtki`. A non-empty `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` secret overrides the public project at build time.
- Deployment to www.uniqu3auto.com. The live site is still 0xreyes’s GitHub Pages. Do not change DNS until that plan is followed.
- Mechanic dashboard
- Booking steps, search, suggestions, mechanic reviews, and arrival preview from the other UNIQU3 app (the export was not available for this build)
- A real booking flow, assignment, and payments
- City auto-fill. State fills from the ZIP prefix. City is typed.
- An Instagram tracked-history number. The seed leaves a comment only. Do not invent one.
- Live or expanding ZIPs. `service_areas` is empty on purpose, so every signup currently sees “We’re coming to your area!”
