# New Westminster in 3D

An interactive 3D model of New Westminster, BC. Fly around the city, colour buildings by year built or height, move the sun by season and hour, search an address, and tap a building for its details.

This is a personal project, not a City of New Westminster product. Façades are illustrative and shadows are indicative only.

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. The page loads its data files over HTTP, so opening `index.html` directly will not work.

## Data

- Building records, neighbourhoods and 2020 aerial photo: contains information licensed under the Open Government Licence – City of New Westminster.
- Heights and terrain: Natural Resources Canada 1 m LiDAR, Open Government Licence – Canada.
- Footprints, roads and bridges: © OpenStreetMap contributors (ODbL) and Microsoft, through Overture Maps.
