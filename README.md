# Cricket Atlas 2027

[Open Cricket Atlas](https://gurupatel107.github.io/cricket-atlas-2027/)

Explore the eight South African grounds hosting the 2027 Men's Cricket World Cup. Filter 41 fixtures by team, venue or round. Use **+** to add matches to a route. The map numbers stops in date order and saves the selection in the current browser.

The [ICC schedule](https://www.icc-cricket.com/tournaments/cricketworldcup/news/fixture-schedule-announced-for-icc-men-s-cricket-world-cup-2027) is a snapshot. Super 7 teams depend on qualification. Distances are direct estimates between grounds.

## Run locally

Use Node.js 24 and run `npm ci`, then `npm run dev`. For a production build use `npm run build` and serve the dist folder over HTTP. The release ZIP contains the built site. After extracting it, run `python3 -m http.server 8000` inside that folder and open http://localhost:8000.

Run `node --test *.test.js` for the planner and place tests. With the dev server on port 5173 and Google Chrome installed, run `node check.mjs` and `node explore-check.mjs` for desktop and mobile checks. The Explore checks use live street tiles.

Map boundaries from [amCharts](https://www.amcharts.com/). Flags from [flag-icons](https://github.com/lipis/flag-icons). Their license files are in public.

## Map views and saved places

- **Atlas** gives a Three.js overview of South Africa. **Explore** uses MapLibre GL JS with [OpenFreeMap](https://openfreemap.org/) street tiles and OpenStreetMap data. Street detail requires WebGL and internet access. The browser requests tiles for the visible area directly from the provider. No API key or Google Cloud project is needed.
- In **Explore**, select a city or fixture to zoom to its stadium. **Fit route** shows the match venues and visible saved pins. The city menu can also return to the national view.
- Open **Places** and zoom to street level to browse nearby points of interest. Search checks saved places and named points in the visible map tiles at zoom 13 or higher. The list shows up to 12 nearby results. Coverage varies by area.
- **Add place** lets you tap a location, enter latitude and longitude or paste a Google Maps link. A full link with explicit pin coordinates fills the location. A short link or a link with only a camera position can be saved as a bookmark. Add a pin manually to use directions or see the distance to the nearest ground.
- Add dates, notes, status and a total cost. The timeline shows hotel nights through the night before checkout. Every entered cost counts once toward the budget, including shortlisted options. Leave cost blank for alternatives you want to exclude.
- Filtering by category narrows the list and pins while Places is open. **Hide pins** and the **Saved places** layer in Atlas control the same setting. The browser remembers the selected map view and pin visibility. Saved route copies include places.

## Travel options

In **My route**, turn on **Travel options** for a transfer between consecutive matches. The browser remembers this setting and the departure date for each pair of matches. Travel lines connect venues schematically. Road lines do not follow actual roads. Paarl uses Cape Town airport and Tshwane uses Johannesburg O.R. Tambo.

Nonstop labels are based on [FlightConnections](https://www.flightconnections.com/) airport route lists checked on 16 December 2026. Each label links to the origin airport's list. Refresh the pairs in travel.js as schedules change. A listed route does not guarantee operation or seats on match dates. **Skyscanner** (India) and **KAYAK** (South Africa) each open a one-way search in a new tab for the chosen airports and departure date.

## Trip planner

- Pick matches to display the timeline. Select a day to locate the match or overnight city. A transfer defaults to the day after the preceding match, or the match day for same-day fixtures. Change it under **My route**. The planner assigns the transfer night to the destination and treats consecutive matches at the same stadium as a single stay.
- **Hotels** sets the number of nights before the first and after the last match. Each defaults to one. Adjust individual date ranges to explore other options on Booking.com. These search-only edits reset when the dialog closes. **Near stadium** opens Google Maps without dates.
- **Layers** controls the map and the city shortcuts for airport, hotel and attraction searches. Airport codes indicate the airport serving the city. Map labels are positioned near the venue. The optional tilted view shows raised flight arcs.
- **Budget** accepts whole-trip estimates in one currency and an optional exchange rate. Enter the rate manually or request a reference rate from [Frankfurter](https://frankfurter.dev/). Entries and rates stay fixed until edited. Clear the amounts to change entry currency.
- **Save & compare** creates named snapshots including matches, transfer dates, extra nights and budget. Opening a copy loads it into the editable current route. All plans and settings are local to this browser and site.
