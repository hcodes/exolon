# Mixed Remastered skies and transitions for screens 29–33

Continue the user's geometry-fitted cosmic backgrounds with a mixed sequence as explicitly clarified during work on the next five screens. Preserve every earlier scene, including pulsar26 and the reduced red body on17. Only Remastered changes; saved maps, opaque structures, gameplay and dynamic layers remain intact.

| Screen | Subject | Clear maximum frame x,y,w,h |
| --- | --- | --- |
| 29 | Amber gas world with a broad storm | 174,10,60,60, right of the ship |
| 30 | Compact stellar stream | 76,19,42,26, inside the upper beam gap |
| 31 | Edge-on galaxy | 82,8,120,28, above the gun |
| 32 | Cyan/violet spatial rift | 152,8,80,64, above/right of the blocks |
| 33 | Olive world with near-vertical golden rings | 80,6,70,78, left of the upper-right chamber |

Generate five transparent painted masters with broad readable features. Use existing offline alpha-bound cropping and uniform contain placement, preserving complete rings and source proportions. The stellar stream is compact because the opening is only32px high. Preserve the intentionally thin aspect of the stream and edge-on galaxy. Other bodies remain moderate and the lower field stays dark.

Add a fourth independently streamed optional image, space-phenomena.jpg (1536×1584; five cells and one blank), through optional spacePhenomena. Growing the third page to15 cells would exceed the established legacy image budget. Freeze the previous three saved pages byte-for-byte. Keep indices0..30 unchanged and append31..35→screens29..33, local fourth-page slots0..4. Preserve required sprite readiness, immutable merged updates, page-local fallback, disposal guards, cache reset and paused-clock effects. No dependency, runtime manifest or archive read.

Archive source PNGs, exact prompts and a new36-source manifest referencing the prior manifest by hash. Test all24 page completion orders, held/malformed pages, exact new and old routing, unpainted34 boundaries, pure geometry, source aspect/size/brightness, actual painted contribution and both scales. Run npm test, production build, relevant Chromium/Firefox/WebKit and legacy scenarios. No commit, push or deployment; browser runs do not establish physical-device testing.

## Smooth sky transitions (explicitly authorized)

The user chose both painted portals/rifts and smooth changes of sky between screens. Crossfade only the backdrop over450ms of simulation-derived visual time on adjacent gameplay screens. Structures, actors, input and physics switch immediately; do not blend whole gameplay frames. Pause freezes the blend, reverse-time/new-game/menus/artwork replacement reset it, and reduced-motion mode snaps immediately. A rapid second crossing starts from the currently visible blend. Keep at most three bounded backdrop buffers, release temporary buffers after completion and all buffers on reset. No RAF, timer, wall clock, model mutation or new dependency. Existing static scenery caching remains separate; the transition owns the backdrop cache so intermediate frames never become a stale static layer. Add deterministic time/lifecycle tests and real browser pixel checks for start/mid/end, pause, reset, interrupted transition and scenery remaining immediate. Preserve independent screenshot/cache checks by resetting between isolated scene captures.

The unassigned silver, rose and cyan-rift planet studies remain archived for possible later screens; this batch uses only two planet masters and three phenomena.
