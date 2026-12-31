# New Westminster in 3D

An interactive 3D model of New Westminster, BC. Fly around the city, colour buildings by year built, height or storeys (recorded, or estimated from height), move the sun by season and hour, search an address, and tap a building for its details.

This is a personal project, not a City of New Westminster product. Façades are illustrative and shadows are indicative only.

**Redesign a street** lets you pick a street or a single block, by name or by tapping it, and lay one of three street designs on it at true scale: Repaint, Great Street or Transit corridor. You can redesign several streets, compare with today, and copy a link that opens the same streets.

The designs are concepts, not engineering drawings. Street widths are assumed from the type of street (20 m between property lines, reduced where buildings stand closer), except on Twelfth Street between Fifth and Eighth Avenues, where they were measured. Divided roads, very short blocks and bridges are left out.

- `streets.json`: street lines, names, crossings and widths
- `designs.js`: fits each design to a street's width
- `redesign.js`: the panel, the picking and the 3D drawing

**Regional plan** shows the main bike routes and rapid bus lines from TransLink's *Transport 2050: 10-Year Priorities* (2022) as dashed lines. They were traced from the plan's small regional maps (`plan.js`), then drawn along the closest suitable roads and paths. TransLink has not decided the exact streets. This project is not connected to TransLink.

**Time-lapse** (`lapse.js`) raises each building in the year it was built, according to the City's building records. It shows only buildings that still stand, and leaves out those without a recorded year.

**SkyTrain and RapidBus** (`transit.js`, `transit.json`) shows today's lines and SkyTrain stations, dashed where trains run underground. It uses TransLink's schedule data. Some of the data used in this product or service is provided by permission of TransLink. TransLink assumes no responsibility for the accuracy or currency of the Data used in this product or service.

## Vancouver

`vancouver/` holds the same model for the City of Vancouver, with every feature above. Both cities share `app.js`, `decor.js`, `plan.js`, `redesign.js` and `lapse.js`. Each city has its own `city.js` with its texts, camera places and data files.

- Vancouver is about 15 times larger, so its buildings, trees and ground come in one-kilometre tiles (`vancouver/t/`). Everything loads in a light version first. Windows, small parts, trees and sharp ground follow near the camera.
- The ground is painted from map and LiDAR data. It is not an aerial photo.
- Widths between property lines come from City maps for most streets. Widths between curbs are assumed from the type of street. A divided road counts as one street that keeps its median; its roadways are estimated from the map.
- Recorded years built stop at 2022. Main buildings on one property share a year.

## Run locally

```
python3 -m http.server 8000
```

Then open http://localhost:8000. The page loads its data files over HTTP, so opening `index.html` directly will not work.

## Data

- Building records, neighbourhoods and 2020 aerial photo: contains information licensed under the Open Government Licence – City of New Westminster.
- Heights and terrain: Natural Resources Canada 1 m LiDAR, Open Government Licence – Canada.
- Footprints, roads, street lines and bridges: © OpenStreetMap contributors (ODbL) and Microsoft, through Overture Maps.
- Vancouver: contains information licensed under the Open Government Licence – Vancouver (property tax report, parcels, addresses, heritage sites, streets, right-of-way widths).
