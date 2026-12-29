# Public website

The public routes use a scoped blue and yellow theme. The generated shared
tokens remain unchanged for the locked admin interface. Public language and
theme preferences are stored in `pd-public-locale` and `pd-public-theme`
cookies.

The server reads the backend API base through the existing API client. Public
discovery uses `/api/discovery`, area lookup uses `/api/area/search`, and the
new catalogue and search routes use `/api/public`. A missing backend displays
an unavailable state. A missing published record displays an empty state or
404. No account, checkout, payment or booking workflow is implemented here.

Optional deployment settings:

- `PUBLIC_ANDROID_STORE_URL` and `PUBLIC_IOS_STORE_URL` enable approved store
  links on the app page. Only HTTPS links to the respective store hosts are
  accepted.
- `PUBLIC_PRIVACY_APPROVED` and `PUBLIC_TERMS_APPROVED` independently enable
  the existing legal text after review. Both default to a pending state.
- `PUBLIC_SITE_URL` enables canonical URLs using the approved HTTPS origin.

The default mark is a temporary visual identifier pending the approved logo.
Publication records and the database migration require separate review before
deployment. No publication data is seeded by the website.
