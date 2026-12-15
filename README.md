# Cricket Atlas 2027

[Open Cricket Atlas](https://gurupatel107.github.io/cricket-atlas-2027/)

Explore the eight South African grounds hosting the 2027 Men's Cricket World Cup. Filter 41 fixtures by team, venue or round. Use **+** to add matches to a route. The map numbers stops in date order and saves the selection in the current browser.

The [ICC schedule](https://www.icc-cricket.com/tournaments/cricketworldcup/news/fixture-schedule-announced-for-icc-men-s-cricket-world-cup-2027) is a snapshot. Super 7 teams depend on qualification. Distances are direct estimates between grounds.

## Run locally

Use Node.js 24 and run `npm ci`, then `npm run dev`. For a production build use `npm run build` and serve the dist folder over HTTP. The release ZIP contains the built site. After extracting it, run `python3 -m http.server 8000` inside that folder and open http://localhost:8000.

With the dev server on port 5173 and Google Chrome installed, run `node check.mjs` for the Playwright checks.

Map boundaries from [amCharts](https://www.amcharts.com/). Flags from [flag-icons](https://github.com/lipis/flag-icons). Their license files are in public.

## Travel options

In **My route**, turn on **Travel options** for a transfer between consecutive matches. The browser remembers this setting and the departure date for each pair of matches. Travel lines connect venues schematically. Road lines do not follow actual roads. Paarl uses Cape Town airport and Tshwane uses Johannesburg O.R. Tambo.

Nonstop labels are based on [FlightConnections](https://www.flightconnections.com/) airport route lists checked on 16 December 2026. Each label links to the origin airport's list. Refresh the pairs in travel.js as schedules change. A listed route does not guarantee operation or seats on match dates. **Skyscanner** (India) and **KAYAK** (South Africa) each open a one-way search in a new tab for the chosen airports and departure date.

## Trip planner

- Pick matches to display the timeline. Select a day to locate the match or overnight city. A transfer defaults to the day after the preceding match, or the match day for same-day fixtures. Change it under **My route**. The planner assigns the transfer night to the destination and treats consecutive matches at the same stadium as a single stay.
- **Hotels** sets the number of nights before the first and after the last match. Each defaults to one. Adjust individual date ranges to explore other options on Booking.com. These search-only edits reset when the dialog closes. **Near stadium** opens Google Maps without dates.
- **Layers** controls the map and the city shortcuts for airport, hotel and attraction searches. Airport codes indicate the airport serving the city. Map labels are positioned near the venue. The optional tilted view shows raised flight arcs.
- **Budget** accepts whole-trip estimates in one currency and an optional exchange rate. Enter the rate manually or request a reference rate from [Frankfurter](https://frankfurter.dev/). Entries and rates stay fixed until edited. Clear the amounts to change entry currency.
- **Save & compare** creates named snapshots including matches, transfer dates, extra nights and budget. Opening a copy loads it into the editable current route. All plans and settings are local to this browser and site.
