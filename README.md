# Photography Portfolio

A minimal, editorial portfolio for photographers. Plain HTML, CSS and JavaScript: nothing to install, no build step, no framework. Edit one file with your texts and drop your photos in a folder.

**[Live demo →](https://antoniooodev.github.io/photography-portfolio/)**

![The portfolio on desktop and phone](docs/screenshots/hero.jpg)

## Screenshots

### Home

Entering the site, a black screen on which the signature writes itself, stroke by stroke, as a pen would; then the role comes in under it, and the two dissolve together while the black closes into the frame of the portrait, where the light comes up. It lasts about eight seconds; a click, a tap, a key or a scroll hurries it. It doesn't play when coming back from another page of the site, nor for visitors who prefer reduced motion.

- **Info.** The name across the page, the portrait, and the bio lighting up word by word while scrolling, with links to the categories; then studies and base. The portrait stays while the text goes by.
- **Projects.** One scene each, with an effect of its own while scrolling: a photo that opens from a detail, one that a light uncovers from the dark, a camera that goes along two photos, a burst of shots one over the other. Then the camera draws back until the photo is whole, in line with others of the same project, and the title comes in under them. The photos and the title lead to the project page.
- **Contacts.** A sentence out of focus, and a glass lens that goes over it: under the lens the words are sharp, enlarged and bent as real glass does, and once it has passed they stay in focus. Then come the contacts: Instagram in large type, the address, and a black business card, signed, that turns over on the phone number, with a button that saves the contact; it can be turned by hand, with the mouse or a finger. The lens follows the mouse; on touch screens a finger drags it, or calls it with a tap. It is drawn with WebGL (`js/lens.js`); without it, the words come into focus by themselves.

![Home page](docs/screenshots/desktop-home.jpg)
![Home page, a project](docs/screenshots/desktop-home-project.jpg)
![Home page, contacts](docs/screenshots/desktop-home-contacts.jpg)

### Overview

It opens on a choice: a window for each category, that fill the page side by side or, on upright screens, one over the other. They widen under the pointer, or the finger, as if they were one soft thing, while the photos in them stay still and show more of themselves; left alone, they open in turn. A window that stays open goes on to its next photo. Choosing one, it opens to the whole screen, then its photo goes to its place on the page and its title becomes the heading. A line under them leads to every photo.

Then a large heading with the number of photos, and the photos, with a filter to change the choice: a frosted bar that floats at the bottom of the screen, with a soft pill that slides to the chosen category. Choosing a category, the photos that stay glide to their new places and the others fade; the address follows the filter, so Back returns to the previous one, and then to the choice. The photos sit in justified rows: photos of a row share one height and stay whole, and the row breaks are chosen so every row is close to the same height. A click opens the photo full screen, growing out of its place in the grid.

![The choice of a category](docs/screenshots/desktop-work.jpg)

### Projects

Covers in their own colours, which open from a narrower frame as they come in; under the mouse one comes a little closer and the others step back. On opening, the cover grows into the opening photo of the project, which is always the photo that was clicked.

![Projects index](docs/screenshots/desktop-projects.jpg)

### Project

It opens on the photo it was reached from: as large as the screen if that cuts little of it away, otherwise whole, with the title beside it or, on phones, under it. Then landscapes full width and portraits in pairs; any photo opens full screen. A clip without sound can stand next to a photo, and runs while it is in view. The page ends with the next project: a rule with its number, a strip of its photos and its title set large, with category, year and size and an arrow in a ring. It follows the scroll as it comes into view: the rule draws across, the strip glides in from the right while each frame opens out from a narrower one, and the letters of the title rise one by one. The title leans towards the pointer, or the finger on a phone.

![Project opening](docs/screenshots/desktop-project.jpg)
![Project gallery](docs/screenshots/desktop-project-gallery.jpg)
![Next project](docs/screenshots/desktop-project-next.jpg)

### Film

A project can be a film. Its page is dark, with the trailer in the middle: it runs without sound, and its light spreads on the black around it. A click starts it from the beginning with the sound, the screen grows to fill the window and the rest of the page goes dark; Escape, a scroll or the end of the trailer bring the page back. Under it, a few words, the credits and the covers.

![A film, its trailer](docs/screenshots/desktop-film.jpg)

### Behind the scenes

A page of its own for photos and clips of the work. It opens on upright clips, side by side on a wide screen and one after the other, cut like a film, on a phone. Then comes a wall for each chapter, which the camera goes along while the page scrolls, with short notes in its empty parts, as large as their place allows, that light up word by word. Clips are loaded ahead, run over and over while they are in view, and are started again if anything stops them; those that have a sound carry a button for it, one at a time. In the middle, the clip of a shoot makes room for the photo that came out of it.

![Behind the scenes](docs/screenshots/desktop-bts.jpg)

### Two languages

English and Italian. The first time the site follows the language of the browser; IT / EN in the top bar changes it, at the point of the page the visitor is reading, and the choice is remembered. `?lang=it` or `?lang=en` in an address opens the site in that language.

### Info

A sticky portrait with the name revealed line by line, the bio lighting up word by word while scrolling, numbered details (studies, base), and the contacts closing the page: a sentence on the work in italics on the left, signed underneath (the signature writes itself out from left to right as it comes into view), the address (with a copy button), phone and Instagram under small labels on the right, and the local time.

![Info page](docs/screenshots/desktop-info.jpg)
![Info page, contacts and signature](docs/screenshots/desktop-info-contact.jpg)

### Mobile

Phones get their own layouts, built so that nothing overlaps at any screen height, and every effect a mouse brings out on a computer has its counterpart there: on the home page the photos open and follow one another with the scroll; the words that change on hover change under the finger; titles lean towards the finger.

Phones and wide screens share one design; phones swap the links in the top bar for Menu and stack what sits side by side:

- **Home**: the name on one line, the role, the portrait, then the same scenes as on a computer, with photos chosen for an upright screen: each project fills the screen, plays its effect with the scroll and draws back until its photos are whole, one above the others. A burst of shots shows each one whole. At the end the lens moves under the finger; once read, the sentence leaves the screen to the card and the links.
- **Top bar**: the name and Menu on one line. Menu unrolls a full-screen index (Home, Overview, Projects, Behind the scenes) with the email address and Instagram at its foot.
- **Overview**: the windows of the choice one over the other, which follow the finger; then a large heading with the count, the same floating bar to filter by category, and one editorial column with numbered captions, where portraits drift a little as they pass, and photos give slightly under the finger.
- **Projects**: one under the other, each cover whole. Project pages keep portrait pairs side by side and end with a compact version of the next project.
- **Viewer**: swipe sideways to move between photos, pull a photo up or down to close it.

![The site on a phone: home, a project on the home page, overview, project, behind the scenes and contacts](docs/screenshots/mobile.jpg)

## Features

- **Four sections**: Home (who the photographer is, with the contacts), Overview (every photo, filtered by category), Projects (index and project pages) and Behind the scenes. An Info page with the full story is there too, not linked from the menu.
- **Everything in one file**: names, texts, categories, projects and contacts live in `js/data.js`. A text is either a plain string or, in two languages, `{ en: "...", it: "..." }`; the words of the interface are in `js/lang.js`.
- **Full-screen viewer** on grids and project pages: the photo grows out of its thumbnail and returns there on closing; keyboard (← → Esc) and swipe support.
- **Top bar on every page**: the name, the city and date, and the links (Menu on phones). It is see-through at the top of the page and white over an opening photo, turns into a solid bar once the page scrolls under it (so text never shows through), and hides while scrolling down, back as soon as the page scrolls up.
- **Three typefaces**: a serif for titles and reading text, in roman with italics for accents; a quiet sans; a mono for captions and numbers. A script face is kept for the signature on the info page.
- **Back to the top**: a thin arrow at the end of every page.
- **Icon**: the initials AS, signature style, ivory and ink, as the browser tab icon and the home screen icon on phones (`favicon.ico` and `icons/`). It doesn't appear on the pages themselves.
- **Photos kept on the page**: no browser menu over a photo (right click, or a long press on a phone), no dragging one out, no saving the page with them. This stops the usual ways of saving an image; screenshots and the browser's developer tools can't be blocked from a web page, and the photo files themselves are public.
- **Motion**: smooth scrolling with a mouse or trackpad (the page glides to where the wheel sends it; touch screens keep their own scrolling), slow page transitions (view transitions where supported, a fade elsewhere) that give way the moment the page is scrolled, content rising softly into view (a photo only once it has loaded, so no empty frame ever moves), letter-by-letter titles, a hairline showing how far through a project you are, photos drifting at their own pace in the phone column. Photos are never stretched: if a file's proportions differ from the `w` and `h` given in `data.js`, the file wins and the grid lays itself out again. Apart from the home page, where the projects show for a moment without their sky, and the info portrait, which settles from a slight zoom as the page scrolls, effects never zoom or crop them. Everything is switched off for visitors who prefer reduced motion.
- **Fast photos**: grids, covers and the home load lighter WebP copies sized for the screen (made by `scripts/resize.sh`), starting well before they scroll into view; the originals are kept for the full-screen viewer, which opens at once from the copy already on the page.
- **Responsive** from small phones to large screens, including phones held sideways; what a mouse shows on hover, touch screens show under the finger or as the page scrolls.
- **No dependencies**: Google Fonts and nothing else. Works on any static host. Making the lighter photo copies needs `cwebp` (see below).

## Getting started

### 1. Download

Clone the repository:

```bash
git clone https://github.com/antoniooodev/photography-portfolio.git
```

```bash
cd photography-portfolio
```

Or download it as a ZIP: on the repository page press **Code → Download ZIP** and unzip it.

### 2. Run it locally

The pages load their content with JavaScript, so open them through a small local server rather than by double-clicking the files:

```bash
python3 scripts/serve.py
```

Then open http://localhost:8000. It also prints this computer's address on the local network, to open the site from a phone on the same Wi-Fi. Unlike a plain `python3 -m http.server`, it tells the browser not to keep copies of the files, so a reload always shows the latest changes, and it streams video, which Safari needs. Any other static server works too (`npx serve .`, or the **Live Server** extension in VS Code), but a browser may then keep showing older CSS or JavaScript until a hard reload.

### 3. Make it yours

Open **`js/data.js`** and change:

| Field | What it is |
|---|---|
| `name` | Your name. The signature on the home page is drawn from `js/signature.js` (see below) |
| `role`, `email`, `phone`, `instagram` (`handle` and `url`) | Shown in the top bar, the menu and the info page |
| `base` | City, country and time zone: the top bar shows the city with today's date, the info page its local time. Place names stay in their original form |
| `credit` | The small line at the bottom of every page |
| `categories` | The categories of the overview filter (`slug` is used in the URL) |
| `home.projects` | The projects on the home page, in order: the `effect` (`open`, `light`, `travel` or `burst`) with the photos it needs, and what is shown on `wide` and on `upright` screens: the main photo (`cover`), the point of it to look at (`focus`) and all the `photos` |
| `home.credit` | The small line under the signature while it writes itself |
| `info.bio`, `info.availability` | Bio (one item per paragraph; on the home page `[word](category)` links a word to a category) and availability status |
| `info.portrait`, `info.sections`, `info.contact` | Portrait, rows of details (title, lines, optional note), and the sentence (`lead`) and short `note` of the contacts that close the info page |
| `overview` | The photos in the windows the overview opens on, for each category, with the point of each to keep in the middle (`focus`) |
| `projects` | Your projects (see below) |
| `singles` | Photos that belong to no project, in `images/overview/`: they are only in the overview, in series, each photo with its `category` |
| `bts` | The page behind the scenes: its texts, the opening clips, the clip next to its photo (`take`) and the photos, clips and notes of each chapter |

**Adding a project:**

1. Create a folder `images/<project-slug>/` and put your photos in it, named `01.jpg`, `02.jpg`, … in the order they should appear. sRGB JPGs around 2400px on the long side, at quality 80, without metadata, are a good balance of sharpness and speed.
2. Add an entry to `projects` in `js/data.js`:

```js
{
  slug: "my-project",              // folder name in images/ and part of the URL
  title: "My Project",
  category: "people",              // one of the category slugs
  client: "Client Name",
  year: 2026,
  location: "Napoli",              // optional, shown with the details
  cover: "02.jpg",                 // photo for the projects index
  description: ["A sentence, set large.", "A paragraph under it."], // or one text
  credits: [["Styling", "Name"], ["Model", "Name"]],
  images: [
    { src: "01.jpg", w: 2400, h: 1600, focus: "40% 50%" }, // w and h: size of the photo
    { src: "02.jpg", w: 1920, h: 2400 },
    { src: "03.jpg", w: 1600, h: 2400 },
    { src: "04.jpg", w: 1920, h: 2400, solo: true },
  ],
},
```

`cover` picks the photo shown in the projects index, on which the project page opens (the first one if left out); the others follow in their order. `w` and `h` describe the proportions (the pixel size, or simply `3, 2`, `4, 5`, …): landscape photos are shown full width, consecutive portraits side by side in pairs, scaled to the same height so neither is cropped. `clip: { src: "clip.mp4", w: 1080, h: 1920, beside: "08.jpg" }` puts an upright clip without sound next to a photo of the project; its first frame goes next to it, as `clip.jpg`. If the folder of a project changes name, `was: "old-name"` keeps its old address working. Two optional fields for a photo:

- `focus`: the point kept in view when a photo is cropped to fill the screen (the project opening, the info portrait), as a CSS `object-position` such as `"35% 50%"`.
- `solo: true`: shows a portrait alone and centred instead of pairing it with the next one.

**Adding a film:** a project with `film: { kind, trailer, small, still, length }` opens on its trailer: two sizes of it (H.264 `.mp4`, without black bands, made for streaming with ffmpeg's `-movflags +faststart`), a still and its length. `images` are its covers. It is in the projects index and not in the overview.

**Clips behind the scenes** go in `images/bts/`, about ten seconds each, 720 pixels wide, with their first frame next to them (`clip.mp4`, `clip.jpg`). `sound: true` on a clip that has one shows the button to hear it.

**After adding photos**, make their lighter copies: `./scripts/resize.sh` (macOS; needs `cwebp`: `brew install webp`). It writes a WebP 640 and one 1280 pixels wide for every photo into `640/` and `1280/` next to it, converting only new or changed photos. For this, give `w` and `h` as the photo's size in pixels; a photo without copies still shows, from the original.

**The signature** is in `js/signature.js`: the shape of each letter and the strokes of the pen that writes it, from the typeface [Mrs Saint Delafield](https://fonts.google.com/specimen/Mrs+Saint+Delafield) (SIL Open Font License). Another name needs its own letters there.

**Sequencing:** the order in `data.js` is the order on the site, so it is worth choosing rather than leaving alphabetical. The current content follows a few editorial rules:

- **Project pages** close on a quiet image. Full-width photos and pairs alternate to give the scroll a rhythm; pairs join photos of the same tone (black and white with black and white) and similar light.
- **Category grids** weave the projects together one photo at a time. A project contributes its photos at even positions first and then odd ones, so the two halves of a pair never sit next to each other in the grid.

**Changing the look:** colours, fonts and spacing are CSS custom properties at the top of `css/style.css` (`--ivory`, `--ink`, `--font-display`, `--font-sans`, `--font-mono`, `--edge`, `--bar`, …). The fonts are [Instrument Serif](https://fonts.google.com/specimen/Instrument+Serif), [Instrument Sans](https://fonts.google.com/specimen/Instrument+Sans) and [DM Mono](https://fonts.google.com/specimen/DM+Mono), loaded from Google Fonts in each HTML file; [Ms Madi](https://fonts.google.com/specimen/Ms+Madi), for the signature, only in `info.html`. The icon was drawn from the same typeface: to change it, replace `favicon.ico` and the files in `icons/`.

### 4. Publish

**GitHub Pages** (free), through the workflow in `.github/workflows/pages.yml`:

1. Push the project to a GitHub repository.
2. Go to **Settings → Pages** and set *Source* to **GitHub Actions**.
3. Every push to `main` publishes the site at `https://<username>.github.io/<repository>/`. The links to the CSS and JavaScript (`?v=` in the pages) are stamped with the commit, so returning visitors get the new files at once.

**Keeping the photos out of the repository.** `images/` is ignored by git, so the photos never enter the history of the code. The workflow fetches them from a second, private repository when it publishes:

1. Create a private repository and push to it the contents of `images/`: the project folders, `bts/` and `info/`, with their `640/` and `1280/` copies (not `drive/`).
2. Create a fine-grained personal access token with read-only access to that repository's *Contents*, and add it to this repository as the secret `PHOTOS_TOKEN` (**Settings → Secrets and variables → Actions**).
3. In the same place, add the variable `PHOTOS_REPOSITORY` with the private repository's name, as `owner/name`.
4. On your computer make `images/` a working copy of the same repository, so the site you see while working uses the same files as the published one: `git clone https://github.com/owner/name.git images`, then `git -C images pull` to update it. New photos and clips are committed and pushed from there (`git -C images add`, `commit`, `push`) before publishing the site.

The photos then show on the published site and nowhere in the public repository. To publish photos committed with the code instead, remove `/images/` from `.gitignore` and leave the variable out.

**Netlify or Vercel**, with the photos committed: import the repository, leave the build command and output directory empty, and deploy.

## Project structure

```
photography-portfolio/
├── index.html            Home
├── work.html             Overview: the choice, then the photos (work.html?c=<category>, ?c=all)
├── projects.html         Projects index
├── project.html          Single project (project.html?p=<project-slug>)
├── bts.html              Behind the scenes
├── info.html             Bio, contacts, studies and places (not in the menu)
├── favicon.ico           Tab icon (AS, signature style)
├── icons/                The same icon as PNG, and for the home screen of phones
├── css/
│   ├── style.css         Styles of every page; design tokens at the top
│   ├── home.css          Styles of the home page
│   └── bts.css           Styles of the page behind the scenes
├── js/
│   ├── data.js           All content: edit this file
│   ├── main.js           Renders the pages and handles the interactions
│   ├── home.js           The home page
│   ├── bts.js            The page behind the scenes
│   ├── lang.js           The two languages
│   ├── lens.js           The glass lens of the contacts
│   └── signature.js      The signature, as strokes of a pen
├── scripts/
│   ├── resize.sh         Makes the lighter WebP copies of the photos
│   └── serve.py          Local server for working on the site
├── images/               Not in the repository (see Publish)
│   ├── <project-slug>/   One folder per project: 01.jpg, 02.jpg, … (and 640/, 1280/ copies)
│   ├── bts/              Photos and clips from behind the scenes
│   └── info/
│       └── portrait.jpg  Portrait on the info page
├── .github/workflows/
│   └── pages.yml         Publishes the site on GitHub Pages, with the photos
├── docs/
│   └── screenshots/      Images used in this README
├── LICENSE
└── README.md
```

## Photos

The photos are the photographer's own work and are not covered by the MIT License below. They are not part of this repository: `images/` is ignored by git, and the published site gets them from a private repository (see Publish). The screenshots in `docs/` show them only to present the design.

## License

Released under the [MIT License](LICENSE). Copyright © 2026 Antonio Tangaro — [antoniotangaro.dev](https://www.antoniotangaro.dev/).

You are free to use, modify and publish this portfolio, including for commercial work, as long as the copyright notice in `LICENSE` is kept. Keeping the "Powered by" line at the bottom of the pages is appreciated but not required.

The license covers the code and documentation only. The photos belong to their author and may not be reused; the fonts are distributed by Google Fonts under the SIL Open Font License.
