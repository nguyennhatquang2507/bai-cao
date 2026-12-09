# Repository Guidelines

## Project Structure

Bài Cào is a browser game built with plain HTML, CSS, and JavaScript modules. GitHub Pages serves the repository root. `index.html` loads the app and `404.html` supports direct room links. Keep their shared shell markup in sync.

`assets/js/main.js` wires up navigation and sessions. `assets/js/host.js` and `assets/js/guest.js` handle multiplayer. Game rules live in `assets/js/cards.js` and `assets/js/round.js`, and `assets/js/visible.js` prepares player-specific views. Keep game configuration in `assets/js/core.js`, rendering in `assets/js/view-*.js`, and styles in `assets/css/`. Store avatar images in `assets/images/avatars/` and other images under `assets/images/`.

## Local Development

Run `bash play.sh` from the repository root with Bash and Python 3 available. Open `http://127.0.0.1:8765/` and stop the server with Ctrl+C. The server handles room URLs, and room creation requires internet access for PeerJS. Serve the site over HTTP. The checked-in CSS runs directly without a build.

For SCSS changes, run `npm install` once, then `npm run build:css` to compile `assets/css/home.scss` into `assets/css/home.css`, or `npm run watch:css` to recompile while editing. Commit the generated CSS with its SCSS source; the other CSS files are edited directly.

## Coding Style

Use two-space indentation, JavaScript double quotes and semicolons, camelCase identifiers, and kebab-case filenames. Import shared UI, routing, and networking helpers through `assets/js/shared/index.js`. Reuse `createEntry`, `styleButton`, and `openPopup`. Keep game rules out of the shared shell. Update [DOMAIN.md](DOMAIN.md) in the same change when player-visible behavior changes. Record implemented behavior there.

## UX/UI and Canvas

Read and apply the existing [UX/UI Common Standard](.codex/rules/ux-ui-common.md) before changing or reviewing UI. Compare the [web table](.codex/wordspace/reference/bai-cao-table.html), [mobile table](.codex/wordspace/reference/bai-cao-table-mobile.html), and [private-hand reference](.codex/wordspace/reference/bai-cao-unified-minimal-v2.html). Use [review-uxui](.codex/skill/review-uxui/SKILL.md) for review-only requests.

- Measure the board and controls at narrow, landscape, and desktop sizes. Keep the board width stable from lobby to play. On short mobile screens, reduce board height to make room for the private-hand tray.
- Keep controls and status in semantic HTML. Use `assets/js/card-canvas.js` for deal and private-card effects, with card colors from the `--card-*` tokens in `assets/css/shell.css`. The card back uses teal `#21695E` with an ivory edge.
- Drag the card body to slide and a corner to fold. Keep **Lật lá** available, respect reduced motion, and leave short drags face down. Preview only the current player's cards. **Khui bài** publishes them.
- Keep keyboard focus visible, return it after dialogs close, and show actionable input errors and accurate feedback.

## Testing

Verify manually with a host and guest in two browser tabs. Check ready, deal, private peek, public reveal, scoring, history, and the next round. Open a room link directly after routing changes. For UI changes, include 320 × 568, 844 × 390, and 1440 × 900. Check touch or pointer input, keyboard, and reduced motion as relevant. Keep automated test files and frameworks out of the repository.

## Commits and Pull Requests

Use short, change-focused commit subjects, typically in Vietnamese, such as `Tinh chỉnh UI`. The repository owner stages, commits, and pushes changes. In a pull request, summarize the behavior change and manual checks, link a related issue when available, and include screenshots for visible UI changes.
