# Arcade accessibility audit

Baseline: WCAG 2.2, levels A and AA. Date: 26 December 2026. Page: `/arcade/`.

**Conclusion: conditionally ready, with documented limits.** Every problem found in the tested
scope is fixed and retested. It has not been used with a real screen reader or by disabled
people, so this is not a claim of full conformance.

## What was tested

Headless Chromium with software graphics, axe-core 4.14.1, and scripted keyboard and touch
input. States: the shut door (desktop, phone, returning visitor), going in, inside, a cabinet's
card, the floor guide, and the plain list shown without 3D. Sizes: 1280 x 720, 640 x 360
(200% zoom), 320 x 256 (400% zoom), and a 390 x 780 phone with increased text spacing.

The scanner reported no failures even before the fixes. Everything below was found by hand.

## Findings, all fixed

| # | Severity | What was wrong | Criterion | Fix |
|---|---|---|---|---|
| 1 | High | On phones and when zoomed in, the cabinet card sat on top of the open floor guide and hid the focused buttons (every one at 400% zoom) | 2.4.11 | The card is hidden while the guide is open if there is no room for both; the guide no longer scrolls under the top bar |
| 2 | High | With a screen reader on a computer the door could not be opened: it keeps the arrow and letter keys, and the button pad existed only on phones | 2.1.1, 4.1.2 | The pad is there on every device. With a keyboard it is out of sight until someone tabs to it. It still gives no hint |
| 3 | High | Nothing was announced: not going in, not arriving at a cabinet, not getting tokens | 4.1.3 | One status line says each of these |
| 4 | Medium | Lights and screens moved with no way to stop them except a system setting | 2.2.2 | Motion on/off in the floor guide, remembered |
| 5 | Medium | W, A, S, D, Q and E always acted, which speech-input users can set off by talking | 2.1.4 | Letter keys on/off in the floor guide, remembered. Arrows and Enter still do everything needed |
| 6 | Medium | Sound began at the door, before the sound button appeared | 1.4.2 | The button appears as soon as there is sound; the choice is remembered |
| 7 | Medium | The focus ring on the yellow card had a contrast of 1.0 to 1 | 1.4.11, 2.4.7 | A white ring with a dark band either side; at least 15 to 1 on the card |
| 8 | Medium | Card descriptions were cut off after three lines on small or zoomed screens | 1.4.4, 1.4.10, 1.4.12 | Shown in full; the card scrolls if it must |
| 9 | Medium | Focus was dropped on going in, and when stepping between cabinets | 2.4.3 | Focus goes to the room, then follows from card to card |
| 10 | Low | The change machine worked only with a mouse or finger | 2.1.1 | Walk to it from the floor guide, then press Enter |
| 11 | Low | The instructions faded after 14 seconds for good | 3.3.2 | Kept in the floor guide |
| 12 | Low | Fifteen buttons all called "Walk to it"; a sound button with two conflicting states; new-tab warning missing on phones | 2.4.6, 4.1.2 | Named after their cabinet; one state; warning in every start button's name |
| 13 | Low | Some text in the cabinet games blinked up to six times a second | 2.3.1 (preventive) | Blinking text now changes at most two and a half times a second |
| 14 | Low | The 3D view had no description | 1.1.1 | Described, with a pointer to the floor guide |

## Measured

- **Contrast**, taking the worst thing that could show through each panel: lowest text value 4.7 to 1
  ("Out of order" on the card); pad arrows 4.2 to 1. AA asks for 4.5 and 3.
- **Flashing**: in each game, the largest share of the screen that reversed brightness more than three
  times in any second was 6.2% (FriendBets), down from 12% (Chess Coach). That is moving detail, not
  blinking. Even with a cabinet screen filling 650 x 480 pixels it is under the WCAG area limit of
  21,824 pixels. This was measured with a script, not a certified flash analyser.
- **Targets**: every button is at least 40 pixels high.

## Limits

- **Not tested:** NVDA, JAWS, VoiceOver, TalkBack, voice control, switch access, Firefox and Safari.
  Announcements were read from the page, not heard.
- **The door code is a memory test with no hint. That is the owner's decision.** People who were not
  told the code cannot get in, whatever their ability.
- The room itself is visual. The floor guide is its equal for everything that opens something; the
  house games and decoration are described only in one sentence.
- A project's own app, opened from its cabinet, was not part of this audit.

## Checking it again

    bash build.sh && (cd dist && python3 -m http.server 8765 &)
    node tools/arcade/check-access.mjs door
    node tools/arcade/check-access.mjs settings
