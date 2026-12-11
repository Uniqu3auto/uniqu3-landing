# Owner stats

Visit rows and lead rows are not public. The anon key can insert a page view and can read `heartbeat` only. Counts show up on `/owner/stats` for a profile with `is_admin = true`, through `owner_stats()` and `owner_leads()`.

Tracked history (the family-and-friends line and any later baselines) is listed on its own. “Counted on this site” is only rows in `page_visits`. Combined total adds those two numbers. The stats page does not call a baseline an estimate.

Instagram is detected without a bio-link change: the in-app user agent contains `Instagram`, or the referrer host is `instagram.com` or `l.instagram.com`. Facebook uses `FBAN` / `FBAV` or a facebook.com referrer. TikTok uses `musical_ly` or `BytedanceWebview`. `?src=` or `utm_source` overrides that. No referrer and no in-app browser is `direct`.

The SQL editor, as the database owner, can read the same numbers:

```sql
select note, count, as_of
from public.click_baselines
order by note;

select count(*) as counted_only
from public.page_visits;

select
  (select count(*) from public.page_visits)
  + (select coalesce(sum(count), 0) from public.click_baselines) as combined_total;

select day, path, source, visits, unique_visitors
from public.page_visit_counts
order by day desc, path, source;

select role, count(*)
from public.profiles
group by role
order by role;

select zip, status_at_signup, count(*)
from public.zip_interest
group by zip, status_at_signup
order by count(*) desc;

select full_name, role, phone, email, city, state, zip, created_at::date as date, marketing_opt_in
from public.profiles
order by created_at desc;
```

`page_visit_counts` is not granted to the anon or authenticated API roles.
