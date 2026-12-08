# Shankar K website

Static copy of [shankark.com](https://shankark.com), plus a two-page training funnel.

## What's here

| Path | What it is |
| --- | --- |
| `index.html`, `services/`, `media/`, `sebi-disclosures/`, `contact/`, `call/`, `privacy-policy/`, `testimonials/`, `status-report/`, `grievance-escalation/` | Exact copies of the live pages (WordPress + Astra + Elementor), with every stylesheet, script, font and image saved locally in `wp-content/` and `wp-includes/`. |
| `free-training/` | Locked training video: no skipping ahead, speed menu, resume, and "Book my call" unlocks after `UNLOCK_SECONDS` of watching. |
| `thank-you-call/` | Booking confirmation: save contact (vCard), confirm on WhatsApp, reschedule, testimonials, FAQ, booking tracking. |
| `assets/funnel/` | The funnel's code and styles. **All settings are in `assets/funnel/config.js`.** |
| `_tools/` | Scripts to refresh the copy and rebuild the funnel pages. |

The funnel works the same way as the BDA training funnel, in Shankar's brand and inside the real site header and footer. "Free Training" is added to the site menu.

## Before going live

In `assets/funnel/config.js`:

- `VIMEO_VIDEO_ID`: still a **test video** (Sintel). Replace with Shankar's training on Vimeo (a paid Vimeo plan hides Vimeo's own controls).
- `BOOKING_URL`: currently goes straight to the thank-you page. Point it at the booking calendar, and set the calendar to redirect to `/thank-you-call/` after booking.
- `TRAINING_HEADLINE` / `TRAINING_SUBHEADLINE`, `FAQ`: review the copy.
- `META_PIXEL_ID`, `GOOGLE_TAG_ID`: add when available.

## Run locally

```sh
python -m http.server 8765
```

Then open <http://localhost:8765/>.

## Refresh from the live site

```sh
python -I _tools/mirror.py .            # re-download pages and assets
python -I _tools/build_funnel_pages.py  # rebuild funnel pages + menu item
```
