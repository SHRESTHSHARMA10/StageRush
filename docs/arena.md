# StageRush 3.0 arena

**DEMO EVENT — NOT AN OFFICIAL CONCERT OR TICKET OFFER.**

These are illustrative seating plans. All six fictional performances share a design, each with independent physical seats and inventory. Sightlines and the audience are simulations. They cannot predict the view at a real venue.

![StageRush overview with numbered tiers and standing areas](arena-overview.webp)

## Explore a performance

1. Open **Concerts**, choose a date and select **Choose seats in 3D**. Tap a coloured section, a label or the list of tiers. Drag to orbit, pinch or scroll to zoom, and use two fingers or right-drag to pan. The expand control enlarges the map. Escape exits the enlarged view.
2. Switch between blocks using the buttons in the picker. Turquoise seats are available, lime marks your selection, amber marks a reservation and muted violet marks a sale. Select again to remove. Each row and number is also in the seat menu. Select up to six seats or choose one standing area and a quantity.
3. **Audience view** looks toward the stage from the selected chair in that section. The camera uses the seat coordinates plus 1.02 units of seated eye height. A standing view uses the zone centre at 1.69 units. With no selection in a block, the camera uses a middle seat. Drag to look around and use +/− to adjust the field of view. Try another section or seat with the comparison controls. This leaves your basket intact.
4. **Seat map** returns to the block. **Overview** returns to the whole venue. **Hold for 5 minutes** sends the selection to the server. Selecting or previewing alone never reserves inventory.
5. **2D** switches to a keyboard-accessible SVG and numbered row buttons. Choose a block using Tab and Enter, or the section list. The same map activates on a scene load failure. Use the picker to complete a booking even without WebGL.

![The view from a seat in the lower bowl](arena-audience.webp)

## Seating model

| Tier | Blocks | Rows per block | Seats per row | Numbered seats |
| --- | ---: | ---: | ---: | ---: |
| VIP (West, South and East) | 3 | 4 | 18 | 216 |
| Premium 201–206 | 6 | 5 | 12 | 360 |
| Lower Bowl 301–306 | 6 | 5 | 16 | 480 |
| Upper Bowl 401–406 | 6 | 4 | 18 | 432 |
| Total | 21 | | | 1,488 |

Fan pit and general admission (Floor) use separate standing inventory. The figures above are capacities. Live counts depend on sales and holds.

Flyway V9.2 runs only with the demo locations. It curves the existing banks and adds 1,272 physical seats per listed stadium with corresponding event inventory. It retains the original section names, row labels, seat numbers, prices, seat IDs, reservation references and tickets. Archived shows keep their original layout. Existing volumes upgrade in place when the updated backend starts. Never delete a volume to apply this change.

## Model choice

| Candidate | Evaluation |
| --- | --- |
| [Grab3D Concert Stage, lightweight](https://grab3d.com/models/buildings/concert-stage/) | Selected. CC0, 36,385 triangles, 2,206,936 bytes, self-contained glTF 2 binary with embedded textures. Textured platform, trusses, monitors, PA and PAR lamps. |
| [iPoly3D Concert Stage](https://poly.pizza/m/CZHsATnid7) | CC0. 14,748 triangles, 601,444 bytes. Four simple materials and less surface detail. |
| [Innerscene Arena](https://www.innerscene.com/tools/library/3d-parts/arena-2eda82fe) | Listed as CC0 and 7.5 MB. The download returned a notice mesh. Interior geometry was unavailable for evaluation. |

The [bundled stage](https://grab3d.com/dl/concert-stage/concert-stage-light.glb) retains its [CC0 licence](https://creativecommons.org/publicdomain/zero/1.0/). The higher-detail variant would add geometry to the same stage. A complete stadium would require matching its prebuilt chairs to the database. StageRush builds its curved decks from real rows instead. Three.js adds suspended speaker arrays, a radial LED graphic, [licensed concert photography](photography.md) on the side screens, beams, roof trusses and phone lights. Instanced spectators and procedural silhouettes replace the former crowd cutout. Audience figures are illustrative and carry no inventory or pointer events.

## Performance and inventory

- The route loads Three.js, React Three Fiber and the self-contained GLB on demand. The renderer draws on change and caps pixel ratio at 1.5. The camera honours reduced motion. Textures are local, including embedded stage images loaded through the production image policy.
- Each block uses instancing. Overview chairs have 24 triangles. Only the focused block uses detailed chairs, a shared number texture and per-seat raycasting. The overview picks broad section surfaces. The floor crowd and seated spectators load only in audience view.
- The layout endpoint supplies section IDs, row labels and transforms. The event inventory endpoint supplies availability and prices. The client joins by ID. Each instance maps to a seat in its block array, and seat and zone keys retain separate prefixes. WebSocket invalidations refresh inventory. PostgreSQL decides whether a claim succeeds.
- The venue JavaScript chunk exceeds Vite’s default warning threshold. It remains separate from discovery and checkout. Low-power device performance needs hardware testing. The camera, stage position and outer shell are tailored to this demo layout.

## Regression checks

Run the frontend and backend tests in the [README](../README.md) and the [isolated checks](deployment.md). To exercise the fallback, block the GLB request and reload. In a second guest session, watch a new upper- or lower-bowl seat while the first session holds it. Reload checkout, simulate a decline, retry with approval and verify the ticket row and seat in the wallet. Confirm the second guest sees reserved then sold. Use a disposable demo database for purchases.
