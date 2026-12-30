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
 * `description` of a project: one text, or a list of paragraphs, the first of
 * which is set large.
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
        project: "scampia",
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
        en: "I am a photographer and filmmaker interested in [people](people), places, and the stories that connect them.",
        it: "Sono un fotografo e filmmaker interessato alle [persone](people), ai luoghi e alle storie che li attraversano.",
      },
      {
        en: "My work moves between documentary photography and filmmaking, exploring the relationship between individuals and their environments, movement and [landscape](nature), identity and belonging.",
        it: "Il mio lavoro si muove tra fotografia documentaria e cinema, esplorando il rapporto tra individuo e ambiente, movimento e [territorio](nature), identità e appartenenza.",
      },
      {
        en: "My visual approach is rooted in observation. I look for honest images, natural atmospheres, and spontaneous moments, paying attention to details and to what often remains outside the frame.",
        it: "Il mio linguaggio visivo nasce dall’osservazione della realtà. Cerco immagini autentiche, atmosfere naturali e momenti spontanei, prestando attenzione ai dettagli e a ciò che spesso rimane ai margini della scena.",
      },
      {
        en: "I work across personal projects and collaborations within [sport](sport), outdoor, culture, and lifestyle. Moving between photography and directing, each project becomes an opportunity to explore a context and develop a visual narrative.",
        it: "Lavoro attraverso progetti personali e collaborazioni nei mondi dello [sport](sport), dell’outdoor, della cultura e del lifestyle. Dalla fotografia alla regia, ogni progetto rappresenta un’occasione per esplorare un contesto e costruire un racconto visivo.",
      },
      {
        en: "I am drawn to stories connected to place, to the people who inhabit it, and to the experiences that shape our relationship with the world around us.",
        it: "Sono interessato alle storie che hanno un legame con il territorio, alle persone che lo abitano e alle esperienze che definiscono il nostro rapporto con ciò che ci circonda.",
      },
      {
        en: "My aim is to interpret reality through a personal perspective, creating images and stories that leave a lasting impression.",
        it: "Il mio obiettivo è raccontare la realtà attraverso uno sguardo personale, costruendo immagini e storie capaci di lasciare una traccia.",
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
      description: [
        {
          en: "A photographic story about the relationship between nature and movement on the slopes of Vesuvius.",
          it: "Un racconto fotografico sul rapporto tra natura e movimento alle pendici del Vesuvio.",
        },
        {
          en: "Through details of the vegetation and moments of mountain biking, the project explores the contrast between the delicacy of the natural landscape and the energy of sport.",
          it: "Attraverso dettagli della vegetazione e momenti di mountain biking, il progetto esplora il contrasto tra la delicatezza del paesaggio naturale e l’energia dell’attività sportiva.",
        },
      ],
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
      description: [
        {
          en: "A young woman prepares to leave her village and move to the city, looking for new opportunities and a different future.",
          it: "Una giovane ragazza si prepara a lasciare il proprio paese per trasferirsi in città, alla ricerca di nuove opportunità e di un futuro diverso.",
        },
        {
          en: "Before she leaves, her bond with her grandmother and the places of her childhood become a chance to face her own origins, her memories and what she is about to leave behind.",
          it: "Prima della partenza, il rapporto con la nonna e i luoghi della sua infanzia diventano occasione per confrontarsi con le proprie origini, i ricordi e ciò che sta per lasciarsi alle spalle.",
        },
        {
          en: "Through small everyday gestures, silences and fragments of memory, the film tells of the delicate moment when growing up means moving away. But leaving does not necessarily mean forgetting: sometimes it is distance itself that makes us understand the value of what we call home.",
          it: "Attraverso piccoli gesti quotidiani, silenzi e frammenti di memoria, il film racconta il delicato momento in cui crescere significa allontanarsi. Ma partire non vuol dire necessariamente dimenticare: a volte è proprio la distanza a farci comprendere il valore di ciò che chiamiamo casa.",
        },
        {
          en: "SAUDADE is an intimate story about nostalgia, parting and the bond with one’s roots. A reflection on that feeling, hard to define, that is born when we move away from a place, a person or a part of ourselves.",
          it: "SAUDADE è un racconto intimo sulla nostalgia, sul distacco e sul legame con le proprie radici. Una riflessione su quella sensazione difficile da definire che nasce quando ci allontaniamo da un luogo, da una persona o da una parte di noi stessi.",
        },
      ],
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
      location: "Napoli",
      cover: "10.jpg",
      description: [
        {
          en: "A fashion editorial born of an aesthetic research inspired by the identity of Naples.",
          it: "Un editoriale di moda nato da una ricerca estetica ispirata all’identità di Napoli.",
        },
        {
          en: "Through styling, portraits and photographic compositions, the project tells of an intense, irregular beauty, made of character, personality and attitude. The city’s historic palazzi become part of a visual narrative in which fashion and identity meet.",
          it: "Attraverso styling, ritratti e composizioni fotografiche, il progetto racconta una bellezza intensa e irregolare, fatta di carattere, personalità e attitudine. I palazzi storici della città diventano parte di una narrazione visiva in cui moda e identità si incontrano.",
        },
      ],
      credits: [
        [{ en: "Type", it: "Genere" }, { en: "Fashion editorial", it: "Editoriale di moda" }],
      ],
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
      // A clip without sound, in the gallery next to the photo `beside`.
      clip: { src: "clip.mp4", w: 1080, h: 1920, beside: "08.jpg" },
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
      slug: "climbing-2026",
      title: "Climbing 2026",
      category: "sport",
      year: 2026,
      location: "Blue Rock Climbing, Torre Annunziata",
      cover: "01.jpg",
      description: [
        {
          en: "A photographic story of the 2026 Regional Sport Climbing Championships, hosted by the Blue Rock Climbing gym in Torre Annunziata.",
          it: "Un racconto fotografico dei Campionati Regionali di Arrampicata Sportiva 2026, ospitati presso la palestra Blue Rock Climbing di Torre Annunziata.",
        },
        {
          en: "Through images of the competition, details and spontaneous moments, the project explores the physical and emotional dimension of climbing: the concentration before an ascent, the tension of the movement, the relationship with the wall and the energy of the contest.",
          it: "Attraverso immagini di gara, dettagli e momenti spontanei, il progetto esplora la dimensione fisica ed emotiva dell’arrampicata: la concentrazione prima di una salita, la tensione del movimento, il rapporto con la parete e l’energia della competizione.",
        },
        {
          en: "A look at the world of climbing, between athletic gesture, determination and the search for the limit.",
          it: "Uno sguardo sul mondo del climbing, tra gesto atletico, determinazione e ricerca del limite.",
        },
      ],
      credits: [],
      images: [
        { src: "01.jpg", w: 1801, h: 2400 },
        { src: "02.jpg", w: 1801, h: 2400 },
        { src: "03.jpg", w: 1717, h: 2288 },
        { src: "04.jpg", w: 1777, h: 2368 },
        { src: "05.jpg", w: 1801, h: 2400 },
        { src: "06.jpg", w: 1801, h: 2400 },
      ],
    },
    {
      slug: "coppa-pizzeria-2026",
      title: "Coppa Pizzeria 2026",
      category: "people",
      year: 2026,
      location: { en: "Port of Naples", it: "Porto di Napoli" },
      cover: "01.jpg",
      description: [
        {
          en: "In the port of Naples, among thousands of square metres of containers, Coppa Pizzeria turns football into an experience between art, performance and spectacle.",
          it: "Nel porto di Napoli, tra migliaia di metri quadrati di container, la Coppa Pizzeria trasforma il calcio in un’esperienza tra arte, performance e spettacolo.",
        },
        {
          en: "Created by Daniele Sigalot, with the artistic direction of Antonello Colaps, the 2026 edition becomes a setting out of the ordinary.",
          it: "Ideata da Daniele Sigalot e diretta artisticamente da Antonello Colaps, l’edizione 2026 diventa uno scenario fuori dall’ordinario.",
        },
        {
          en: "My photographs tell of the energy of the event, its protagonists and its spontaneous moments, exploring the relationship between people and space.",
          it: "I miei scatti raccontano l’energia dell’evento, i suoi protagonisti e i momenti spontanei, esplorando il rapporto tra persone e spazio.",
        },
      ],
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
      description: [
        {
          en: "A photographic journey across the Dolomites, in search of the relationship between landscape, movement and outdoor culture.",
          it: "Un viaggio fotografico attraverso le Dolomiti, alla ricerca del rapporto tra paesaggio, movimento e cultura outdoor.",
        },
        {
          en: "Setting off in a van, I decided to document scenery in constant change: alpine lakes, mountain profiles and moments of sport and life in the open air.",
          it: "Partito a bordo di un van, ho deciso di documentare scenari in continua trasformazione: laghi alpini, profili montuosi e momenti di sport e vita all’aria aperta.",
        },
        {
          en: "An editorial collection that tells the journey through places, experiences and atmospheres, letting the landscape lead the story.",
          it: "Una raccolta editoriale che racconta il viaggio attraverso luoghi, esperienze e atmosfere, lasciando che sia il paesaggio a guidare il racconto.",
        },
      ],
      credits: [
        [{ en: "Journey", it: "Viaggio" }, { en: "Van trip, November 2025", it: "Van trip, novembre 2025" }],
      ],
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
      slug: "scampia",
      was: "scambia-rue-diego", // its old address still leads here
      title: "Scampia",
      category: "street",
      year: 2025,
      location: "Scampia, Napoli",
      cover: "05.jpg",
      description: [
        {
          en: "A photographic project dedicated to the art and music scene of Scampia.",
          it: "Un progetto fotografico dedicato alla scena artistica e musicale di Scampia.",
        },
        {
          en: "Through analogue and digital photography I documented the artists Ruediego, Envy and Nicola Siciliano, telling of moments of life, identity and creativity within their own context.",
          it: "Attraverso fotografia analogica e digitale, ho documentato gli artisti Ruediego, Envy e Nicola Siciliano, raccontando momenti di vita, identità e creatività all’interno del loro contesto.",
        },
        {
          en: "A documentary look at urban culture, between people, territory and musical languages.",
          it: "Uno sguardo documentaristico sulla cultura urbana, tra persone, territorio e linguaggi musicali.",
        },
      ],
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

  // The windows the overview opens on: for each category the photos they show,
  // one after the other, and the point of each to keep in the middle.
  overview: {
    nature: [
      { folder: "vesuvio", src: "03.jpg", focus: "52% 47%" },
      { folder: "dolomiti", src: "03.jpg", focus: "70% 46%" },
      { folder: "pollino", src: "09.jpg", focus: "31% 60%" },
    ],
    sport: [
      { folder: "dc-skate", src: "07.jpg", focus: "52% 33%" },
      { folder: "overview", src: "18.jpg", focus: "42% 40%" },
      { folder: "climbing-2026", src: "01.jpg", focus: "50% 45%" },
    ],
    street: [
      { folder: "scampia", src: "05.jpg", focus: "50% 48%" },
      { folder: "scampia", src: "10.jpg", focus: "50% 42%" },
      { folder: "scampia", src: "19.jpg", focus: "50% 34%" },
    ],
    people: [
      { folder: "bellezza-dannata", src: "10.jpg", focus: "46% 36%" },
      { folder: "coppa-pizzeria-2026", src: "01.jpg", focus: "46% 45%" },
      { folder: "overview", src: "09.jpg", focus: "50% 42%" },
    ],
  },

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
      title: "Skate",
      images: [
        { src: "18.jpg", w: 1600, h: 2400, category: "sport" },
        { src: "21.jpg", w: 2160, h: 1620, category: "sport" },
        { src: "19.jpg", w: 1600, h: 2400, category: "sport" },
        { src: "23.jpg", w: 2160, h: 1620, category: "sport" },
        { src: "20.jpg", w: 1600, h: 2400, category: "sport" },
        { src: "22.jpg", w: 2160, h: 1620, category: "sport" },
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
      { src: "steadicam.mp4", w: 720, h: 1280 },
      { src: "path.mp4", w: 720, h: 1280, sound: true },
      { src: "shelf.mp4", w: 720, h: 1280, sound: true },
    ],
    lead: {
      en: "My work is rooted in observation. Here is what usually remains outside the frame: the people, the places and the waiting behind every image.",
      it: "Il mio lavoro nasce dall’osservazione. Qui c’è quello che di solito resta ai margini della scena: le persone, i luoghi e l’attesa dietro ogni immagine.",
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
          en: "In filmmaking reality is built together: the light, the camera, the actors and a crew working on the same image.",
          it: "Nel cinema la realtà si costruisce insieme: la luce, la macchina da presa, gli attori e una troupe che lavora alla stessa immagine.",
        },
        notes: [
          { en: "From photography to directing: the medium changes, the eye stays the same.", it: "Dalla fotografia alla regia: cambia il mezzo, lo sguardo resta lo stesso." },
          { en: "On the monitor, the scene. Around it, all the people who make it possible.", it: "Nel monitor, la scena. Intorno, tutte le persone che la rendono possibile." },
          { en: "I look for a natural atmosphere, even when the light is built.", it: "Cerco un’atmosfera naturale, anche quando la luce è costruita." },
          { en: "A single detail can hold a whole scene.", it: "Un dettaglio può reggere un’intera scena." },
          { en: "Then the clapperboard, and everything goes quiet.", it: "Poi il ciak, e si fa silenzio." },
          { en: "The truest moments often come between two takes.", it: "I momenti più veri arrivano spesso tra una ripresa e l’altra." },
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
          en: "Walking, observing, waiting: outdoors it is the landscape that leads the story.",
          it: "Camminare, osservare, aspettare: all’aperto è il paesaggio a guidare il racconto.",
        },
        notes: [
          { en: "Before I photograph a place, I walk through it.", it: "Prima di fotografare un luogo, lo attraverso." },
          { en: "Fog, wind, light: they decide the frame.", it: "La nebbia, il vento, la luce: l’inquadratura la decidono loro." },
          { en: "Movement is part of the landscape.", it: "Il movimento fa parte del paesaggio." },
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
          en: "I stay close to people, in the places they inhabit, until the moments become spontaneous.",
          it: "Sto vicino alle persone, nei luoghi che abitano, finché i momenti diventano spontanei.",
        },
        notes: [
          { en: "Stories begin when nobody minds the lens any more.", it: "Le storie iniziano quando nessuno bada più all’obiettivo." },
          { en: "What I look for happens only once.", it: "Quello che cerco succede una volta sola." },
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
