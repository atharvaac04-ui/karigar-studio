# Karigar Studio

Site photos and spoken Hindi in, before-and-after reel out. Independent concept, not made or approved by Tejas or Kamdhenu.

## Put it online
It is a plain folder: no build step, no server, no keys. Upload the whole folder to any static host with https (Netlify Drop, Cloudflare Pages, GitHub Pages). The mic and the share button need https.

## Links
- `/` is what the contractor opens.
- `/#field` turns on the field log on that phone. Open it once on yours. Contractors never see it.

## Files
- `parse.js` turns speech into job facts (rules, no AI). Add words, rooms, tiles and cities here.
- `music.js` makes the soundtrack in code, so there is nothing to license.
- `engine.js` plans the beats, draws the frames, exports the MP4.
- `app.js` runs the screens and the field log.
- `vendor/` is Mediabunny (MPL-2.0). `fonts/` are Khand and Mukta (OFL).
- `samples/` are computer-made pictures, not real sites.
