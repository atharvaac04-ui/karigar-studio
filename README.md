# Karigar Studio

Site photos and spoken Hindi in, before-and-after reel out. Independent concept, not made or approved by Tejas or Kamdhenu.

## Put it online
It is a plain folder: no build step, no server, no keys. Upload the whole folder to any static host with https (Netlify Drop, Cloudflare Pages, GitHub Pages). The mic and the share button need https.

## Links
- `/` is what the contractor opens.
- `/#field` turns on the field log on that phone. Open it once on yours. Contractors never see it.

## Files
- `app.js` runs the screens: name card once, old, new, speak, details, reel.
- `media.js` opens photos and clips and decides which to use, where to crop, what room it is and where faces are.
- `parse.js` turns speech into job facts (rules, no AI). Add words, rooms, tiles and cities here.
- `music.js` makes the soundtrack in code, so there is nothing to license.
- `engine.js` plans the beats, draws the frames, exports the MP4.
- `field.js` is the field log.
- `vendor/` holds Mediabunny (MPL-2.0), ONNX Runtime Web (MIT), YOLOX-Nano (Apache-2.0) and Ultra-Light Face Detector (MIT). The two models run on the phone; nothing is uploaded.
- `fonts/` are Khand and Mukta (OFL). `samples/` are computer-made pictures, not real sites.
