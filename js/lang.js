/*
 * The two languages of the site, English and Italian. The first time the
 * site follows the language of the browser; the choice made in the top bar
 * is remembered. Loaded right after js/data.js, before the page is drawn.
 *
 * Contents: in js/data.js a text is either a string, the same in both
 * languages, or { en: "...", it: "..." }: here the right one takes its place.
 * Words of the interface: written in English in the code, inside say(), and
 * translated in WORDS. "{}" stands for a name or a number.
 */
(function () {
  "use strict";

  var WORDS = {
    // navigation
    Menu: "Menu",
    Close: "Chiudi",
    Overview: "Scatti",
    Projects: "Progetti",
    Contact: "Contatti",
    "Back to top": "Torna su",
    // photos
    All: "Tutti",
    "Filter by category": "Filtra per categoria",
    "{} photos": "{} foto",
    "{} photos, 1 video": "{} foto, 1 video",
    "Choose what to look at": "Scegli cosa guardare",
    "All {} photos": "Tutte le {} foto",
    "See the {} photos": "Guarda le {} foto",
    "Open {} full screen": "Apri {} a tutto schermo",
    "photo {}": "foto {}",
    "Previous image": "Foto precedente",
    "Next image": "Foto successiva",
    "Portrait of {}": "Ritratto di {}",
    // projects
    "View project": "Vedi il progetto",
    "Next project": "Prossimo progetto",
    "This project does not exist.": "Questo progetto non esiste.",
    "Not found": "Non trovato",
    "All projects": "Tutti i progetti",
    Category: "Categoria",
    Year: "Anno",
    Location: "Luogo",
    Client: "Cliente",
    // the film
    Trailer: "Trailer",
    "Play trailer": "Guarda il trailer",
    "Play the trailer of {} with sound": "Guarda il trailer di {} con l’audio",
    "Position in the trailer": "Punto del trailer",
    Play: "Riprendi",
    Pause: "Pausa",
    Mute: "Togli audio",
    Unmute: "Attiva audio",
    "Full screen": "Schermo intero",
    // behind the scenes
    Sound: "Audio",
    "Turn the sound on": "Attiva l’audio",
    "Turn the sound off": "Togli l’audio",
    "From the shoot to the photograph": "Dallo shooting alla fotografia",
    // contacts
    "Save contact": "Salva contatto",
    "Call {}": "Chiama {}",
    Phone: "Telefono",
    Copy: "Copia",
    Copied: "Copiata",
  };
  var root = document.documentElement;

  function stored(value) {
    try {
      if (!value) return window.localStorage.getItem("lang");
      window.localStorage.setItem("lang", value);
    } catch (e) {
      return null;
    }
  }

  // ?lang=it in an address opens the site in that language
  var address = new URL(window.location.href);
  var asked = address.searchParams.get("lang");
  if (asked !== "it" && asked !== "en") asked = null;
  if (asked) stored(asked);
  var code =
    asked ||
    stored() ||
    (/^it\b/i.test(navigator.language || "") ? "it" : "en");
  if (code !== "it") code = "en";
  root.lang = code;

  function pick(value) {
    if (!value || typeof value !== "object") return value;
    if (Array.isArray(value)) return value.map(pick);
    if (typeof value.en === "string" && typeof value.it === "string")
      return value[code];
    Object.keys(value).forEach(function (key) {
      value[key] = pick(value[key]);
    });
    return value;
  }
  pick(window.SITE);

  function say(text, name) {
    var words = code === "it" ? WORDS[text] || text : text;
    return name === undefined ? words : words.replace("{}", name);
  }

  // The pieces the page is made of, from top to bottom: the place where the
  // visitor is reading is kept across the change of language.
  function pieces() {
    return document.querySelectorAll(
      "#app > :not([hidden]), .works > *, .bts > *, .work__grid .tile, .projects > *, .p-gallery > *",
    );
  }
  function place() {
    var list = pieces();
    for (var i = list.length - 1; i >= 0; i--) {
      var r = list[i].getBoundingClientRect();
      if (r.height && r.top <= 1 && r.bottom > 1)
        return { piece: i, at: -r.top / r.height };
    }
    return { piece: -1, at: 0 };
  }

  // The page is drawn again in the other language, at the same point.
  function change(to) {
    if (to === code) return;
    stored(to);
    try {
      window.sessionStorage.setItem("stay", JSON.stringify(place()));
    } catch (e) {}
    if (asked) {
      address.searchParams.delete("lang");
      history.replaceState(history.state, "", address.href);
    }
    root.classList.add("is-translating");
    setTimeout(
      function () {
        window.location.reload();
      },
      matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 260,
    );
  }

  // Called once the page is drawn (js/main.js).
  function settle() {
    var to = null;
    try {
      to = JSON.parse(window.sessionStorage.getItem("stay"));
      window.sessionStorage.removeItem("stay");
    } catch (e) {}
    if (!to) return;
    var free = false;
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (name) {
      window.addEventListener(
        name,
        function () {
          free = true;
        },
        { once: true, passive: true },
      );
    });
    function go() {
      if (free) return;
      var node = pieces()[to.piece];
      var top = 0;
      if (node) {
        var r = node.getBoundingClientRect();
        top = r.top + window.scrollY + r.height * to.at;
      }
      window.scrollTo({ top: top, behavior: "instant" });
    }
    go();
    requestAnimationFrame(go);
    if (document.fonts) document.fonts.ready.then(go);
    setTimeout(go, 350);
  }

  window.LANG = {
    code: code,
    all: ["it", "en"],
    names: { it: "Italiano", en: "English" },
    say: say,
    change: change,
    settle: settle,
  };
})();
