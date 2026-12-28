/*
 * The page behind the scenes (bts.html): a clip as large as the screen, a
 * clip of a shoot that gives way to the photo that came out of it, and a
 * wall of photos and clips for each chapter, which the camera goes along
 * while the page scrolls. Texts and files are in js/data.js, at `bts`; the
 * looks in css/bts.css. It is drawn by js/main.js, which gives it the
 * functions of the other pages (`kit`).
 */
window.renderBtsPage = function (kit) {
  "use strict";

  var site = window.SITE;
  var bts = site.bts;
  var app = document.getElementById("app");
  var el = kit.el;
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
      { rootMargin: "15% 0px 15% 0px" },
    ).observe(node);
  }

  /* ---------- photos and clips ---------- */

  // A clip is loaded when it is about to come into view, and runs only while
  // it is seen: a phone never has more than two or three at work.
  var near = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        var video = e.target;
        if (!e.isIntersecting || video.src) return;
        video.src = video.dataset.src;
        if (video.seen) run(video);
      });
    },
    { rootMargin: "60% 60% 60% 60%" },
  );
  var seen = new IntersectionObserver(
    function (entries) {
      entries.forEach(function (e) {
        var video = e.target;
        video.seen = e.isIntersecting;
        if (video.seen && video.src) run(video);
        else video.pause();
      });
    },
    { threshold: 0.15 },
  );
  function run(video) {
    if (still) return;
    // refused (a phone saving power, for instance), its first frame stays
    var promise = video.play();
    if (promise) promise.catch(function () {});
  }

  function media(item, eager) {
    if (!/\.mp4$/.test(item.src))
      return kit.picture(folder + item.src, "", item, eager);
    var name = item.src.replace(/\.mp4$/, "");
    var video = el("video", {
      width: item.w,
      height: item.h,
      poster:
        folder + (item.w > 1500 ? name + ".jpg" : "640/" + name + ".webp"),
      playsinline: "",
      loop: "",
      preload: "metadata",
      disablepictureinpicture: "",
      "aria-hidden": "true",
      tabindex: "-1",
    });
    video.muted = true;
    video.setAttribute("muted", "");
    video.dataset.src = folder + item.src;
    if (item.focus) video.style.setProperty("--focus", item.focus);
    if (item.upright) video.style.setProperty("--upright", item.upright);
    if (!still) near.observe(video);
    seen.observe(video);
    return video;
  }

  /* ---------- the opening ---------- */

  kit.setTitle(bts.title);
  var opening = el("section", { class: "p-hero bts__opening" }, [
    el("div", { class: "p-hero__media" }, [media(bts.opening, true)]),
    kit.letters("h1", "p-hero__title", bts.title),
  ]);
  var intro = el("section", { class: "p-info" }, [
    el("p", { class: "p-info__text bts__lead reveal", text: bts.lead }),
    el("p", { class: "bts__note mono reveal", text: bts.note }),
  ]);

  /* ---------- from the clip to the photo ---------- */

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
    var clip = el("div", { class: "take__clip" }, [media(data.clip)]);
    var photo = el("div", { class: "take__photo" }, [
      kit.picture("images/" + project.slug + "/" + image.src, "", image),
    ]);
    var href = "project.html?p=" + project.slug;
    var foot = el("a", { class: "take__foot", href: href }, [
      el("span", { class: "take__title", text: project.title }),
      el("span", { class: "take__go" }, ["View project", kit.arrow()]),
    ]);
    var stage = el("div", { class: "take__stage" }, [clip, photo]);
    var scene = el("div", { class: "take__scene" }, [stage, foot]);
    var node = el(
      "section",
      { class: "take", "aria-label": "From the shoot to the photograph" },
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
        node: el("div", { class: "wall__piece" }, [media(item)]),
      };
    });
    var track = el(
      "div",
      { class: "wall__track" },
      [heading].concat(
        pieces.map(function (p) {
          return p.node;
        }),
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
      track.style.width = end + heading.offsetLeft + "px";
      length = Math.max(end + heading.offsetLeft - W, 0);
      node.style.height = still ? "" : scene.clientHeight + length + "px";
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
        if (Math.abs(off) > 1.4) return;
        p.node.style.transform =
          "translateX(" + (off * p.depth * W * 0.05).toFixed(2) + "px)";
      });
    }
    measure();
    window.addEventListener("resize", measure);
    if (document.fonts)
      document.fonts.ready.then(function () {
        size = "";
        measure();
      });
    if (!still) whileVisible(node, draw);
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
      el("span", { text: "Projects" }),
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
  kit.reveal(page.querySelectorAll(".reveal"));
  kit.topbar({ media: opening });
  kit.navigation("bts");
};
