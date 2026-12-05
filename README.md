# [Exolon](https://hcodes.github.io/exolon/)

Exolon in TypeScript and Preact, using Canvas 2D and Web Audio: five worlds, 125 screens.

[Play games](https://hcodes.github.io/exolon/)

## Ported platforms and modes

- 🌈 [ZX Spectrum](https://hcodes.github.io/exolon/?platform=zx-spectrum)
- 💾 [Commodore 64](https://hcodes.github.io/exolon/?platform=c64)
- 🖥️ [Amstrad CPC](https://hcodes.github.io/exolon/?platform=amstrad-cpc)
- ⌨️ [Sharp MZ-800](https://hcodes.github.io/exolon/?platform=sharp-mz800)
- 🔴 [Amiga](https://hcodes.github.io/exolon/?platform=amiga)
- 🕹️ [Atari ST](https://hcodes.github.io/exolon/?platform=atari-st)
- 🎮 [Game Boy](https://hcodes.github.io/exolon/?platform=gameboy)
- 🎨 [Game Boy Color](https://hcodes.github.io/exolon/?platform=gameboy-color)
- ✨ [Remastered](https://hcodes.github.io/exolon/?platform=remastered)
- 🌓 [Split](https://hcodes.github.io/exolon/?platform=split) — side-by-side graphics modes
- 🥽 [Exolon VR](https://hcodes.github.io/exolon/?platform=vr) — a separate Three.js/WebXR diorama in the Remastered style

Remastered shares 35 saved object families across 54 static block IDs and all 125 screens. Its single `objects.png` atlas preserves original colors, transparent openings, native repeating segments and source foreground masks; mines and the moving pump reuse the operations atlas. Original references, generation prompts, masters and the comparison catalog are documented in [the object artwork archive](originals/images/remastered/objects-2026-11-28/README.md).

On a new game at screen 1, Remastered opens with a descending ship and a white beam that materializes the astronaut at the original starting position. Gameplay begins after arrival; pause also freezes the sequence. This works in Split and the compatible build. Verify with `npm run check:browser -- --remastered-arrival-only`.

## Running and building

Requires Node.js 22.12 or later and npm. From the repository root:

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:8091. The dev command first builds unminified bundles, then serves **dist/**. Use `npm run build` for a production build with minified JavaScript or `npm run build -- --dev` for a development build. To deploy, copy the contents of `dist/` to a static HTTP server. Source files in `src/` are not served directly: Rolldown compiles TypeScript/TSX and bundles Preact. The build also copies platform PNGs and creates a compatible ES5 version. It clears only `dist/` and leaves `src/` unchanged.

Normal builds copy saved artwork without image generation or archive inputs. To repack the shared object atlas explicitly, run `node tools/graphics/objects.mjs`; this offline tool reads the preserved masters and requires the installed Playwright Chromium browser. See the [runtime asset layout](src/assets/README.md) for the four required Remastered sprite atlases and optional space artwork.

On HTTPS (or localhost), supporting browsers can offer **Install Exolon** in the address bar or browser menu. On iPhone/iPad, use Safari's Share → Add to Home Screen. The installed app opens in a standalone window at the platform picker. Installation availability is controlled by the browser; this does not add offline play or a Service Worker. The web app manifest and its icons use relative, content-versioned URLs, including deployments under `/exolon/`. Check with `npm run check:browser -- --pwa-only`; Chromium also validates installability through DevTools, while all three engines check metadata, icon decoding and the launch URL. These checks do not exercise an OS installation dialog.

Open a platform directly with `?platform=<name>`: `zx-spectrum` (or `retro`), `c64`, `amstrad-cpc`, `sharp-mz800`, `amiga`, `atari-st`, `remastered`, `gameboy`, `gameboy-color`, `split` or `vr`. For example, `?platform=c64&level=41` opens the C64 title at screen 41. Without a valid `platform`, the home page shows the platform picker. The former `platform=cpc`, `game` and `graphics` URL forms are no longer supported. VR opens only after modern secure-context WebXR and WebGL 2 checks pass; otherwise the picker stays available. Direct links may need a first user action to enable audio. Home → Platforms returns to the picker without immediately reopening the linked platform. Check with `npm run check:browser -- --platform-picker-only`.

The Home button stays at the top-left screen edge on every platform and in both orientations. It opens a compact popup below the button, without a heading or close controls. Navigation actions stay in one horizontal row, scrolling on narrow screens; Platforms comes first and returns to the initial launch screen. Start game, Controls, Scores, Pause/Resume, Restart and Menu appear as applicable. Press Home again, click outside or press Escape/Back to close the popup. Settings contains graphics, audio, CHEAT MODE, display and VR view options, plus a Controls reference for keyboard, TV remote and VR controller buttons. Opening either popup pauses an active game; closing it resumes only the game it paused, unless focus, visibility, tracking or controller loss revoked resumption. Home and Settings never open together. Check with `npm run check:browser -- --home-only` and `npm run check:browser -- --settings-panel-only`.

JavaScript errors and unhandled promise rejections are captured before application startup and sent to the existing Yandex Metrika counter as `JS errors → message → stack` visit parameters. Add `?debug=1` (or `&debug=1` after other parameters) to display the bundled [show-js-error](https://github.com/hcodes/show-js-error) panel, copy error details or open a prefilled GitHub issue. Known webOS and extension errors are ignored. Diagnostics use ES5, extracted dark-theme CSS and local assets in both builds. Verify with `npm run check:browser -- --analytics-only`.

## Supported browsers and operating systems

The following are compatibility targets. Browser versions follow [`.browserslistrc`](.browserslistrc); the operating system must be able to run a supported browser.

| Operating system / device                                               | Browser target                                                                                   |
| ----------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Windows, macOS, Linux                                                   | Chrome / Chromium 68+; the latest two Firefox and Edge versions                                  |
| macOS                                                                   | Safari 9+                                                                                        |
| iOS 9.3.5+ and iPadOS                                                   | Safari, including iPod touch 5th generation running iOS 9.3.5                                    |
| Android                                                                 | Chrome / Chromium 68+                                                                            |
| Xbox One, Xbox Series X\|S                                              | Built-in [Microsoft Edge](https://news.xbox.com/en-us/2021/09/23/september-2021-xbox-update/)    |
| PlayStation 4 (PS4)                                                     | Built-in [Internet Browser](https://manuals.playstation.net/document/en/ps4/browser/browse.html) |
| Smart TV: LG webOS, Samsung Tizen, Android / Google TV, Hisense / VIDAA | Built-in TV browsers; Chromium 68 (LG webOS 5, 2020) is the Chromium compatibility floor         |
| Meta Quest 3S (Quest OS), Exolon VR                                     | Meta Quest Browser with WebGL 2 and immersive WebXR over HTTPS                                   |

Older browsers automatically receive the compatible ES5 build. The non-VR games retain touch and keyboard controls, with fallbacks when audio, storage, gamepads or native Fullscreen are unavailable. The home picker offers Split in its eighth banner. Exolon VR is hidden from the picker and remains available through `?platform=vr` in a modern browser after WebGL 2 and immersive VR support are confirmed.

Run `npm run check:browser -- --webos-only` to check webOS 3 automatic fallback with missing native Symbols, visible rendering and startup of all seven non-VR platforms, with and without touch capabilities.

Automated browser checks cover Chromium, Firefox and WebKit, including the compatible build and mobile/TV layouts. These checks do not establish testing on historical Safari, physical phones, iPods, Xbox or PS4 consoles, TVs or Quest headsets; performance on old devices and headset comfort remain unverified. See the [game guide](docs/game.md) for controls and compatibility details.
