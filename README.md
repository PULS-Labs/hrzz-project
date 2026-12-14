# Phi-MemRecon project website

Website for the Croatian Science Foundation (HRZZ) project *Fizika strukturiranja aktivnih složenih membrana: Rekonstitucijski pristup* (Physics of Patterning Complex Active Membranes: A Reconstitution Approach), led by Ana-Sunčana Smith at the Ruđer Bošković Institute, 15 Dec 2025 – 14 Dec 2028.

It is a **static site**: plain HTML, CSS and JavaScript files that a web server sends to the browser as they are. There is no build step, no framework and nothing to install.

## What is in the folder

| Path | What it is |
| --- | --- |
| `index.html` | Croatian page (the main page) |
| `en/index.html` | English page, same content |
| `css/style.css` | All styling, shared by both pages |
| `js/vesicle.js` | The animated vesicle at the top of the page |
| `fonts/` | The Source Sans 3 typeface, stored here so visitors' browsers don't contact Google Fonts. `OFL.txt` is its licence. |
| `favicon.svg` | The small icon shown in the browser tab |

Each page is one long page with sections (About, Approach, Team, News, Publications, Funding, Contact). The menu at the top jumps to them.

## Looking at it on your computer

Double-clicking `index.html` works for a quick look. For a result closer to the real site, run a small local web server from this folder:

```sh
cd ~/dev/webdev/hrzz-project
python3 -m http.server 8000
```

Then open <http://localhost:8000> in a browser. Stop the server with Ctrl+C.

## Editing content

All text is in the two HTML files. **Whenever you change one language, make the same change in the other.**

Each section starts with a comment block like `<!-- ===== TIM ===== -->`, so you can search for it. The Team, News and Publications sections each contain a commented-out example (between `<!--` and `-->`) that you copy, fill in and uncomment:

- **New team member:** copy the example `<li class="person">` block in the Team section.
- **News item:** copy a `<li class="news__item">` block and put it at the top of the list (newest first). Set both the visible date and the `datetime="YYYY-MM-DD"` attribute.
- **First publication:** delete the `<p class="empty">` line, uncomment the `<ol class="pubs">` list and add one `<li>` per paper, newest first.

Colours and fonts are set once at the top of `css/style.css` (the `:root` block).

## Putting it online with Vercel

Vercel is a hosting service that takes the files from a GitHub repository and serves them as a website. Every time you push to GitHub, it publishes the new version by itself. This folder is already a git repository with the remote `PULS-Labs/hrzz-project`.

1. Commit and push the files:
   ```sh
   git add -A
   git commit -m "First version of the project website"
   git push
   ```
2. In the Vercel dashboard, choose **Add New → Project** and import `PULS-Labs/hrzz-project`.
3. Set **Framework Preset** to **Other**. Leave the build command and output directory empty: there is nothing to build, and the site is served from the top of the repository. Click **Deploy**.
4. The site gets an address ending in `.vercel.app`. From then on, every push to `main` updates the live site, and every push to another branch gets its own preview address, which is handy for showing changes to Ana-Sunčana before they go live.

**Two things to know about the free (Hobby) plan.** The repository belongs to a GitHub organisation (`PULS-Labs`), and Vercel's Hobby plan cannot deploy from a *private* organisation repository: the repository has to be public, or the Vercel account has to be on the paid Pro plan. The Hobby plan is also meant for personal, non-commercial use.

**Own address (optional).** Earlier projects of the group used an address under the institute's domain (for example `mipomat.irb.hr`). To use something like `phi-memrecon.irb.hr`, add it in the Vercel project under **Settings → Domains**. Vercel then shows the DNS record that needs to exist, and IRB's IT service has to add it.

## Before publishing: checklist

These are things I could not find online or that need the PI's approval.

- [ ] **Project code.** Fill in the exact code (`IP-2025-02-xxxx`) from the HRZZ contract. It is commented out in the Funding section of both pages. The same code should go into the acknowledgement line of papers and posters.
- [ ] **HRZZ logo.** Get the official logo file from HRZZ, save it as `img/hrzz-logo.svg` (or `.png` and change the file name in the HTML), and uncomment the `<img>` line in the footer of both pages. Check HRZZ's rules on how the logo may be used.
- [ ] **Team.** Only the PI is listed publicly. Add the people working on the project (postdocs, PhD students, team members named in the proposal).
- [ ] **Collaborators.** Kheya Sengupta (CINaM, Marseille) and Igor Weber (IRB) are named in the project summary. Confirm they are happy to be listed, and with which titles and affiliations.
- [ ] **Text.** The project description is written from the public summary on the IRB website. Ask Ana-Sunčana to read both language versions.
- [ ] **Name spelling.** The pages use "Ana-Sunčana Smith" (with hyphen), as in the HRZZ funding decision. The IRB website writes it without the hyphen.

## Ideas for later

- Photos of the team and labs, or real microscopy images of vesicles, once there are some.
- A "Positions" section if the project advertises jobs.
- Events: workshops, talks, outreach (HRZZ asks for funding to be acknowledged on posters and talks).
- If the pages get long, splitting them into several pages (see below).

## One page or several?

The site is one long page per language, with a menu that jumps to each section. For a small site with little content that is the usual choice: visitors see everything by scrolling, and there is only one file per language to keep up to date.

Several pages (Home, Team, Publications, News, …) become the better choice once some sections grow, for example a long publication list or news posts with photos, or when you want to send someone a link to just one part. Without a build step, every page would need its own copy of the header and footer, so at that point it is worth switching to a static site generator such as Eleventy or Astro. These build the pages from shared templates, and Vercel runs the build for you on each push.
