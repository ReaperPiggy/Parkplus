# Park+ redesign: gate log and car lock

A working web app of my Park+ redesign, a UX/UI course case study. It covers two tasks:

- **See when your car entered or left the society.** This takes 6 steps in the current app and 3 here: Home → Vehicle activity → Trip details.
- **Lock the car at the gate.** This takes 4 taps in the current app; here it is 1 tap plus a confirmation, and one more to undo.

This is a student concept. It is not affiliated with Park+.

## What works

- **Home:** the car card shows whether the car is inside, its last entry and last exit, and buttons to view activity and to lock the car.
- **Vehicle activity:** trips are grouped by day, with Last 7 days, 30 days and Pick dates filters.
- **Trip details:** each trip shows its exit and entry, the gate, and how long the car was out. You can report a wrong entry or share the trip.
- **Lock and unlock:** both go through a confirmation sheet, and the locked state is kept between visits.
- **Install on a phone:** it can be added to the home screen and works offline after the first visit.
- **On a computer:** it shows inside an iPhone frame, with a switch between **iPhone 16 Pro** (402 × 874) and **iPhone 16e** (390 × 844). On a phone it fills the screen. To open a specific frame, use `?device=16e` or `?device=16pro`.

Services, Profile, the car-needs tiles and the offer are outside this case study. They show a short message instead.

## Files

```
index.html             screens, tab bar, icon set
css/app.css            design tokens and components (Inter, purple #4F2CD9)
js/data.js             demo vehicle, society and trips (edit these)
js/app.js              routing, lock state, filters, sheets
manifest.webmanifest   lets the app be installed on a phone
sw.js                  offline cache
icons/                 app icons
```

There is no build step and nothing to install: it is plain HTML, CSS and JavaScript.

## Run it locally

Open a terminal in this folder and run:

```
npx http-server -p 5180
```

Then open http://localhost:5180. You can also open `index.html` directly in a browser; everything works except offline mode.

## Put it on GitHub Pages

1. Create a new repository on GitHub, for example `parkplus-redesign`.
2. In this folder, run:
   ```
   git init
   git add .
   git commit -m "Park+ redesign web app"
   git branch -M main
   git remote add origin https://github.com/<your-username>/parkplus-redesign.git
   git push -u origin main
   ```
3. On GitHub, go to **Settings → Pages**, choose **Deploy from a branch**, then select **main** and **/ (root)**.
4. After about a minute the app is live at `https://<your-username>.github.io/parkplus-redesign/`. Open that link on your phone and use **Add to Home Screen**.

## Demo data

`js/data.js` fixes "now" to Sat 26 Sep, 10:12 pm, so the app matches the hi-fi screens. To use the real date, set `DEMO_NOW = new Date()` and add trips with recent dates.

Icons are from [Lucide](https://lucide.dev) (ISC licence).
