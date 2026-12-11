# Deploy plan

Do not do this until the owner says to. Nothing in this branch changes DNS, the GitHub Pages custom domain, or the workflow trigger. www.uniqu3auto.com stays on 0xreyes’s Pages until the steps below are done by hand.

## What is true today

- `www.uniqu3auto.com` is a DNS-only CNAME (not proxied) to `0xreyes.github.io`. The live site is GitHub user 0xreyes’s Pages, not Uniqu3auto’s.
- The apex `uniqu3auto.com` has no A, AAAA, or CNAME, so it does not load as a website.
- The apex does have Cloudflare Email Routing records (MX, SPF, DKIM). Those must stay.
- This repo has no `CNAME` file.
- `.github/workflows/deploy.yml` runs on pull requests, on a push to `main`, and on manual dispatch. A manual dispatch deploys only when the ref is `main`. A push of `mvp-rebuild-2026-12-11` does not deploy. Opening a pull request does run the existing deploy job, which publishes to this repo’s GitHub Pages environment. Do not open that pull request until you are ready for that publish. It still will not move www until the CNAME below changes.
- The public Supabase project is `mfulqwlmodtgbbddbjzv` (`https://mfulqwlmodtgbbddbjzv.supabase.co`). The anon key is in `.env.production` and `src/lib/public-config.ts`. It is not a service-role key.
- If GitHub secrets `SUPABASE_URL` and `SUPABASE_PUBLISHABLE_KEY` are set, the workflow uses them instead. If they still hold the old project `ppivpejdagvzjodfrtki`, update or delete them before the next production build.

## Review link (checked, not deployed)

`gh api repos/Uniqu3auto/uniqu3-landing/pages` shows Pages is already on for this repo:

- `cname`: `www.uniqu3auto.com`
- `html_url`: `http://www.uniqu3auto.com/`
- `build_type`: `workflow`
- certificate approved for `www.uniqu3auto.com`

A GitHub Pages deploy, including one from `mvp-rebuild-2026-12-11`, publishes to that same Pages site. It can change what www serves. No review deploy was made, no CNAME file was added, and no Pages setting was changed.

Safer ways to get a link before touching www:

- Cloudflare Pages on a `*.pages.dev` hostname. That needs an API token from the owner. Nothing was created.
- A new GitHub repo that has Pages with no custom domain, then open `https://<user>.github.io/<repo>/`.
- `npm run build && npx serve out` on the owner’s computer.

## Preview on a computer without replacing the live site

```bash
npm install
npm run dev
```

Open http://127.0.0.1:3000 . That build talks to the public Supabase project only after `supabase/APPLY_ME.sql` has been run. Until then, account calls fail and the pages still render.

A static preview, still only on that computer:

```bash
npm run build
npx serve out
```

Other options, not done here: a private fork’s GitHub Pages, or a second hostname that is not www. Do not point www at any of them yet.

## 1. Back up the current site

```bash
git fetch origin
git branch backup/main-before-mvp origin/main
git branch backup/feature-superbase-before-mvp origin/feature/superbase
git push origin backup/main-before-mvp backup/feature-superbase-before-mvp
```

Download a copy of whatever 0xreyes’s Pages is serving if that account has files that are not in this repo.

## 2. Database

In the Supabase SQL editor for project `mfulqwlmodtgbbddbjzv`, run `supabase/APPLY_ME.sql` once. It creates the tables, RLS, the signup trigger, the booking check, the owner stats functions, the heartbeat row, and the family-and-friends baseline of 100.

Authentication → URL configuration:

- Site URL: `https://www.uniqu3auto.com`
- Redirect URLs:
  - `https://www.uniqu3auto.com/login/customer/reset-password/`
  - `https://www.uniqu3auto.com/login/mechanic/reset-password/`
  - `https://www.uniqu3auto.com/login/customer/`
  - `https://www.uniqu3auto.com/login/mechanic/`
  - `http://127.0.0.1:3000/**` while you are testing locally

Add your own user as admin after you sign up:

```sql
update public.profiles
set is_admin = true
where email = 'you@example.com';
```

`is_admin` cannot be flipped from the website.

## 3. Keep-awake ping

Supabase pauses inactive free projects. After `APPLY_ME.sql` is applied, this public read returns one row and does not expose leads or visits:

`https://mfulqwlmodtgbbddbjzv.supabase.co/rest/v1/heartbeat?select=id,ok`

```bash
curl -sS "https://mfulqwlmodtgbbddbjzv.supabase.co/rest/v1/heartbeat?select=id,ok" \
  -H "apikey: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mdWxxd2xtb2R0Z2JiZGRianp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMDM3OTEsImV4cCI6MjExMjU3OTc5MX0.kNGdpMURzGd6gyg2IVPVfHSKrV_uBIIYaimHocVuAB4" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im1mdWxxd2xtb2R0Z2JiZGRianp2Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTcwMDM3OTEsImV4cCI6MjExMjU3OTc5MX0.kNGdpMURzGd6gyg2IVPVfHSKrV_uBIIYaimHocVuAB4"
```

A healthy body is `[{"id":1,"ok":true}]`. Hit that URL about once a week. Anonymous clients can read only this heartbeat row.

## 4. Publish the site to Uniqu3auto’s Pages

1. Enable GitHub Pages on `Uniqu3auto/uniqu3-landing` from GitHub Actions.
2. Add the custom domain `www.uniqu3auto.com` on that Pages site.
3. Remove `www.uniqu3auto.com` from 0xreyes’s Pages first if GitHub says the domain is already in use. GitHub allows a domain on one Pages site, and the Uniqu3auto org has to pass the domain check.
4. In Cloudflare DNS, keep the record DNS-only (grey cloud). Change the `www` CNAME from `0xreyes.github.io` to `uniqu3auto.github.io`.
5. For the apex, either add GitHub’s A and AAAA records or a Cloudflare redirect from the apex to www. Do not delete the mail records.
   - A: `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
   - AAAA: `2606:50c0:8000::153`, `2606:50c0:8001::153`, `2606:50c0:8002::153`, `2606:50c0:8003::153`
6. In Cloudflare, keep “Always Use HTTPS” on for the site. Leave MX, SPF, and DKIM in place.
7. Merge the approved branch into `main` only when you want the workflow to publish. The workflow trigger stays as it is.

## 5. Rollback

Point the `www` CNAME back to `0xreyes.github.io` and put the domain back on 0xreyes’s Pages if you moved it. The apex mail records stay either way. The Supabase data is separate and is not deleted by the DNS change.
