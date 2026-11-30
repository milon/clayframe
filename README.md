# <img src="public/mark-light.svg" alt="" width="32" height="32" align="absmiddle"> Clayframe

Offline stop-motion studio in the browser. Shoot with a webcam and onion skinning, or turn a folder of images into an animation.

Live at <https://clayframe.milon.im>.

Films stay in the browser. Nothing is uploaded, and a finished film can be exported as a video, a zip of frames, or a folder.

## Features

- Live webcam with a device picker, and a lock for focus, exposure and white balance on cameras that support it
- Onion skin, a rule-of-thirds grid, and a mirrored preview
- Aspect presets named for platforms (YouTube, Facebook, Instagram, Reels, TikTok, Cinema, …) with a stage mask you can change anytime; stored frames stay full size, video export crops to the mask
- Capture from the shutter or the keyboard, or on a timer for timelapse
- Import a folder of images, in numeric order, or drop files on the window
- Timeline editing: delete, duplicate, hold a frame, drag to reorder, undo and redo
- Per-frame looks (Mono, Sepia, Warm, Cool, Contrast, Fade, Vivid) on the timeline; stored JPEGs stay untouched and looks apply in preview and video/GIF/WebP export
- Title and end cards: type text and/or upload a photo, pick colors and a length in frames, and insert the card at the start, end or after the selection (Film panel or the **T** button on the timeline)
- Chroma key in the View panel: pick a color and tolerance to make it transparent in the live view, stills, playback and MP4/WebM export (keyed areas export black); captured frames and zip/folder exports are never changed
- Playback at the film's frame rate, including the last few frames and looping
- One audio bed per film (Film panel: add or remove a file, scrub where the film starts in the track, optional loop when the clip is shorter than the film, volume slider) that plays in sync with playback and is muxed into MP4 where the browser can encode AAC; otherwise the MP4 is video-only and the export dialog says so. WebM does not carry audio yet. Zip and folder exports include the audio file and restore it on import
- A small Clayframe mark sits top-right of playback and MP4/WebM exports (Settings turns it off); zip and folder exports are never marked
- Export MP4, WebM, animated GIF or WebP (warns past 300 frames; GIF encoder loads on demand), a zip of JPEGs plus `project.json`, or (in Chromium) straight into a folder
- Import a Clayframe zip back as the same film, with its order, holds and frame rate
- Installable, and usable with no network connection

## Requirements

A current version of Chrome, Edge or Safari on desktop or phone. The camera only works on `http://localhost` or an `https://` URL — browsers block it on plain `http://` hosts. On phones, pick images or a zip to import (folder import is a desktop affordance).

MP4 export uses WebCodecs. WebM is the fallback, and it records in real time. Writing frames straight to a folder uses the File System Access API, which Chromium provides; the zip export works in every supported browser and imports back into Clayframe.

Developing it needs Node.js 22 or newer.

## Develop

```bash
npm install
npm run dev
```

The dev server is at <http://localhost:5193>. Port 5193 is fixed so it does not collide with other Vite apps on 5173. Localhost is enough for the camera; tip: lerd can proxy that server over HTTPS on a `.test` domain if you want a named local URL.

| Script | What it does |
| --- | --- |
| `npm run dev` | Dev server with hot reload |
| `npm test` | Unit tests (Vitest) |
| `npm run typecheck` | Typecheck, without emitting files |
| `npm run build` | Typecheck and production build into `dist/` |
| `npm run preview` | Serve `dist/` locally |

The dev server is not the offline app. The service worker and the installable manifest come from the production build, so test offline use with `npm run build && npm run preview`.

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

The sun and moon button in the top bar switches the theme. Light is Catppuccin Latte and dark is Catppuccin Frappé, and the gear opens Settings, which can follow the system instead. Settings also sets the frame rate and aspect ratio offered for new films (a preset, or any whole rate from 5 to 30), the JPEG quality used when a frame is saved, an optional shutter sound, and the Clayframe watermark toggle. It also shows how much storage the site is using. Captured and imported frames are JPEGs, letterboxed into the film's size, which is fixed by the first frame. The aspect preset draws a semi-transparent mask on the stage and can be changed later without rewriting frames; video export and playback crop to that mask, while zip/folder exports keep the full JPEGs.

**Interval** shoots every N seconds while the camera is on. A countdown sits on the stage. It pauses for playback and stops if the camera stops or a frame cannot be saved.

## Where films are stored

Each film is a list of frame references plus the JPEG blobs, in IndexedDB, in this browser on this machine. Closing the tab does not lose them. The browser may still evict the site when disk space runs low, until storage is marked persistent. Clayframe asks for that on the first capture, and Settings can ask again.

There is no account and no server copy. Export a zip to keep a backup. Importing that zip later rebuilds the film, including holds and repeated shots, and keeps the original JPEG bytes when the size still matches.

Deleting a film removes it and then drops image data that no film references.

## Project layout

`src/state` holds the app state and is the only place that writes to the open film. `src/capture` grabs and encodes frames, `src/import` reads folders and zips, `src/export` writes video, zip and folder output, and `src/ui` is the Preact interface. Timeline edits are plain functions in `src/model`, covered by unit tests.
