# POV Labs website

Static site for POV Labs. No build step: the files in this repository are served as they are by GitHub Pages.

## Pages

- `index.html`: the home page (embodied data).
- `records/index.html`: the company-records page for business owners.
- `deidentify/index.html`: the de-identification page for data brokers and AI data buyers.
- `404.html`: shown for unknown addresses.

## Assets

- `assets/css/pov.css`: all styles for every page.
- `assets/js/pov.js`: theme toggle, line drawings, hero pixels, globe, sample-clip player, the sample record on the de-identification page, and forms.
- `assets/js/anm/`: the two text animation scripts (they need GSAP, loaded from jsDelivr).
- `assets/media/carrots.mp4`, `carrots.json`, `carrots.jpg`: the sample clip, its 21-point hand tracks (2D for the overlay, 3D for the rotating view) and its poster. It is an open reference clip from the Humanola Egocentric Hand-Pose Dataset, Sample Delivery (Humanola Inc., CC BY 4.0), cut, cropped and re-encoded. Keep the credit line under the viewer: the licence requires it.
- `assets/brand/`: icons and the link-preview image (`og.png`).

## Preview locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000/.

## Things to know

- The forms open the visitor's email app with a pre-filled message to hi@pov-labs.com. To post to a form service instead, set `FORM_ENDPOINT` at the top of `assets/js/pov.js`.
- The page metadata (canonical address, link-preview image) points at https://www.pov-labs.com/.
- Fonts come from Google Fonts and GSAP from jsDelivr, so the pages need network access to look and move as designed.

## Domain

The `CNAME` file tells GitHub Pages to serve the site at www.pov-labs.com. The DNS records for the domain are set at the registrar, not here.
