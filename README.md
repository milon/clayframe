# Clayframe

Offline stop-motion studio in the browser. Shoot with a webcam and onion skinning, or turn a folder of images into an animation.

Films stay in the browser. Nothing is uploaded, and a finished film can be exported as a video, a zip of frames, or a folder.

## Features

- Live webcam with a device picker, and a lock for focus, exposure and white balance on cameras that support it
- Onion skin, a rule-of-thirds grid, and a mirrored preview
- Capture from the shutter or the keyboard, or on a timer for timelapse
- Import a folder of images, in numeric order, or drop files on the window
- Timeline editing: delete, duplicate, hold a frame, drag to reorder, undo and redo
- Playback at the film's frame rate, including the last few frames and looping
- Export MP4, WebM, a zip of JPEGs plus `project.json`, or (in Chromium) straight into a folder
- Import a Clayframe zip back as the same film, with its order, holds and frame rate
- Installable, and usable with no network connection

## Requirements

A current version of Chrome, Edge or Safari. The camera needs a secure page (`https://`, or `http://localhost`).

MP4 export uses WebCodecs. WebM is the fallback, and it records in real time. Writing frames straight to a folder uses the File System Access API, which Chromium provides; the zip export works in every supported browser and imports back into Clayframe.

Developing it needs Node.js 22 or newer.

## Develop

```bash
npm install
npm run dev
```

The dev server is at <http://localhost:5193>. Port 5193 is fixed so it does not collide with other Vite apps on 5173.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | Typecheck, without emitting files |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run preview` | Serve `dist/` locally |

The dev server is not the offline app. The service worker and the installable manifest come from the production build, so test offline use with `npm run build && npm run preview`.

## Local development with lerd

Clayframe is a Vite app, not PHP, so lerd serves it as a host-proxy site: the dev server runs on the machine, and nginx proxies `clayframe.test` to it. That is declared in `.lerd.yaml`.

```bash
lerd link --yes
```

Then open <https://clayframe.test>. HTTPS is turned on in `.lerd.yaml` because the camera is refused on `http://clayframe.test`. lerd terminates TLS and proxies plain HTTP to Vite.

`lerd link` asks before it starts the dev command the repository declares. `--yes` approves that command. If the command in `.lerd.yaml` later changes, run `lerd link` again to review and approve the new one. `lerd restart` restarts the dev server; `lerd pause` stops it.

Hot reload works without extra Vite settings, because the dev server runs on the host. `server.allowedHosts` in `vite.config.ts` includes `.test`, which is what lets the proxied domain through, including a worktree's `branch.clayframe.test`.

Films saved on `localhost:5193` and films saved on `clayframe.test` are separate. The browser treats them as different sites, so each has its own library.

## Using it

Create a film from the start screen, or import images and let Clayframe name the film after the folder. **Start camera**, then capture with the round shutter or Space. The previous frames show through the live view as onion skin.

The timeline along the bottom is the film. Select a frame to insert the next shot after it, or choose **Start** to insert at the beginning. Drag a frame to reorder it. The buttons on the selected frame change its hold, duplicate it or delete it.

**Play** previews at the film's frame rate. **Last** plays only the most recent frames, which is the useful check while animating. **Export…** writes the whole film.

Press `?` in the studio for every shortcut. The ones used constantly:

| Key | Action |
| --- | --- |
| Space | Capture a frame (stops playback first) |
| P or Enter | Play or stop |
| L | Play the last frames |
| 0 | Toggle the live view and the selected frame |
| ← → | Select the previous or next frame |
| ⌥← ⌥→ | Move the selected frame |
| D | Duplicate |
| + − | Longer or shorter hold |
| ⌘Z | Undo (⌃Z off macOS) |
| I | Interval shooting on or off |
| O | Onion skin on or off |
| G | Grid on or off |
| ? | This list |

The sun and moon button in the top bar switches the theme. Light is Catppuccin Latte and dark is Catppuccin Frappé, and the gear opens Settings, which can follow the system instead. Settings also sets the frame rate offered for new films (a preset, or any whole rate from 5 to 30), the JPEG quality used when a frame is saved, and an optional shutter sound. It also shows how much storage the site is using. Captured and imported frames are JPEGs, letterboxed into the film's size, which is fixed by the first frame.

**Interval** shoots every N seconds while the camera is on. A countdown sits on the stage. It pauses for playback and stops if the camera stops or a frame cannot be saved.

## Where films are stored

Each film is a list of frame references plus the JPEG blobs, in IndexedDB, in this browser on this machine. Closing the tab does not lose them. The browser may still evict the site when disk space runs low, until storage is marked persistent. Clayframe asks for that on the first capture, and Settings can ask again.

There is no account and no server copy. Export a zip to keep a backup. Importing that zip later rebuilds the film, including holds and repeated shots, and keeps the original JPEG bytes when the size still matches.

Deleting a film removes it and then drops image data that no film references.

## Project layout

`src/state` holds the app state and is the only place that writes to the open film. `src/capture` grabs and encodes frames, `src/import` reads folders and zips, `src/export` writes video, zip and folder output, and `src/ui` is the Preact interface. Timeline edits are plain functions in `src/model`, covered by unit tests.
