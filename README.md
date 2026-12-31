# Kiran Dahal, portfolio

One laptop that the whole site happens on and inside. React, Vite, React Three Fiber, Lenis. No 3D model files or video: everything is built in code.

## Run it

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # output in dist/
```

Needs Node 20.19 or newer. To put it online, push to GitHub and import it in Vercel.

## Change things

| What | Where |
|---|---|
| Text, projects, skills, links | `src/data.js` |
| Background colour of each scene | `sections` in `src/data.js` |
| Length of each scene | `section` heights in `src/styles.css` |
| How long film mode stays on a scene | `HOLD` in `src/scroll.js` |
| Certificates | list and links: `certs` in `src/data.js`; cards: `src/scene/Certs.jsx`. For a real picture, put it in `src/assets/certs` and add `image: 'file.jpg'` to that entry |
| Hills on the landing page | `src/scene/Hills.jsx` |
| Fans and logo rings | `src/scene/Fans.jsx`; which logo sits on which ring: `rings` in `src/data.js`; logo files: `src/assets/tech` |
| Four project scenes | `src/scene/Worlds.jsx` |
| Laptop position in each scene | `WIDE` and `TALL` in `src/scene/Stage.jsx` |
| Disaster workflow | blocks: `src/ui/Playground.jsx`, sample tweets and rules: `src/ui/tweets.js`, 3D scenes: `src/scene/Disaster.jsx`, alert rings and report: `src/scene/Effects.jsx` |
| Fruit game | `src/scene/Game.jsx`, camera and hand tracking in `src/ui/Arena.jsx` |

## Contact form

Without setup it opens the visitor's email app with the message filled in. To receive messages directly, make an n8n workflow that starts with a Webhook node (POST), allow your site's domain in its CORS setting, and add the URL as `VITE_CONTACT_WEBHOOK` (in `.env` locally, or in Vercel's environment variables). It receives `name`, `email`, `need`, `msg` and `score` as JSON.

## Good to know

- The camera game needs HTTPS (Vercel has it) or localhost. Hand tracking is Google's MediaPipe Hands (Apache 2.0). Its files are in `public/hands` (13 MB) and load only when someone presses Play with camera.
- On slow computers the site lowers its resolution. Add `?hq` to the address to keep full quality.
- Press `/` for the command line.
- Tool logos come from Devicon (MIT) and Simple Icons (CC0). They belong to their owners and only show what Kiran uses.
