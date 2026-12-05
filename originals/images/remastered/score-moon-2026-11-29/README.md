# Remastered SCORE Moon — 29 November 2026

The user requested a Moon before Earth that stays with Earth in the SCORE finale, then specified a yellow Moon. The built-in ImageGen tool first generated a transparent gray lunar sprite, then recolored it to golden yellow using that sprite as the edit reference.

- `moon-gray-master.png` preserves the unmodified initial output; `prompt-gray.txt` is its exact prompt.
- `moon-yellow-master.png` preserves the unmodified selected output; `prompt-yellow.txt` is the exact edit prompt.
- The active copy is `src/assets/images/remastered/art/moon.png`, identical to the yellow master. Both generated images are 1254×1254 RGBA, without resampling or manual image editing.

The selected source’s opaque-disc bounds, measured from alpha >240, are x104–1143, y107–1153. Its center (623.5,630) and radius523 define the renderer’s normalization. A smaller initial radius follows the existing compressed diameter scale; the finale uses radius16 at (25,62), leaving the Moon above Earth and outside the score panel. Earth retains its 14-second arrival and stopped upper edge at y96. Reduced motion shows both settled bodies immediately.

Golden-yellow coloration is the requested artistic treatment. These generated details are game artwork, not calibrated lunar observations or historical Exolon resources. Required sprites never wait for the optional, content-versioned Moon request.

SHA-256:

- Selected yellow master and active copy: `b02d826322d39424bed034af3a11c9a23ab8b8c92731151ff9f78d74624fd05a`.
- Initial gray master: `07380a52a8d12e8517524a3f2d405473806541ea8d88ea40a52abd6146743238`.
