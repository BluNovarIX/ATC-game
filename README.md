# ATC Game

A lightweight browser-based airport and air-traffic management simulator by BluNovarIX.

## Play

https://blunovarix.github.io/ATC-game/

## Airport data

The deployment workflow builds a static `airport-data.json` snapshot from OpenStreetMap aeroway features for every selectable airport. Where mapped, this includes runway surfaces, taxiways, taxilanes, aprons, terminals, gates, parking positions and holding positions. Aircraft taxi routes use connected mapped taxiway linework when a suitable route is available.

Runway identifiers, threshold coordinates, headings and dimensions are supplemented from the OurAirports public-domain runway dataset. The game uses these coordinates to align approach, landing and take-off movement with the selected runway.

Airport geometry is simplified for an SVG game display and is not an operational aeronautical chart. OSM coverage varies by airport; the game retains a lightweight fallback layout where detailed mapped features are unavailable.

### Data attribution and licences

- © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright) — Open Database Licence (ODbL).
- [OurAirports open data](https://ourairports.com/data/) — public domain.

The airport-data build runs during GitHub Pages deployment. It queries public data services, so a deployment can fail if those services are temporarily unavailable.

## Current prototype

- Responsive desktop and mobile operations dashboard.
- Automatic traffic generation with fictional airlines.
- Separate arrivals and departures lists.
- Selectable landing and departure runways with wind-based recommendations.
- Approach, landing, taxi-in, turnaround, pushback, taxi-out, runway entry and take-off stages.
- Airport layouts based on open aeroway geometry where available.
- Airport funds, passenger satisfaction, terminal capacity and ground-services upgrades.
- Local save data and game settings.

## Controls

1. Choose an airport and start mode.
2. Monitor automatically generated arrivals and departures.
3. Select an aircraft in the traffic list or on the map.
4. Issue the available instruction for its current state.
5. Manage runway use, turnaround and airport investment.

## Development direction

This remains a management-simulation prototype. Airport-specific taxi routing is best-effort where OSM taxiway centreline geometry is mapped; full ground-movement conflict detection, runway separation, realistic stand allocation and operational chart fidelity are not yet implemented.
