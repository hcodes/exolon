# Preserved intro JPEG recovery — 5 December 2026

Recompression changed two Remastered source JPEGs whose original bytes are protected by the independent archival-resource test. The complete inventory of 112 protected resources was checked; these were the two mismatches.

Both originals were recovered from Git commit `78c847a6a7d087253498fa0e8fc03a2d1c350607` and their SHA-256 values were verified before restoring their historical paths:

| Restored original | Original bytes | Recompressed bytes preserved here |
| --- | ---: | ---: |
| `../archive/intro-red-planet.jpg` | 797,423 | 730,810 |
| `../intro-green-weapon.jpg` | 862,525 | 763,600 |

`intro-red-planet-recompressed.jpg` and `intro-green-weapon-recompressed.jpg` retain the recompressed files exactly as found. `manifest.json` records their hashes, original paths, restored source hashes and recovery commit. Existing historical manifests and unit-test expectations remain unchanged.

These are archival sources outside the deployment. Active game artwork is unaffected. Further size optimization belongs in derived runtime resources or separately named copies so that preserved original bytes stay reproducible.
