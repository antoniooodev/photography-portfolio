/*
 * Site content: edit this file to change names, texts, categories,
 * projects and images.
 *
 * Photos live in images/<project-slug>/ for projects and in images/archive/
 * for single images. For each image `w` and `h` are its size in pixels (only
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
  // How the name is broken on the home page (one item per line): the first
  // line in roman, the second in italics.
  nameLines: ["Alessandro", "Silletta"],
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

  home: {
    // The opening of the home page: the first slide alone in the dark, seen
    // from close and lit little by little, then drawn back to its place on
    // the page. `focus` is the point of the photo it starts from. It works
    // best with a first slide that is dark at the edges. Without `opening`
    // the home page starts directly from the slides.
    opening: { focus: "48% 57%" },
    slides: [
      {
        src: "archive/35.jpg",
        caption: "Centro Direzionale, Napoli",
        focus: "45% 50%",
      },
      { src: "archive/05.jpg", caption: "Passo di Giau, Dolomiti" },
      { src: "archive/65.jpg", caption: "Scampia, Napoli" },
      { src: "coppa-pizzeria-2026/06.jpg", caption: "Coppa Pizzeria 2026" },
      { src: "archive/08.jpg", caption: "Passo di Giau, Dolomiti" },
      { src: "archive/57.jpg", caption: "Napoli" },
      { src: "archive/46.jpg", caption: "Agnano, Napoli", focus: "62% 50%" },
      {
        src: "archive/24.jpg",
        caption: "Bouldering Championship, Torre Annunziata",
        focus: "60% 50%",
      },
      { src: "dc-skate/07.jpg", caption: "Centro Direzionale, Napoli" },
    ],
    // Below the opening, a few photos from the archive (paths inside
    // images/), set at different sizes and heights. Six read best.
    selection: [
      "archive/15.jpg",
      "archive/30.jpg",
      "archive/22.jpg",
      "archive/69.jpg",
      "archive/11.jpg",
      "archive/50.jpg",
    ],
    // The closing line of the home page, from the bio.
    statement:
      "I look for authentic images, without filters and without compromise.",
  },

  info: {
    // One item per paragraph; the words light up while scrolling.
    bio: [
      "Since I was a child I’ve had a camera around my neck, and over time that passion became a precise choice. Today photography isn’t something I do: it’s who I am.",
      "My approach is mainly documentary. I move between fashion, sport, events, street and landscape, with a style that ranges from cinematic to raw. I look for authentic images, without filters and without compromise, and I’m willing to take risks to bring home a shot that really means something.",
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
  // page; `cover` is the colour photo shown in the projects index.
  projects: [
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
        { src: "01.jpg", w: 2400, h: 1802, focus: "32% 50%" },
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
        { src: "14.jpg", w: 2400, h: 1802 },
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
  ],

  // Single images that are not part of a project, in images/archive/. They
  // appear in the category grids, woven between the project images: within
  // each category the order alternates colour and black and white, light and
  // dark, so that neighbouring photos set each other off.
  archive: [
    // Nature
    {
      src: "01.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "02.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Camigliatello Silano, Calabria",
    },
    {
      src: "03.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "04.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Sila, Calabria",
    },
    {
      src: "05.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "06.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Lago di Braies, Dolomiti",
    },
    { src: "07.jpg", w: 2400, h: 1600, category: "nature", place: "Dolomiti" },
    {
      src: "08.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "09.jpg",
      w: 1596,
      h: 2400,
      category: "nature",
      place: "Lorica, Calabria",
    },
    { src: "10.jpg", w: 1600, h: 2400, category: "nature" },
    { src: "11.jpg", w: 2160, h: 1440, category: "nature" },
    {
      src: "12.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "13.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    { src: "14.jpg", w: 1616, h: 1080, category: "nature" },
    {
      src: "15.jpg",
      w: 1023,
      h: 1545,
      category: "nature",
      place: "Sila, Calabria",
    },
    {
      src: "16.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Camigliatello Silano, Calabria",
    },
    {
      src: "17.jpg",
      w: 2400,
      h: 1592,
      category: "nature",
      place: "Sila, Calabria",
    },
    {
      src: "18.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Passo di Giau, Dolomiti",
    },
    {
      src: "19.jpg",
      w: 1517,
      h: 1006,
      category: "nature",
      place: "Sila, Calabria",
    },
    {
      src: "20.jpg",
      w: 2400,
      h: 1600,
      category: "nature",
      place: "Camigliatello Silano, Calabria",
    },
    { src: "21.jpg", w: 1616, h: 1080, category: "nature" },
    {
      src: "22.jpg",
      w: 1600,
      h: 2400,
      category: "nature",
      place: "Lago di Braies, Dolomiti",
    },
    {
      src: "23.jpg",
      w: 1545,
      h: 1024,
      category: "nature",
      place: "Sila, Calabria",
    },

    // Sport
    {
      src: "24.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "25.jpg",
      w: 2160,
      h: 1620,
      category: "sport",
      place: "Centro Direzionale, Napoli",
    },
    {
      src: "26.jpg",
      w: 1440,
      h: 963,
      category: "sport",
      place: "Laghi Nabi, Castel Volturno",
    },
    {
      src: "27.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "28.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "29.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "30.jpg",
      w: 2400,
      h: 1600,
      category: "sport",
      place: "Laghi Nabi, Castel Volturno",
    },
    {
      src: "31.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    { src: "32.jpg", w: 1600, h: 2400, category: "sport" },
    {
      src: "33.jpg",
      w: 2160,
      h: 1620,
      category: "sport",
      place: "Centro Direzionale, Napoli",
    },
    {
      src: "34.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "35.jpg",
      w: 1600,
      h: 2400,
      category: "sport",
      place: "Centro Direzionale, Napoli",
    },
    {
      src: "36.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "37.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "38.jpg",
      w: 1024,
      h: 1536,
      category: "sport",
      place: "Lorica, Calabria",
    },
    {
      src: "39.jpg",
      w: 1717,
      h: 2288,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "40.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "41.jpg",
      w: 1801,
      h: 2400,
      category: "sport",
      place: "Bouldering Championship, Torre Annunziata",
    },
    {
      src: "42.jpg",
      w: 1600,
      h: 2400,
      category: "sport",
      place: "Centro Direzionale, Napoli",
    },

    // Street
    {
      src: "43.jpg",
      w: 1023,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },
    { src: "44.jpg", w: 1600, h: 2400, category: "street" },
    {
      src: "45.jpg",
      w: 1024,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },
    {
      src: "46.jpg",
      w: 1600,
      h: 2400,
      category: "street",
      place: "Agnano, Napoli",
    },
    {
      src: "47.jpg",
      w: 1545,
      h: 1024,
      category: "street",
      place: "Scampia, Napoli",
    },
    { src: "48.jpg", w: 1520, h: 2400, category: "street" },
    {
      src: "49.jpg",
      w: 1023,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },
    { src: "50.jpg", w: 1600, h: 2400, category: "street", place: "Napoli" },
    {
      src: "51.jpg",
      w: 1600,
      h: 2400,
      category: "street",
      place: "Centro Direzionale, Napoli",
    },
    { src: "52.jpg", w: 1697, h: 2400, category: "street" },
    {
      src: "53.jpg",
      w: 1712,
      h: 2400,
      category: "street",
      place: "Centro Direzionale, Napoli",
    },
    {
      src: "54.jpg",
      w: 1023,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },
    {
      src: "55.jpg",
      w: 890,
      h: 1366,
      category: "street",
      place: "Scampia, Napoli",
    },
    {
      src: "56.jpg",
      w: 2400,
      h: 1600,
      category: "street",
      place: "Agnano, Napoli",
    },
    { src: "57.jpg", w: 1024, h: 1545, category: "street", place: "Napoli" },
    { src: "58.jpg", w: 1920, h: 2400, category: "street" },
    {
      src: "59.jpg",
      w: 1023,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },
    { src: "60.jpg", w: 1600, h: 2400, category: "street" },
    {
      src: "61.jpg",
      w: 769,
      h: 1062,
      category: "street",
      place: "Scampia, Napoli",
    },
    {
      src: "62.jpg",
      w: 1545,
      h: 1024,
      category: "street",
      place: "Scampia, Napoli",
    },
    { src: "63.jpg", w: 1713, h: 2400, category: "street", place: "Napoli" },
    {
      src: "64.jpg",
      w: 1023,
      h: 1545,
      category: "street",
      place: "Scampia, Napoli",
    },

    // People
    {
      src: "65.jpg",
      w: 1706,
      h: 2400,
      category: "people",
      place: "Scampia, Napoli",
    },
    { src: "66.jpg", w: 1811, h: 2400, category: "people", place: "Napoli" },
    { src: "67.jpg", w: 1080, h: 1616, category: "people", place: "Napoli" },
    {
      src: "68.jpg",
      w: 1881,
      h: 2400,
      category: "people",
      place: "Scampia, Napoli",
    },
    { src: "69.jpg", w: 1794, h: 2400, category: "people", place: "Napoli" },
  ],
};
