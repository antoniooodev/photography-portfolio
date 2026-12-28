/*
 * Site content: edit this file to change names, texts, categories,
 * projects and images.
 *
 * Photos live in images/<project-slug>/. For each image `w` and `h` are its size in pixels (only
 * the proportions matter): they keep the layout from jumping while photos
 * load and decide how an image is laid out on a project page.
 *
 * Optional per image:
 *   focus: "35% 50%"  point kept in view when the photo is cropped to fill
 *                     the screen (project opening, info portrait)
 *   solo: true        on a project page, show a portrait alone and centred
 *                     instead of pairing it with the next one
 *
 * Texts are in two languages, { en: "...", it: "..." }; a plain string is the
 * same in both (see js/lang.js).
 *
 * The order of the images is intentional: see "Sequencing" in README.md.
 */
window.SITE = {
  name: "Alessandro Silletta",
  role: "Director & Photographer",
  // Where the photographer is based: shown in the top bar with today's
  // date, and on the info page with the local time. Place names stay in
  // their original form.
  base: { city: "Napoli", country: "Italia", timeZone: "Europe/Rome" },
  email: "alessandro.sillettawork@gmail.com",
  phone: "+39 320 1128 303",
  instagram: {
    handle: "@alessandro.silletta",
    url: "https://www.instagram.com/alessandro.silletta/",
  },

  // Small line at the bottom of every page.
  credit: {
    label: "Designed by Antonio Tangaro",
    url: "https://www.instagram.com/_akatoni/",
  },

  // In the order of the printed portfolio.
  categories: [
    { slug: "nature", title: { en: "Nature", it: "Natura" } },
    { slug: "sport", title: "Sport" },
    { slug: "street", title: "Street" },
    { slug: "people", title: { en: "People", it: "Persone" } },
  ],

  // The home page: the opening, who the photographer is (from `info`,
  // below), the projects and the contacts.
  home: {
    // Under the signature while it writes itself.
    credit: {
      label: "Designed by Antonio Tangaro",
      url: "https://antoniotangaro.dev",
    },
    // The projects, in order. `effect` is what the photos do with the
    // scroll:
    //   open     the cover starts from a detail, `from` (left, top, width
    //            and height, in hundredths of the photo)
    //   burst    `shots` go by before the photo, in the same proportions; on
    //            upright screens, or everywhere with `whole`, every one is
    //            seen whole
    //   light    it is in the dark, and a light goes over it
    //   travel   the camera goes along the photos up to the cover (on
    //            upright screens, across the cover)
    // `wide` and `upright` say what is shown on screens of that shape: the
    // main photo (`cover`), the point of it to look at while it fills the
    // screen (`focus`), and all the `photos`: from left to right on wide
    // screens; on upright ones the first, which is the cover, stays above
    // the others.
    projects: [
      {
        project: "vesuvio",
        effect: "open",
        wide: {
          cover: "02.jpg",
          focus: "50% 42%",
          from: "36 32 30 20",
          photos: ["01.jpg", "02.jpg", "03.jpg"],
        },
        upright: {
          cover: "02.jpg",
          focus: "50% 45%",
          from: "30 34 40 22",
          photos: ["02.jpg", "01.jpg", "03.jpg"],
        },
      },
      {
        project: "bellezza-dannata",
        effect: "light",
        wide: {
          cover: "01.jpg",
          focus: "50% 58%",
          photos: ["05.jpg", "01.jpg", "08.jpg"],
        },
        upright: {
          cover: "10.jpg",
          focus: "42% 50%",
          photos: ["10.jpg", "05.jpg", "01.jpg"],
        },
      },
      {
        project: "dc-skate",
        effect: "open",
        wide: {
          cover: "07.jpg",
          focus: "50% 33%",
          from: "33 20 38 42",
          photos: ["05.jpg", "07.jpg", "11.jpg"],
        },
        upright: {
          cover: "07.jpg",
          focus: "52% 40%",
          from: "31 15 44 46",
          photos: ["07.jpg", "05.jpg", "11.jpg"],
        },
      },
      {
        project: "dolomiti",
        effect: "travel",
        wide: {
          cover: "02.jpg",
          focus: "50% 62%",
          photos: ["03.jpg", "02.jpg"],
        },
        upright: {
          cover: "02.jpg",
          focus: "36% 50%",
          photos: ["02.jpg", "08.jpg", "06.jpg"],
        },
      },
      {
        project: "scambia-rue-diego",
        effect: "burst",
        whole: true,
        shots: {
          "19.jpg": ["11.jpg", "16.jpg", "17.jpg", "18.jpg", "14.jpg"],
        },
        wide: {
          cover: "19.jpg",
          photos: ["05.jpg", "19.jpg", "03.jpg"],
        },
        upright: {
          cover: "19.jpg",
          photos: ["19.jpg", "05.jpg", "03.jpg"],
        },
      },
      {
        project: "pollino",
        effect: "open",
        wide: {
          cover: "09.jpg",
          focus: "40% 50%",
          from: "21 40 20 42",
          photos: ["09.jpg", "08.jpg"],
        },
        upright: {
          cover: "08.jpg",
          focus: "58% 50%",
          from: "36 38 42 30",
          photos: ["08.jpg", "09.jpg"],
        },
      },
      {
        project: "coppa-pizzeria-2026",
        effect: "burst",
        shots: {
          "01.jpg": ["05.jpg", "12.jpg", "08.jpg", "04.jpg"],
          "06.jpg": ["11.jpg", "07.jpg", "10.jpg"],
        },
        wide: {
          cover: "01.jpg",
          focus: "50% 50%",
          photos: ["06.jpg", "01.jpg"],
        },
        upright: {
          cover: "06.jpg",
          focus: "46% 50%",
          photos: ["06.jpg", "01.jpg"],
        },
      },
    ],
  },

  info: {
    // One item per paragraph; [word](category) links a word to a category.
    bio: [
      {
 en: "Since I was a child I’ve had a camera around my neck, and over time that passion became a precise choice. Today photography isn’t something I do: it’s who I am.",
 it: "Fin da bambino ho una macchina fotografica al collo, e col tempo quella passione è diventata una scelta precisa. Oggi la fotografia non è qualcosa che faccio: è quello che sono.",
 },
      {
 en: "My approach is mainly documentary. I move between fashion, [sport](sport), events, [street](street) and [landscape](nature), with a style that ranges from cinematic to raw. I look for authentic images, without filters and without compromise, and I’m willing to take risks to bring home a shot that really means something.",
 it: "Il mio approccio è soprattutto documentario. Mi muovo tra moda, [sport](sport), eventi, [street](street) e [paesaggio](nature), con uno stile che va dal cinematografico al crudo. Cerco immagini autentiche, senza filtri e senza compromessi, e accetto di rischiare pur di portare a casa uno scatto che significhi davvero qualcosa.",
 },
      {
 en: "With my photographs I want to reach those who look on without living fully, and show them what’s out there, from nature to the street.",
 it: "Con le mie fotografie voglio arrivare a chi guarda senza vivere fino in fondo, e mostrargli cosa c’è là fuori, dalla natura alla strada.",
 },
    ],
    availability: {
 en: "Available in Italy and abroad",
 it: "Disponibile in Italia e all’estero",
 },
    portrait: {
      src: "images/info/portrait.jpg",
      w: 1600,
      h: 2400,
      focus: "50% 35%",
    },
    // Rows below the contacts: a title, lines of text and an optional muted note.
    sections: [
      {
        title: {
 en: "Studies",
 it: "Studi",
 },
        lines: [
          "AOVA – Academy of Visual Arts",
          "Scuola Internazionale di Comics, Napoli",
        ],
        note: {
 en: "Photography and cinema, officially recognised by AIC – Imago",
 it: "Fotografia e cinema, con riconoscimento ufficiale AIC – Imago",
 },
      },
      {
        title: {
 en: "Based in",
 it: "Base",
 },
        lines: ["Napoli", "Italia"],
        note: {
 en: "Born and raised in San Giovanni in Fiore, Calabria",
 it: "Origini a San Giovanni in Fiore, in Calabria",
 },
      },
    ],
    // The contacts that close the page: a sentence on the work, set large,
    // and a short note next to the links.
    contact: {
      lead: {
 en: "Collaborations, commissions and projects in Italy and abroad.",
 it: "Collaborazioni, commissioni e progetti in Italia e all’estero.",
 },
      note: {
 en: "Open to brand partnerships",
 it: "Collaborazioni con brand",
 },
    },
  },

  // Newest first. `cover` is the photo shown in the projects index, and the
  // one the project page opens on (coming from another photo of the project,
  // on the home page for instance, it opens on that one). A project with `film` opens on a trailer.
  projects: [
    {
      slug: "vesuvio",
      title: "Vesuvio",
      category: "nature",
      year: 2026,
      location: "Vesuvio",
      cover: "03.jpg",
      description:
        {
 en: "On the slopes of the volcano on a grey day: black sand, wet leaves and those who go up there on foot or by bike.",
 it: "Sulle pendici del vulcano in un giorno grigio: sabbia nera, foglie bagnate e chi ci sale a piedi o in bici.",
 },
      credits: [],
      images: [
        { src: "02.jpg", w: 2400, h: 3200, focus: "50% 42%" },
        { src: "01.jpg", w: 1448, h: 1086 },
        { src: "03.jpg", w: 1086, h: 1448 },
        { src: "05.jpg", w: 1122, h: 1402 },
        { src: "04.jpg", w: 1122, h: 1402 },
      ],
    },
    {
      slug: "saudade",
      title: "Saudade",
      category: "people",
      year: 2026,
      cover: "02.jpg",
      // A film: the trailer is the centre of the page (images/saudade/, in two
      // sizes, with a still).
      film: {
        kind: {
 en: "Short film",
 it: "Cortometraggio",
 },
        trailer: "trailer-1920.mp4",
        small: "trailer-1280.mp4",
        still: "still.jpg",
        length: "0:37",
      },
      description:
        {
 en: "A young woman, a film camera, and the road between an old village and the towers of the city.",
 it: "Una ragazza, una macchina fotografica a pellicola e la strada tra un vecchio borgo e le torri della città.",
 },
      credits: [
        [{ en: "Director", it: "Regia" }, "Alessandro Silletta"],
        [{ en: "With", it: "Con" }, "Martina Di Marcoberardino, Rosa Cintore, Gioia Pirraglia"],
        [{ en: "Cinematography", it: "Fotografia" }, "Martin Amendola"],
        [{ en: "Camera", it: "Riprese" }, "Diana Del Piano"],
        [{ en: "Grip", it: "Macchinista" }, "Francesco Galluccio"],
        [{ en: "Award", it: "Premio" }, "AOVA Best Short Movie 2025–2026"],
      ],
      // The two covers of the film.
      images: [
        { src: "01.jpg", w: 1920, h: 1080 },
        { src: "02.jpg", w: 1080, h: 1350 },
      ],
    },
    {
      slug: "bellezza-dannata",
      title: "Bellezza dannata",
      category: "people",
      year: 2026,
      cover: "10.jpg",
      description:
        {
 en: "Black lace, a flight of stone steps and one hard light that comes and goes along the wall.",
 it: "Pizzo nero, una scala di pietra e una sola luce dura che va e viene lungo il muro.",
 },
      credits: [],
      images: [
        { src: "01.jpg", w: 2400, h: 1835, focus: "68% 58%" },
        { src: "02.jpg", w: 1920, h: 2400 },
        { src: "03.jpg", w: 1920, h: 2400 },
        { src: "04.jpg", w: 1920, h: 2400 },
        { src: "05.jpg", w: 1922, h: 2400 },
        { src: "07.jpg", w: 2400, h: 1922 },
        { src: "06.jpg", w: 1922, h: 2400 },
        { src: "08.jpg", w: 1922, h: 2400 },
        { src: "09.jpg", w: 1923, h: 2400 },
        { src: "10.jpg", w: 1922, h: 2400 },
      ],
    },
    {
      slug: "pollino",
      title: "Pollino",
      category: "nature",
      year: 2026,
      location: "Parco Nazionale del Pollino",
      cover: "09.jpg",
      description:
        {
 en: "Two days on foot across the Pollino massif: from the woods to the open pastures and up into the clouds.",
 it: "Due giorni a piedi sul massiccio del Pollino: dai boschi ai pascoli aperti, fin dentro le nuvole.",
 },
      credits: [],
      // Black and white, with a short passage in colour where the view opens up at the top.
      images: [
        { src: "14.jpg", w: 2400, h: 1802, focus: "64% 62%" },
        { src: "02.jpg", w: 1802, h: 2400 },
        { src: "03.jpg", w: 1802, h: 2400 },
        { src: "04.jpg", w: 2400, h: 1802 },
        { src: "05.jpg", w: 1802, h: 2400 },
        { src: "06.jpg", w: 1802, h: 2400 },
        { src: "07.jpg", w: 2400, h: 1351 },
        { src: "08.jpg", w: 1802, h: 2400 },
        { src: "09.jpg", w: 2400, h: 1600 },
        { src: "10.jpg", w: 2400, h: 1600 },
        { src: "11.jpg", w: 1802, h: 2400 },
        { src: "12.jpg", w: 1802, h: 2400 },
        { src: "13.jpg", w: 2400, h: 1802 },
      ],
    },
    {
      slug: "dc-skate",
      title: "DC Skate",
      category: "sport",
      year: 2026,
      location: "Centro Direzionale, Napoli",
      cover: "07.jpg",
      description:
        {
 en: "A skate session between the towers of the Centro Direzionale, from the hard afternoon backlight to the last colour of the evening.",
 it: "Una sessione di skate tra le torri del Centro Direzionale, dal controluce duro del pomeriggio all’ultimo colore della sera.",
 },
      credits: [],
      images: [
        { src: "05.jpg", w: 1920, h: 2400 },
        { src: "06.jpg", w: 1600, h: 2400 },
        { src: "07.jpg", w: 1920, h: 2400 },
        { src: "08.jpg", w: 1920, h: 2400 },
        { src: "11.jpg", w: 1920, h: 2400 },
        { src: "09.jpg", w: 1920, h: 2400 },
        { src: "10.jpg", w: 1920, h: 2400 },
      ],
    },
    {
      slug: "coppa-pizzeria-2026",
      title: "Coppa Pizzeria 2026",
      category: "people",
      year: 2026,
      cover: "01.jpg",
      description:
        {
 en: "A day among costumes, banners and shipping containers, from the first arrivals in the morning to the toasts of the afternoon.",
 it: "Una giornata tra costumi, striscioni e container, dai primi arrivi del mattino ai brindisi del pomeriggio.",
 },
      credits: [],
      // Chronological, alternating red and blue dominants.
      images: [
        { src: "01.jpg", w: 2400, h: 1351, focus: "35% 50%" },
        { src: "02.jpg", w: 1351, h: 2400 },
        { src: "03.jpg", w: 1655, h: 2400 },
        { src: "04.jpg", w: 2400, h: 1351 },
        { src: "05.jpg", w: 2400, h: 1351 },
        { src: "06.jpg", w: 1800, h: 2400 },
        { src: "07.jpg", w: 1800, h: 2400 },
        { src: "08.jpg", w: 2400, h: 1351 },
        { src: "09.jpg", w: 2400, h: 1351 },
        { src: "10.jpg", w: 1800, h: 2400 },
        { src: "11.jpg", w: 1800, h: 2400 },
        { src: "12.jpg", w: 2400, h: 1351 },
        { src: "13.jpg", w: 2400, h: 1351 },
      ],
    },
    {
      slug: "dolomiti",
      title: "Dolomiti",
      category: "nature",
      year: 2025,
      location: "Dolomiti",
      cover: "02.jpg",
      description:
        {
 en: "Autumn in the Dolomites: a lake between the walls of rock, the high meadows gone yellow, the clouds coming down.",
 it: "Autunno sulle Dolomiti: un lago tra le pareti di roccia, i prati alti ormai gialli, le nuvole che scendono.",
 },
      credits: [],
      images: [
        { src: "02.jpg", w: 2400, h: 1600, focus: "38% 62%" },
        { src: "03.jpg", w: 2400, h: 1600 },
        { src: "06.jpg", w: 1600, h: 2400 },
        { src: "08.jpg", w: 1600, h: 2400 },
        { src: "01.jpg", w: 2400, h: 1600 },
        { src: "11.jpg", w: 1024, h: 1536 },
        { src: "12.jpg", w: 1024, h: 1536 },
        { src: "04.jpg", w: 2400, h: 1600 },
        { src: "05.jpg", w: 2400, h: 1600 },
        { src: "07.jpg", w: 1600, h: 2400 },
        { src: "09.jpg", w: 1600, h: 2400 },
        { src: "10.jpg", w: 2400, h: 1600 },
      ],
    },
    {
      slug: "scambia-rue-diego",
      title: "Scambia rue Diego",
      category: "street",
      year: 2025,
      location: "Napoli",
      cover: "05.jpg",
      description:
        {
 en: "Courtyards, scooters and faces between the blocks: colour by day, flash and black and white by night.",
 it: "Cortili, motorini e facce tra i palazzi: a colori di giorno, flash e bianco e nero di notte.",
 },
      credits: [],
      // Colour first, then the night in black and white.
      images: [
        { src: "05.jpg", w: 2400, h: 3600, focus: "50% 47%" },
        { src: "03.jpg", w: 1600, h: 2400 },
        { src: "04.jpg", w: 1697, h: 2400 },
        { src: "06.jpg", w: 1600, h: 2400 },
        { src: "07.jpg", w: 1520, h: 2400 },
        { src: "08.jpg", w: 1440, h: 1800 },
        { src: "09.jpg", w: 1881, h: 2400 },
        { src: "10.jpg", w: 1706, h: 2400, solo: true },
        { src: "02.jpg", w: 1545, h: 1024 },
        { src: "11.jpg", w: 1024, h: 1545 },
        { src: "13.jpg", w: 890, h: 1366 },
        { src: "16.jpg", w: 1023, h: 1545 },
        { src: "17.jpg", w: 1023, h: 1545 },
        { src: "01.jpg", w: 1545, h: 1024 },
        { src: "14.jpg", w: 1023, h: 1545 },
        { src: "15.jpg", w: 982, h: 1296 },
        { src: "18.jpg", w: 1023, h: 1545 },
        { src: "19.jpg", w: 1023, h: 1545 },
        { src: "20.jpg", w: 1023, h: 1545 },
      ],
    },
  ],

  // Photos that belong to no project, in images/overview/: they are only on
  // the overview page, woven in with the others. Each has its own category.
  singles: [
    {
      title: "Camigliatello",
      images: [
        { src: "04.jpg", w: 2400, h: 1600, category: "nature" },
        { src: "01.jpg", w: 2400, h: 1600, category: "nature" },
        { src: "02.jpg", w: 2400, h: 1600, category: "people" },
        { src: "03.jpg", w: 2400, h: 1600, category: "nature" },
      ],
    },
    {
      title: "Camping",
      images: [
        { src: "09.jpg", w: 1023, h: 1545, category: "people" },
        { src: "06.jpg", w: 1545, h: 1024, category: "people" },
        { src: "08.jpg", w: 1517, h: 1006, category: "people" },
        { src: "05.jpg", w: 1023, h: 678, category: "people" },
        { src: "07.jpg", w: 1545, h: 1024, category: "people" },
      ],
    },
    {
      title: { en: "Climbing", it: "Arrampicata" },
      images: [
        { src: "15.jpg", w: 1801, h: 2400, category: "sport" },
        { src: "11.jpg", w: 1777, h: 2368, category: "sport" },
        { src: "14.jpg", w: 1801, h: 2400, category: "sport" },
        { src: "12.jpg", w: 1717, h: 2288, category: "sport" },
        { src: "10.jpg", w: 1801, h: 2400, category: "sport" },
        { src: "13.jpg", w: 1801, h: 2400, category: "sport" },
      ],
    },
    {
      title: { en: "Snow", it: "Neve" },
      images: [
        { src: "17.jpg", w: 1351, h: 2400, category: "sport" },
        { src: "16.jpg", w: 1024, h: 1536, category: "sport" },
      ],
    },
  ],

  // The page behind the scenes, in images/bts/: photos and clips (a clip is an
  // .mp4 with its first frame next to it, as a .jpg; `sound: true` if it has
  // one, which visitors can turn on).
  // `opening`: upright clips, side by side on wide screens, one after the
  // other on phones. `take` puts a clip of a shoot next to the photo that came
  // out of it. Each chapter is a title, a sentence and a wall of photos and
  // clips; its `notes` are set in the empty parts of the wall, in this order.
  bts: {
    title: { en: "Behind the scenes", it: "Dietro le quinte" },
    opening: [
      { src: "steadicam.mp4", w: 720, h: 1280, sound: true },
      { src: "path.mp4", w: 720, h: 1280, sound: true },
      { src: "shelf.mp4", w: 720, h: 1280, sound: true },
    ],
    lead: {
      en: "Before a picture there is all the rest: carrying, setting up, waiting for the light, starting over.",
      it: "Prima di un’immagine c’è tutto il resto: portare, montare, aspettare la luce, ricominciare.",
    },
    take: {
      clip: { src: "stairs.mp4", w: 1080, h: 1920, sound: true },
      project: "bellezza-dannata",
      photo: "08.jpg",
    },
    chapters: [
      {
        title: { en: "On set", it: "Sul set" },
        text: {
          en: "Rails, clapperboards, monitors: rooms where a scene is built piece by piece before anyone sees it.",
          it: "Binari, ciak, monitor: stanze dove una scena si costruisce pezzo per pezzo, prima che qualcuno la veda.",
        },
        notes: [
          { en: "The rails go down first. Then everyone learns to walk without a sound.", it: "Prima si posano i binari. Poi tutti imparano a camminare senza far rumore." },
          { en: "On the monitor it is already a film. Around it, cables and coffee.", it: "Nel monitor è già un film. Intorno, cavi e caffè." },
          { en: "A lamp moved by a hand’s breadth, and it is another room.", it: "Una luce spostata di un palmo, ed è un’altra stanza." },
          { en: "Silence has to be set up too.", it: "Anche il silenzio va preparato." },
          { en: "One clap, and nobody breathes.", it: "Un ciak, e nessuno respira." },
          { en: "Again. This time slower.", it: "Ancora una. Stavolta più lenta." },
        ],
        items: [
          { src: "01.jpg", w: 2400, h: 1600 },
          { src: "slate.mp4", w: 720, h: 1280, sound: true },
          { src: "monitor.mp4", w: 1280, h: 720, sound: true },
          { src: "03.jpg", w: 1600, h: 2400 },
          { src: "02.jpg", w: 2400, h: 1600 },
          { src: "hut.mp4", w: 720, h: 1280, sound: true },
          { src: "house.mp4", w: 1280, h: 720, sound: true },
          { src: "04.jpg", w: 1600, h: 2400 },
          { src: "06.jpg", w: 2400, h: 1800 },
          { src: "blast.mp4", w: 720, h: 1280, sound: true },
        ],
      },
      {
        title: { en: "In the open", it: "All’aperto" },
        text: {
          en: "A backpack, a camera and whatever weather the day brings.",
          it: "Uno zaino, una macchina fotografica e il tempo che fa.",
        },
        notes: [
          { en: "Half of the work is walking.", it: "Metà del lavoro è camminare." },
          { en: "The fog decides the frame. You wait for it to change its mind.", it: "L’inquadratura la decide la nebbia. Si aspetta che cambi idea." },
          { en: "The light lasts a minute. The way there, a morning.", it: "La luce dura un minuto. La strada per arrivarci, una mattina." },
        ],
        items: [
          { src: "yellow.mp4", w: 720, h: 1280, sound: true },
          { src: "08.jpg", w: 1616, h: 1080 },
          { src: "grass.mp4", w: 720, h: 1280, sound: true },
          { src: "ridge.mp4", w: 1280, h: 720, sound: true },
          { src: "07.jpg", w: 2400, h: 1800 },
        ],
      },
      {
        title: { en: "Among people", it: "Tra la gente" },
        text: {
          en: "Garages, streets, crowds: staying in the middle of things until the picture comes.",
          it: "Garage, strade, folla: restare in mezzo alle cose finché l’immagine arriva.",
        },
        notes: [
          { en: "You stay until nobody looks at the camera any more.", it: "Si resta finché nessuno guarda più in macchina." },
          { en: "It happens once. Better to be close.", it: "Succede una volta sola. Meglio essere vicini." },
        ],
        items: [
          { src: "crowd.mp4", w: 720, h: 1280, sound: true },
          { src: "garage.mp4", w: 1280, h: 720, sound: true },
          { src: "festival.mp4", w: 720, h: 1280, sound: true },
        ],
      },
    ],
  },
};
