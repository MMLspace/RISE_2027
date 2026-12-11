# RISE 2027 · Reinventing Product & Services

The interactive session for the Maskew Miller Learning Product & Services Annual Seminar, December 2026.
Presenter: Dr Benadette Aineamani.

46 click-through slides with a live dashboard, the team game, business cards (PDF), group activities, the presenter timer with bell, and the sealed **Dear future me** letters (opening 10 December 2027, 09:30).

## What's in this folder

| Path | What it is |
|---|---|
| `site/index.html` | The whole session (one page) |
| `site/backend.js` | Connects the page to the live database |
| `site/assets/`, `site/icons/` | Images, MML logo, app icons |
| `site/manifest.webmanifest`, `site/sw.js` | Makes it installable as an app on phones and computers |
| `site/reset.html` | Presenter page to clear test answers before the real session |
| `netlify/functions/api.mjs` | The live database (Netlify Blobs: nothing to set up) |
| `netlify.toml`, `package.json` | Netlify settings |

## Deploy (GitHub → Netlify)

1. **GitHub:** create a new repository (private is fine), for example `rise-2027`. Upload everything in this folder, keeping the folders as they are (drag the contents of the unzipped folder onto *Add file → Upload files*). Commit.
2. **Netlify:** *Add new site → Import an existing project → GitHub* and choose the repository.
   Netlify reads `netlify.toml`, so leave the build settings as they are (no build command; publish directory `site`).
3. **Set the presenter key** before the first deploy, or redeploy after setting it:
   *Site configuration → Environment variables → Add a variable*
   - Key: `PRESENTER_KEY`
   - Value: a private word only you know, e.g. `rise-bena-7319`
4. Click **Deploy**. Your link will look like `https://rise-2027.netlify.app`. You can rename it under *Site configuration → Change site name*.

## Using it

- **Participants:** share the plain link. They choose their name, are put in their group automatically, and can add it to their home screen with *Get the app*.
- **You (presenter):** open `https://YOUR-SITE.netlify.app/?presenter=YOUR-KEY` once on the device you present from. That device then gets the presenter bar (timer, follow-me, reveal the card wall). The key is removed from the address bar straight away, so it's safe to project the screen.
- **Before the session:** test as much as you like, then open `/reset.html` on your presenter device and click *Clear all session answers*. Every phone that tested starts fresh when it reopens. Sealed letters are never deleted.
- **Dashboard:** `https://YOUR-SITE.netlify.app/#dashboard`

## Dear future me letters

- Each letter is stored privately under a hidden key that belongs to that person's browser. Nobody else, including the presenter, can read it; the dashboard only counts sealed letters.
- To read it on 10 December 2027, people open the site on the **same phone and browser**, or use their **personal link** (*Get the app → Copy my personal link*). Ask everyone to email that link to themselves after sealing.
- Keep the Netlify site live until at least 10 December 2027.

## Notes

- Free Netlify plan is enough for a team of 21 (the page checks for updates every 3 seconds while it's open).
- If the internet drops, answers are kept on the device. Reopening the page once back online sends them.
