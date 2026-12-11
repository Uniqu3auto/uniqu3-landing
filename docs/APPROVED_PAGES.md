# Approved pages

The owner approved these screens. This build matches the reference images in the owner store (`splash-before-touch`, `splash-after-touch`, `customer-signin`, `mechanic-signin`).

| Page | Route | Status |
| --- | --- | --- |
| First-touch splash | `/` (same screen at `/login`) | Approved |
| Customer sign-in | `/login/customer` | Approved |
| Mechanic sign-in | `/login/mechanic` | Approved |

Before the first touch the splash shows the UNIQU3 wordmark, MOBILE MECHANICS, and “Browse without signing in”. It does not show the swipe line or the Mechanic / Customer bubbles. After a touch, click, or keypress it shows `< Swipe Left For Mechanics - Swipe Right For Customers >` plus those two bubbles.

The sign-in screens keep Uniqu3, Switch role, Continue with Google / Apple / Yahoo / phone number, Email, Password, Show password, Continue, and “New here? Create account”. Google, Apple, Yahoo, and phone are visible and not wired. Tapping one shows: “This sign-in option is coming soon. Please use email for now.”

## Ported, pending owner review

These pages were brought over from the app export and adapted for the static site. They are not the four approved screens.

| Page | Route |
| --- | --- |
| Marketing home | `/home` |
| Create account | `/login/customer/create-account`, `/login/mechanic/create-account` |
| Forgot and reset password | `/login/customer/forgot-password`, `/login/mechanic/forgot-password`, and the reset pages |
| ZIP code and result | `/login/customer/zip`, `/login/mechanic/zip` |
| Customer and mechanic homes | `/customer`, `/mechanic` |
| Profiles | `/customer/profile`, `/mechanic/profile` |
| Nine-step booking | `/book` |
| Booking confirmation | `/book/confirmation` |
| Search | `/search` |
| Describe the problem | `/describe` |
| See-all grids | `/browse/categories`, `/browse/mobile`, `/browse/popular`, `/browse/quick`, `/browse/road-trip`, `/browse/winter` |
| Arrival preview | `/preview/on-the-way` |
| Account, inbox, bookings placeholders | `/account`, `/inbox`, `/bookings` |
| Privacy and terms | `/legal/privacy`, `/legal/terms` |
| Owner stats | `/owner/stats` |
| Previous marketing page | `/about` |

## Awaiting approval

Built in this run, not yet approved:

- Customer and mechanic create-account
- Forgot password and reset password
- ZIP code screen and the “We’re coming to your area!” result
- Customer and mechanic home, profile, and booking gate
- Privacy and terms
- Owner stats (`/owner/stats`)
- The existing marketing page, moved to `/about` with its original wording (including the section that was already on that page)

The separate app export (booking steps, search, suggestions, reviews, arrival preview, and the rest of that app) was not in the store while this version was built, so those screens are not ported here.
