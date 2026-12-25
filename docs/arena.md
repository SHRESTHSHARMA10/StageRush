# StageRush demo arena

Open a performance, choose **Try demo booking**, then tap a turquoise seat or a labelled standing zone. Dark seats are unavailable. Lime indicates your selection. Drag to orbit, scroll or pinch to zoom, and use the expand button for a larger view. Right-drag or use two fingers to pan the overview. Reset returns to the opening angle.

**Audience view** looks towards the main LED screen from the last selected seat or the centre of the chosen standing area. With no selection, it opens near the rear centre. Drag to look all the way around and use +/− to change field of view. Return with **Seat map**. A preview never places a hold.

![Audience view of the demo arena](arena-audience.webp)

## Model choice

| Candidate | Evaluation |
| --- | --- |
| [Grab3D Concert Stage, lightweight](https://grab3d.com/models/buildings/concert-stage/) | Selected. CC0, 36,385 triangles, 2,206,936 bytes, self-contained glTF 2 binary with embedded textures. Textured platform, trusses, monitors, PA and PAR lamps. |
| [iPoly3D Concert Stage](https://poly.pizza/m/CZHsATnid7) | CC0. 14,748 triangles, 601,444 bytes. Four simple materials and less surface detail. |
| [Innerscene Arena](https://www.innerscene.com/tools/library/3d-parts/arena-2eda82fe) | Listed as CC0 and 7.5 MB. The download returned a notice mesh. Interior geometry was unavailable for evaluation. |

The [selected GLB](https://grab3d.com/dl/concert-stage/concert-stage-light.glb) is bundled in frontend/src/arena under its original filename. [CC0](https://creativecommons.org/publicdomain/zero/1.0/) allows public redistribution. Three.js loads it directly, so no Blender conversion or runtime CDN is required. The application scales the model for the demo arena, fits three screens to it and adds lighting. The screens display a [licensed concert photograph](photography.md). The separate crowd WebP is an original AI-generated cutout. The two upper decks and standing crowd are layered scenic textures. They illustrate the show atmosphere and do not indicate sales or occupancy. Preview sightlines are approximate.

## Rendering and inventory

- The route lazy-loads React Three Fiber and Three.js. The canvas renders on demand with device pixel ratio capped at 1.5. The production CSP allows the embedded images through img-src. The stage loader uses TextureLoader to avoid fetching blob URLs as network data.
- The two curved decks use 16,128 triangles together. Each 376-triangle chair shares a single instanced mesh with the other 215 chairs. The GLB contains no ticket IDs.
- mapVenue joins stock by database IDs. Pointer hits use the same layout array as the instance matrices. Keys retain their seat or zone prefix. WebSocket messages refresh inventory, while reservation and checkout remain server operations.
- If the scene fails, a selectable SVG uses the same coordinates, stock and selection handler. The sidebar remains available. This scenery and map extent are tailored to the demo arena. A new venue requires checking its scale, camera targets and stage position.

## Verification

Run npm test and npm run build from frontend/. To check the fallback, block the concert-stage-light GLB request in browser developer tools and reload the seats page. Choose a zone in the 2D view and confirm that the sidebar updates. Unblock and reload. For a booking check, select a numbered seat, preview it, return to the map, hold it and refresh checkout. Use a private window to verify availability changes before releasing the hold.
