# Third-party material in workbench/

| what | where | licence |
|---|---|---|
| MediaPipe Tasks Vision 0.10.21 (hand tracking runtime) | `vendor/mediapipe/vision_bundle.mjs`, `vendor/mediapipe/wasm/` | Apache 2.0 (`vendor/mediapipe/LICENSE.txt`) |
| MediaPipe Hand Landmarker model (float16) | `vendor/mediapipe/hand_landmarker.task` | Apache 2.0 |
| Chakra Petch (300, 500, 600; Latin) | `fonts/chakra-petch-*.woff2` | SIL OFL 1.1 (`fonts/OFL-chakra-petch.txt`) |
| Three.js 0.187 (already in the repo) | `../vendor/three.min.js` | MIT (`../vendor/LICENSE-three.txt`) |
| Public Sans (already in the repo) | `../assets/fonts/` | SIL OFL 1.1 |

The photographs and films in `plates/` and the hand-lettered discs in `discs/` (those
marked `"burned"` in `discs.json`) were generated for this page.

The spoken greetings mixed into `record/*.mp3` (sources in `../tools/workbench/record/`) were generated for this page with a stock synthetic
voice. They are not a recording or an imitation of any person or character.

The album covers in `discs/` are the property of their respective owners. They are shown
small, to identify the records in the wallet, and are not licensed for redistribution.
Removing a cover file and its `art` entry in `discs.json` leaves that sleeve with a
plain disc.

The music in `record/*.mp3` (source: `../tools/workbench/record/holo-table-music.mp3`) was supplied by the site's owner. Its licence has not been
checked here; if it is a commercial recording, it is not licensed for redistribution.

No code from other projects was copied into `js/`.
