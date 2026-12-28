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
 *   place: "Sila"     where the photo was taken, shown with the enlarged photo
 *
 * The order of the images is intentional: see "Sequencing" in README.md.
 */
window.SITE = {
  name: "Alessandro Silletta",
  role: "Photographer",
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
    { slug: "nature", title: "Nature" },
    { slug: "sport", title: "Sport" },
    { slug: "street", title: "Street" },
    { slug: "people", title: "People" },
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
    //   colour   `before` gives the black-and-white version of each photo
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
        effect: "colour",
        before: { "05.jpg": "04.jpg", "07.jpg": "02.jpg", "11.jpg": "12.jpg" },
        wide: {
          cover: "07.jpg",
          focus: "50% 38%",
          photos: ["05.jpg", "07.jpg", "11.jpg"],
        },
        upright: {
          cover: "07.jpg",
          focus: "52% 40%",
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
    // One item per paragraph.
    bio: [
      "Since I was a child I’ve had a camera around my neck, and over time that passion became a precise choice. Today photography isn’t something I do: it’s who I am.",
      "My approach is mainly documentary. I move between fashion, [sport](sport), events, [street](street) and [landscape](nature), with a style that ranges from cinematic to raw. I look for authentic images, without filters and without compromise, and I’m willing to take risks to bring home a shot that really means something.",
      "With my photographs I want to reach those who look on without living fully, and show them what’s out there, from nature to the street.",
    ],
    availability: "Available in Italy and abroad",
    portrait: {
      src: "images/info/portrait.jpg",
      w: 1600,
      h: 2400,
      focus: "50% 35%",
    },
    // Rows below the contacts: a title, lines of text and an optional muted note.
    sections: [
      {
        title: "Studies",
        lines: [
          "AOVA – Academy of Visual Arts",
          "Scuola Internazionale di Comics, Napoli",
        ],
        note: "Photography and cinema, officially recognised by AIC – Imago",
      },
      {
        title: "Based in",
        lines: ["Napoli", "Italia"],
        note: "Born and raised in San Giovanni in Fiore, Calabria",
      },
    ],
    // The contacts that close the page: a sentence on the work, set large,
    // and a short note next to the links.
    contact: {
      lead: "Collaborations, commissions and projects in Italy and abroad.",
      note: "Open to brand partnerships",
    },
  },

  // Newest first. The first image is the full-screen opening of the project
  // page; `cover` is the colour photo shown in the projects index (with
  // `mono`, a black-and-white one). A project with `film` opens on a trailer.
  projects: [
    {
      slug: "vesuvio",
      title: "Vesuvio",
      category: "nature",
      year: 2026,
      location: "Vesuvio",
      cover: "03.jpg",
      description:
        "On the slopes of the volcano on a grey day: black sand, wet leaves and those who go up there on foot or by bike.",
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
      // sizes, with a still), and the project is not in the overview.
      film: {
        kind: "Short film",
        trailer: "trailer-1920.mp4",
        small: "trailer-1280.mp4",
        still: "still.jpg",
        length: "0:37",
      },
      description:
        "A young woman, a film camera, and the road between an old village and the towers of the city.",
      credits: [
        ["Director", "Alessandro Silletta"],
        ["With", "Martina Di Marcoberardino, Rosa Cintore, Gioia Pirraglia"],
        ["Cinematography", "Martin Amendola"],
        ["Camera", "Diana Del Piano"],
        ["Grip", "Francesco Galluccio"],
        ["Award", "AOVA Best Short Movie 2025–2026"],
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
      mono: true,
      description:
        "Black lace, a flight of stone steps and one hard light that comes and goes along the wall.",
      credits: [],
      // All in black and white: in the projects index the cover lights up.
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
        "Two days on foot across the Pollino massif: from the woods to the open pastures and up into the clouds.",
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
        "A skate session between the towers of the Centro Direzionale, from the hard afternoon backlight to the last colour of the evening.",
      credits: [],
      // Black and white, a turn into colour (BW / colour diptych), colour, back to black and white.
      images: [
        { src: "01.jpg", w: 2400, h: 1600, focus: "64% 50%" },
        { src: "02.jpg", w: 1920, h: 2400 },
        { src: "03.jpg", w: 1600, h: 2400 },
        { src: "04.jpg", w: 1920, h: 2400 },
        { src: "05.jpg", w: 1920, h: 2400 },
        { src: "06.jpg", w: 1600, h: 2400 },
        { src: "07.jpg", w: 1920, h: 2400 },
        { src: "08.jpg", w: 1920, h: 2400, solo: true },
        { src: "09.jpg", w: 1920, h: 2400 },
        { src: "10.jpg", w: 1920, h: 2400 },
        { src: "11.jpg", w: 1920, h: 2400 },
        { src: "12.jpg", w: 1920, h: 2400 },
        { src: "13.jpg", w: 1920, h: 2400 },
        { src: "14.jpg", w: 1920, h: 2400 },
        { src: "15.jpg", w: 2400, h: 1600 },
      ],
    },
    {
      slug: "coppa-pizzeria-2026",
      title: "Coppa Pizzeria 2026",
      category: "people",
      year: 2026,
      cover: "01.jpg",
      description:
        "A day among costumes, banners and shipping containers, from the first arrivals in the morning to the toasts of the afternoon.",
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
        "Autumn in the Dolomites: a lake between the walls of rock, the high meadows gone yellow, the clouds coming down.",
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
        "Courtyards, scooters and faces between the blocks: colour by day, flash and black and white by night.",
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

  // The page behind the scenes, in images/bts/: photos, and clips without
  // sound (a clip is an .mp4 with its first frame next to it, as a .jpg).
  // `take` puts a clip of a shoot next to the photo that came out of it.
  // `upright` is the point kept in view on upright screens. Each chapter is a title, a sentence and a wall of photos and clips.
  bts: {
    title: "Behind the scenes",
    opening: { src: "beach.mp4", w: 1920, h: 1080, focus: "50% 60%", upright: "88% 50%" },
    lead: "Before a picture there is all the rest: carrying, setting up, waiting for the light, starting over.",
    note: "Photos and clips from sets, shoots and days outdoors.",
    take: {
      clip: { src: "stairs.mp4", w: 1080, h: 1920 },
      project: "bellezza-dannata",
      photo: "08.jpg",
    },
    chapters: [
      {
        title: "On set",
        text: "Rails, clapperboards, monitors: rooms where a scene is built piece by piece before anyone sees it.",
        items: [
          { src: "01.jpg", w: 2400, h: 1600 },
          { src: "steadicam.mp4", w: 720, h: 1280 },
          { src: "monitor.mp4", w: 1280, h: 720 },
          { src: "03.jpg", w: 1600, h: 2400 },
          { src: "shelf.mp4", w: 720, h: 1280 },
          { src: "02.jpg", w: 2400, h: 1600 },
          { src: "slate.mp4", w: 720, h: 1280 },
          { src: "04.jpg", w: 1600, h: 2400 },
          { src: "house.mp4", w: 1280, h: 720 },
          { src: "hut.mp4", w: 720, h: 1280 },
          { src: "06.jpg", w: 2400, h: 1800 },
          { src: "blast.mp4", w: 720, h: 1280 },
        ],
      },
      {
        title: "In the open",
        text: "A backpack, a camera and whatever weather the day brings.",
        items: [
          { src: "path.mp4", w: 720, h: 1280 },
          { src: "08.jpg", w: 1616, h: 1080 },
          { src: "grass.mp4", w: 720, h: 1280 },
          { src: "ridge.mp4", w: 1280, h: 720 },
          { src: "yellow.mp4", w: 720, h: 1280 },
          { src: "07.jpg", w: 2400, h: 1800 },
        ],
      },
      {
        title: "Among people",
        text: "Kitchens, garages, crowds: staying in the middle of things until the picture comes.",
        items: [
          { src: "crowd.mp4", w: 720, h: 1280 },
          { src: "05.jpg", w: 1800, h: 2400 },
          { src: "garage.mp4", w: 1280, h: 720 },
          { src: "festival.mp4", w: 720, h: 1280 },
          { src: "stage.mp4", w: 720, h: 1280 },
        ],
      },
    ],
  },
};
