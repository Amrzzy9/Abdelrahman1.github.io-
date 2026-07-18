# Portfolio site — setup guide

A static portfolio site for GitHub Pages: a large featured image up top, a
contact-sheet grid below, and an admin page you use to upload images with
captions.

## 1. Create the repo

1. On GitHub, create a new **public** repository (GitHub Pages for private
   repos needs a paid plan — a public repo is the free option).
   - Name it `your-username.github.io` if you want it at the root of your
     GitHub domain, or anything else if you're fine with a `/repo-name/` path.
2. Push everything in this folder to that repo.
3. In the repo's **Settings → Pages**, set the source to your default branch
   (e.g. `main`) and save. Your site will be live at the URL GitHub shows
   there within a minute or two.

## 2. Create a personal access token (for the admin page)

1. Go to **github.com → Settings → Developer settings → Personal access
   tokens → Fine-grained tokens → Generate new token**.
2. Restrict it to **only this repository**.
3. Under permissions, give it **Contents: Read and write** — nothing else.
4. Set an expiration (90 days is reasonable; you'll just generate a new one
   when it expires).
5. Copy the token — you'll paste it once into the admin page.

## 3. Use the admin page

1. Visit `your-site-url/admin.html`.
2. Enter your GitHub username, repo name, branch (`main`), and the token.
   Click **Save connection**.
3. Choose an image, write a caption, optionally check "set as featured,"
   and click **Upload**. This commits the image and updates
   `data/images.json` directly in your repo — no server involved.
4. GitHub Pages rebuilds automatically after each push; changes usually show
   up within a minute.
5. Use the delete buttons in the "Existing work" list to remove a piece —
   this removes both the image file and its entry.

## How "only I can upload" actually works here

There's no login system because GitHub Pages can't run one — it just serves
files. Instead, uploading *is* pushing to your repo, and only people with
write access to your repo (you) can do that. The admin page is really just
a convenient wrapper around GitHub's own API, authenticated by your token.

**Keep the token private.** Anyone who has it can edit your repo through
this page, the same as if they had your GitHub password to that repo. The
token lives only in that browser's local storage — never commit it to the
repo, never paste it into any other site.

## About "locking" images from being copied

The site disables right-click and image dragging as a light deterrent. Be
aware this is **not real protection** — since the repo (and therefore the
images) must be public for free GitHub Pages hosting, anyone can still find
an image via browser dev tools or a screenshot. If that matters to you,
consider:
- Uploading lower-resolution previews and keeping full-res files elsewhere.
- Adding a visible watermark to images before uploading (I can build this
  into the admin page if you'd like).

## File structure

```
index.html        the public site
admin.html         upload/delete interface
css/style.css      shared styling
js/app.js          renders the gallery from data/images.json
js/admin.js        talks to the GitHub API to upload/delete
data/images.json   the manifest of all images + captions (auto-updated)
images/            uploaded image files land here
```
