/*
 * The page behind the scenes (bts.html): upright clips that fill the screen,
 * a clip of a shoot that gives way to the photo that came out of it, and a
 * wall of photos, clips and notes for each chapter, which the camera goes
 * along while the page scrolls. A clip with a sound has a button for it. Texts and files are in js/data.js, at `bts`; the
 * looks in css/bts.css. It is drawn by js/main.js, which gives it the
 * functions of the other pages (`kit`).
 */
window.renderBtsPage = function (kit) {
  "use strict";

  var site = window.SITE;
  var bts = site.bts;
  var app = document.getElementById("app");
  var el = kit.el;
  var say = kit.say;
  var still = !kit.motion;
  var folder = "images/bts/";

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }
  function soft(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }

  // Calls frame(seconds since the last one) on every animation frame while
  // `node` is on the screen or about to be.
  function whileVisible(node, frame) {
    var id = 0;
    var last = 0;
    function tick(now) {
      id = requestAnimationFrame(tick);
      var dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      frame(dt);
    }
    new IntersectionObserver(
      function (entries) {
        cancelAnimationFrame(id);
        if (!entries[entries.length - 1].isIntersecting) return;
        last = performance.now();
        id = requestAnimationFrame(tick);
      },
      { rootMargin: "60% 0px 60% 0px" },
    ).observe(node);
  }

  /* ---------- photos and clips ---------- */

  // A clip is loaded well before it comes into view, runs while it is seen,
  // over and over, and is let go once it is far: a phone has room for a few
  // at a time. Whatever stops one that should run (the tab was left, the
  // phone was saving power, the connection was slow), it is started again.
  var clips = [];
  var heard = null; // the one with the sound on

  var seen = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        var video = e.target;
        video.seen = e.isIntersecting;
        if (!video.seen && video === heard) hear(null);
        if (video.seen) load(video);
        keep(video);
      });
    },
    { threshold: 0.12 },
  );

  function load(video) {
    if (video.loaded || (still && video !== heard)) return;
    video.loaded = true;
    video.src = video.dataset.src;
  }
  function release(video) {
    if (!video.loaded || video.seen) return;
    video.loaded = false;
    video.removeAttribute("src");
    video.load(); // its first frame is back
  }
  function run(video) {
    var promise = video.play();
    // refused with its sound, it goes on without; refused altogether (a phone
    // saving power, for instance), its first frame stays until the next touch
    if (promise)
      promise.catch(function (error) {
        if (error.name === "NotAllowedError" && video === heard) hear(null);
      });
  }
  function keep(video) {
    if (!video.loaded) return;
    var on =
      video.seen && !video.waiting && !document.hidden && (!still || video === heard);
    if (!on) {
      if (!video.paused) video.pause();
      return;
    }
    if (video.paused || video.ended) return run(video);
    // it says it runs: is it moving?
    if (video.currentTime !== video.last) {
      video.last = video.currentTime;
      video.stuck = 0;
      return;
    }
    video.stuck = (video.stuck || 0) + 1;
    if (video.stuck === 4 && video.readyState > 2) {
      video.currentTime = (video.currentTime + 0.1) % (video.duration || 1);
      run(video);
    } else if (video.stuck > 9) {
      // nothing for several seconds: the file is asked for again
      var at = video.currentTime;
      video.stuck = 0;
      video.load();
      video.addEventListener(
        "loadedmetadata",
        function () {
          video.currentTime = at;
        },
        { once: true },
      );
      run(video);
    }
  }
  function keepAll() {
    clips.forEach(keep);
  }
  setInterval(keepAll, 600);
  document.addEventListener("visibilitychange", keepAll);
  ["pageshow", "focus"].forEach(function (name) {
    window.addEventListener(name, keepAll);
  });
  ["touchend", "click"].forEach(function (name) {
    document.addEventListener(name, keepAll, { passive: true });
  });

  // One sound at a time, up and down softly (phones have their own volume).
  function hear(video) {
    var last = heard;
    heard = video;
    if (last) {
      last.muted = true;
      last.button.classList.remove("is-on");
      last.button.setAttribute("aria-pressed", "false");
      last.button.setAttribute("aria-label", say("Turn the sound on"));
      keep(last);
    }
    if (!video) return;
    load(video);
    video.volume = 0;
    video.muted = false;
    video.button.classList.add("is-on");
    video.button.setAttribute("aria-pressed", "true");
    video.button.setAttribute("aria-label", say("Turn the sound off"));
    run(video);
    (function up() {
      if (heard !== video) return;
      video.volume = Math.min(video.volume + 0.04, 1);
      if (video.volume > 0 && video.volume < 1) requestAnimationFrame(up);
    })();
  }

  // Photos and clips: [the photo or the clip, the button for its sound].
  function media(item, eager) {
    if (!/\.mp4$/.test(item.src))
      return [kit.picture(folder + item.src, "", item, eager)];
    var name = item.src.replace(/\.mp4$/, "");
    var video = el("video", {
      width: item.w,
      height: item.h,
      poster:
        folder + (item.w > 1500 ? name + ".jpg" : "640/" + name + ".webp"),
      playsinline: "",
      loop: "",
      preload: "auto",
      disablepictureinpicture: "",
      "aria-hidden": "true",
      tabindex: "-1",
    });
    video.muted = true;
    video.setAttribute("muted", "");
    video.dataset.src = folder + item.src;
    clips.push(video);
    seen.observe(video);
    if (!item.sound) return [video];
    // the whole clip answers, the sign is in its corner
    video.button = el(
      "button",
      {
        type: "button",
        class: "sound",
        "aria-pressed": "false",
        "aria-label": say("Turn the sound on"),
      },
      [
        el("span", { class: "sound__sign mono", "aria-hidden": "true" }, [
          el("span", { class: "sound__bars" }, [
            el("i"),
            el("i"),
            el("i"),
            el("i"),
          ]),
          say("Sound"),
        ]),
      ],
    );
    video.button.addEventListener("click", function () {
      hear(heard === video ? null : video);
    });
    return [video, video.button];
  }
  function clipIn(node) {
    return node.querySelector("video");
  }

  /* ---------- the opening ---------- */

  // Upright clips fill a wide screen side by side, as many as it has room
  // for, whole or nearly; a phone shows one at a time, cut like a film.
  kit.setTitle(bts.title);
  var CUT = 3.4; // seconds
  var panels = bts.opening.map(function (item) {
    return el("div", { class: "bts__panel" }, media(item, true));
  });
  var opening = el("section", { class: "p-hero bts__opening" }, [
    el("div", { class: "p-hero__media" }, panels),
    kit.letters("h1", "p-hero__title", bts.title),
  ]);
  (function () {
    var room = 0; // how many are side by side
    var now = 0;
    var timer = 0;
    function show() {
      panels.forEach(function (panel, i) {
        var on = room > 1 ? i < room : i === now;
        panel.classList.toggle("is-on", on);
        panel.style.width = room > 1 ? 100 / room + "%" : "";
        panel.style.left = room > 1 ? (100 / room) * i + "%" : "";
        var video = clipIn(panel);
        // the next one is ready before its turn
        if (on || (room === 1 && i === (now + 1) % panels.length)) load(video);
        video.waiting = !on;
        keep(video);
      });
    }
    function fit() {
      var ratio = window.innerWidth / window.innerHeight;
      var fits = clamp(Math.round(ratio / 0.5625), 1, panels.length);
      if (fits === room) return;
      room = fits;
      now = 0;
      clearInterval(timer);
      if (room === 1 && !still)
        timer = setInterval(function () {
          if (document.hidden || window.scrollY > window.innerHeight) return;
          // whoever is listening to a clip is left with it
          if (heard && heard === clipIn(panels[now])) return;
          // a clip that has not arrived yet is not waited for on a black screen
          var next = (now + 1) % panels.length;
          if (clipIn(panels[next]).readyState < 2) return;
          now = next;
          show();
        }, CUT * 1000);
      show();
    }
    fit();
    window.addEventListener("resize", fit);
  })();

  var words = [];
  var intro = el("section", { class: "bts__intro" }, [
    el(
      "p",
      { class: "bts__lead" },
      bts.lead.split(/(\s+)/).map(function (piece) {
        if (!piece.trim()) return " ";
        var w = el("span", { class: "w", text: piece });
        words.push(w);
        return w;
      }),
    ),
  ]);

  /* ---------- from the clip to the photo ---------- */

  // Loads the clips of a section when it is a screen and a half away, and
  // lets them go when it is far behind.
  function ahead(node, videos) {
    new IntersectionObserver(
      function (entries) {
        var close = entries[entries.length - 1].isIntersecting;
        node.close = close;
        videos.forEach(close ? load : release);
      },
      { rootMargin: "150% 0px 150% 0px" },
    ).observe(node);
  }

  // The clip is alone in the middle; scrolling, it makes room for the photo
  // taken in that moment, which opens from its side. On upright screens the
  // photo opens over the clip, from below.
  function take(data) {
    var project = site.projects.find(function (p) {
      return p.slug === data.project;
    });
    if (!project) return null;
    var image = project.images.find(function (i) {
      return i.src === data.photo;
    });
    var clip = el("div", { class: "take__clip" }, media(data.clip));
    var photo = el("div", { class: "take__photo" }, [
      kit.picture("images/" + project.slug + "/" + image.src, "", image),
    ]);
    var href = kit.projectHref(project, data.photo);
    var foot = el("a", { class: "take__foot", href: href }, [
      el("span", { class: "take__title", text: project.title }),
      el("span", { class: "take__go" }, [say("View project"), kit.arrow()]),
    ]);
    var stage = el("div", { class: "take__stage" }, [clip, photo]);
    var scene = el("div", { class: "take__scene" }, [stage, foot]);
    var node = el(
      "section",
      { class: "take", "aria-label": say("From the shoot to the photograph") },
      [scene],
    );

    var now = null;
    function draw(dt) {
      var r = node.getBoundingClientRect();
      var want = still
        ? 1
        : clamp(-r.top / (r.height - scene.clientHeight), 0, 1);
      now =
        now === null || still ? want : now + (want - now) * (1 - Math.exp(-9 * dt));
      var W = stage.clientWidth;
      var H = stage.clientHeight;
      var upright = window.innerWidth < window.innerHeight;
      var a = data.clip.w / data.clip.h;
      var b = image.w / image.h;
      var x = soft((now - 0.12) / 0.6);
      if (upright) {
        var h = Math.min(H, W / a);
        var ph = Math.min(H, W / b);
        place(clip, (W - h * a) / 2, (H - h) / 2, h * a, h);
        place(photo, (W - ph * b) / 2, (H - ph) / 2, ph * b, ph);
        photo.style.clipPath = "inset(" + ((1 - x) * 100).toFixed(2) + "% 0 0 0)";
        clip.style.opacity = (1 - soft((x - 0.55) / 0.45)).toFixed(3);
        // under the photo the clip is not heard either
        if (x > 0.8 && heard === clipIn(clip)) hear(null);
      } else {
        var gap = 16;
        var high = Math.min(H, (W - gap) / (a + b));
        var from = (W - high * a) / 2;
        var to = (W - high * (a + b) - gap) / 2;
        var left = from + (to - from) * x;
        place(clip, left, (H - high) / 2, high * a, high);
        place(photo, left + high * a + gap, (H - high) / 2, high * b, high);
        photo.style.clipPath = "inset(0 " + ((1 - x) * 100).toFixed(2) + "% 0 0)";
        clip.style.opacity = "";
      }
      node.classList.toggle("is-whole", x > 0.9);
    }
    function place(box, x, y, w, h) {
      box.style.transform =
        "translate(" + x.toFixed(2) + "px, " + y.toFixed(2) + "px)";
      box.style.width = w.toFixed(2) + "px";
      box.style.height = h.toFixed(2) + "px";
    }
    ahead(node, [clipIn(clip)]);
    if (still) {
      kit.nextFrame(draw);
      window.addEventListener("resize", draw);
    } else whileVisible(node, draw);
    return node;
  }

  /* ---------- the chapters ---------- */

  // Where each photo hangs, from 0 (at the top) to 1 (at the bottom), and how
  // high it is, in hundredths of the wall: in turn, for upright photos and
  // for the others.
  var UPRIGHT = [
    [0.2, 80],
    [0.95, 60],
    [0, 62],
    [1, 84],
  ];
  var LYING = [
    [0.62, 52],
    [0, 46],
    [1, 50],
  ];
  var GAP = 14; // on phones

  // The notes go where the wall is empty, over or under a photo: the text is
  // as large as its place allows. JS lights their words as they come by.
  // The scene stays while the wall goes by, from its title to its last photo.
  // Pieces a little closer to the eye move a little faster.
  function chapter(data, n) {
    var heading = el("div", { class: "wall__head" }, [
      el("h2", { class: "wall__title", text: data.title }),
      el("p", { class: "wall__text", text: data.text }),
    ]);
    var ups = n;
    var downs = n;
    var pieces = data.items.map(function (item) {
      var upright = item.w < item.h;
      var at = upright
        ? UPRIGHT[ups++ % UPRIGHT.length]
        : LYING[downs++ % LYING.length];
      return {
        item: item,
        at: at,
        upright: upright,
        depth: (at[1] - 60) / 60,
        node: el("div", { class: "wall__piece" }, media(item)),
      };
    });
    pieces.forEach(function (p) {
      p.video = clipIn(p.node);
    });
    var notes = (data.notes || []).map(function (text) {
      var words = text.split(/\s+/).map(function (word) {
        return el("span", { class: "w", text: word });
      });
      var node = el("p", { class: "wall__note" });
      words.forEach(function (w, i) {
        if (i) node.appendChild(document.createTextNode(" "));
        node.appendChild(w);
      });
      return { node: node, words: words, shown: false, lit: -1 };
    });
    var track = el(
      "div",
      { class: "wall__track" },
      [heading].concat(
        pieces
          .map(function (p) {
            return p.node;
          })
          .concat(
            notes.map(function (n) {
              return n.node;
            }),
          ),
      ),
    );
    var scene = el("div", { class: "wall__scene" }, [track]);
    var node = el("section", { class: "wall", "aria-label": data.title }, [
      scene,
    ]);

    var length = 0; // how far the wall goes
    var size = "";
    function measure() {
      var W = scene.clientWidth;
      var H = track.clientHeight;
      if (W + "x" + H === size) return;
      size = W + "x" + H;
      var small = W < 760;
      var gap = small ? GAP : Math.max(W * 0.028, 24);
      var start =
        heading.offsetLeft + heading.offsetWidth + gap * (small ? 1 : 2);
      var end = start;
      var low = false;
      pieces.forEach(function (p, i) {
        var ratio = p.item.w / p.item.h;
        var hang = p.at[0];
        var high = p.at[1];
        if (small) {
          // upright photos hang high and low in turn; the others take the
          // room that is left over or under them
          if (p.upright) low = !low;
          hang = p.upright === low ? 0 : 1;
          high = p.upright ? 64 : 100;
        }
        var h = (H * high) / 100;
        // never wider than the screen
        var w = Math.min(h * ratio, W * (small ? 0.8 : 0.62));
        h = Math.min(w / ratio, small && !p.upright ? H * 0.36 - gap * 1.5 : H);
        w = h * ratio;
        var y = (H - h) * hang;
        // after the ones it would lie on, and never before the last one
        var x = i ? pieces[i - 1].x + pieces[i - 1].w * 0.4 : start;
        pieces.slice(0, i).forEach(function (q) {
          if (q.y < y + h + gap && y < q.y + q.h + gap)
            x = Math.max(x, q.x + q.w + gap);
        });
        p.x = x;
        p.y = y;
        p.w = w;
        p.h = h;
        end = Math.max(end, x + w);
        p.node.style.width = w.toFixed(1) + "px";
        p.node.style.height = h.toFixed(1) + "px";
        p.node.style.left = x.toFixed(1) + "px";
        p.node.style.top = y.toFixed(1) + "px";
      });
      hang(H, gap, start, end, small);
      track.style.width = end + heading.offsetLeft + "px";
      length = Math.max(end + heading.offsetLeft - W, 0);
      node.style.height = still ? "" : scene.clientHeight + length + "px";
    }

    // Finds the empty places of the wall, takes the best ones, and gives the
    // notes to them from left to right.
    function hang(H, gap, start, end, small) {
      var free = [];
      pieces.forEach(function (p) {
        [
          [0, p.y - gap],
          [p.y + p.h + gap, H],
        ].forEach(function (band) {
          var high = band[1] - band[0];
          if (high < (small ? 96 : 110)) return;
          // as wide as the photos on the same height leave it
          var left = start;
          var right = end;
          pieces.forEach(function (q) {
            if (q === p || q.y >= band[1] || q.y + q.h <= band[0]) return;
            if (q.x + q.w <= p.x + p.w / 2) left = Math.max(left, q.x + q.w + gap);
            else right = Math.min(right, q.x - gap);
          });
          var from = Math.max(left, Math.min(p.x, right - 200));
          var wide = Math.min(
            right - from,
            scene.clientWidth * (small ? 0.78 : 0.4),
          );
          if (wide < (small ? 170 : 220)) return;
          free.push({
            x: from,
            y: band[0],
            w: wide,
            h: high,
            under: band[0] > 0,
          });
        });
      });
      free.sort(function (a, b) {
        return b.w * b.h - a.w * a.h;
      });
      var taken = [];
      free.forEach(function (f) {
        if (taken.length >= notes.length) return;
        var clear = taken.every(function (t) {
          // not next to one another, whatever their height
          return f.x > t.x + t.w * 0.7 || t.x > f.x + f.w * 0.7;
        });
        if (clear) taken.push(f);
      });
      taken.sort(function (a, b) {
        return a.x - b.x;
      });
      var most = small ? 44 : clamp(H * 0.092, 38, 88);
      notes.forEach(function (n, i) {
        var place = taken[i];
        n.shown = Boolean(place);
        n.node.style.display = place ? "" : "none";
        if (!place) return;
        n.node.style.width = place.w.toFixed(1) + "px";
        var size = most;
        n.node.style.fontSize = size + "px";
        while (
          size > 20 &&
          (n.node.offsetHeight > place.h || n.node.scrollWidth > place.w + 1)
        ) {
          size -= 2;
          n.node.style.fontSize = size + "px";
        }
        n.x = place.x;
        n.w = place.w;
        n.node.style.left = place.x.toFixed(1) + "px";
        // it leans on the photo it belongs to, over it or under it
        n.node.style.top =
          (place.under
            ? place.y
            : place.y + place.h - n.node.offsetHeight
          ).toFixed(1) + "px";
      });
    }

    var now = null;
    function draw(dt) {
      measure();
      var want = clamp(-node.getBoundingClientRect().top, 0, length);
      now = now === null ? want : now + (want - now) * (1 - Math.exp(-9 * dt));
      if (Math.abs(want - now) < 0.1) now = want;
      track.style.transform = "translateX(" + (-now).toFixed(2) + "px)";
      var W = scene.clientWidth;
      pieces.forEach(function (p) {
        var off = (p.x + p.w / 2 - now - W / 2) / W; // 0 in the middle
        var video = p.video;
        if (video && node.close !== false) {
          if (off > -1.6 && off < 2.4) load(video);
          else if (off < -2.4 || off > 3.4) release(video);
        }
        if (Math.abs(off) > 1.4) return;
        p.node.style.transform =
          "translateX(" + (off * p.depth * W * 0.05).toFixed(2) + "px)";
      });
      notes.forEach(function (n) {
        if (!n.shown) return;
        // from its right edge coming in to its middle
        var way = (W * 0.98 - (n.x - now)) / (n.w * 0.55 + W * 0.22);
        var lit = Math.round(clamp(way, 0, 1) * n.words.length);
        if (lit === n.lit) return;
        n.lit = lit;
        n.words.forEach(function (w, i) {
          w.classList.toggle("is-lit", i < lit);
        });
      });
    }
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts)
      document.fonts.ready.then(function () {
        size = "";
        measure();
      });
    var videos = pieces
      .map(function (p) {
        return p.video;
      })
      .filter(Boolean);
    // the first ones are ready before the wall arrives (see draw() for the
    // others)
    ahead(node, still ? videos : videos.slice(0, 2));
    if (still)
      notes.forEach(function (n) {
        n.words.forEach(function (w) {
          w.classList.add("is-lit");
        });
      });
    else whileVisible(node, draw);
    return { node: node, measure: measure };
  }

  /* ---------- the page ---------- */

  var walls = bts.chapters.map(chapter);
  var page = el("div", { class: "bts" }, [opening, intro, walls[0].node]);
  var middle = bts.take && take(bts.take);
  if (middle) page.appendChild(middle);
  walls.slice(1).forEach(function (wall) {
    page.appendChild(wall.node);
  });
  page.appendChild(
    el("a", { class: "bts__next", href: "projects.html" }, [
      el("span", { text: say("Projects") }),
      kit.arrow(),
    ]),
  );
  app.appendChild(page);
  walls.forEach(function (wall) {
    wall.measure();
  });

  kit.nextFrame(function () {
    opening.classList.add("is-in");
  });
  kit.lightUp(words, 0.82);
  kit.topbar({ media: opening });
  kit.navigation("bts");
};
