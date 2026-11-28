# chinatruckparts.co.za: public website

Static site, zero dependencies. `node build.mjs` writes `dist/`.

- Catalogue: fetched at build time from the `public-catalogue` edge function
  (whitelisted fields only: no cost, prices, stock quantities or POs).
- Join our list: posts to the `contact-signup` edge function, which writes
  `public.contact` (migration `server/0100_public_contacts.sql` in the ctpcore repo). No logins.
- The edge functions and SQL live in `iancrediballs/ctpcore` (`server/edge/`, `server/`).
- Business details: `business.json` (phone, WhatsApp and hours render only when set).

Trucks: `trucks.json` lists the makes and models on the home page. Each one
leads to `/trucks/<slug>/`, which is the CTP Core app itself (Home section
tiles, Find, drawings with hotspots and the parts list), without prices,
requests or logins. Its bundle is `static/app/` + `app-shell.html`, made by
`server/publish_public_app.sh` in the ctpcore repo; rerun that after app
changes. Data comes from the `public-fixture` edge function. A truck only
shows once its section drawings in CTP Core carry that make and model. To add JH7 or C7, add
an entry (photo and logo go in `static/brand/`) and redeploy.

Local preview with a saved catalogue:

    CATALOGUE_FILE=catalogue.json node build.mjs && python3 -m http.server -d dist 4173

## Deploy (Vercel)

Vercel project on the Pro team linked to this repo. Root Directory = repo root,
Framework Preset = Other, no env vars needed.
`vercel.json` sets build command, output directory and headers. Redeploy (or a
Vercel deploy hook on a schedule) refreshes the catalogue and stock flags.

## Go-live order

1. Done 27 Nov: 0100 applied, `public-catalogue` and `contact-signup` deployed.
2. Deploy this project, check the preview URL.
3. Add `chinatruckparts.co.za` and `www` in Vercel, then at GoDaddy: turn off
   forwarding, set the A and CNAME values Vercel shows. Leave MX/TXT (Microsoft 365 email) alone.
4. Move CTP Core to `app.chinatruckparts.co.za` (CNAME), add it to Supabase
   auth redirect URLs, then update `app_url` in `business.json`.
