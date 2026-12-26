/*
 * The home page: who the photographer is, the best shots, the projects and
 * the contacts.
 *
 * One idea runs through it, the frame. It is the black screen on which the
 * signature writes itself; it closes into the portrait; it opens again onto
 * the view the portrait was taken in; then every shot starts from a detail
 * and opens to what was out of frame, and so do the projects. At the end
 * the camera draws back through an arch, and the contacts are on its walls.
 *
 * js/main.js calls it with the functions all pages share (`kit`). The texts
 * and the choice of the photos are in js/data.js, the signature in
 * js/signature.js, the looks in css/home.css.
 */
window.renderHomePage = function (kit) {
  "use strict";

  var site = window.SITE;
  var home = site.home;
  var signature = window.SIGNATURE;
  var root = document.documentElement;
  var app = document.getElementById("app");
  var el = kit.el;
  var pad = kit.pad;
  var still = !kit.motion;
  // Wide screens hold the portrait in place while the text passes; the
  // others have one column (same breakpoint as the CSS).
  var wideQuery = window.matchMedia(
    "(min-width: 900px) and (min-height: 501px)",
  );

  /* ---------- helpers ---------- */

  function clamp(v, a, b) {
    return v < a ? a : v > b ? b : v;
  }

  // From 0 to 1 with a soft start and end.
  function soft(x) {
    x = clamp(x, 0, 1);
    return x * x * (3 - 2 * x);
  }

  // One step of `now` towards `to`: the higher `speed`, the sooner it is
  // there. The same on 60 and 120 Hz screens.
  function ease(now, to, speed, dt) {
    return now + (to - now) * (1 - Math.exp(-speed * dt));
  }

  function svg(tag, attrs, children) {
    var node = document.createElementNS("http://www.w3.org/2000/svg", tag);
    Object.keys(attrs || {}).forEach(function (key) {
      if (key === "style") Object.assign(node.style, attrs.style);
      else node.setAttribute(key, attrs[key]);
    });
    (children || []).forEach(function (child) {
      node.appendChild(child);
    });
    return node;
  }

  // Calls frame(seconds since the last one, seconds) on every animation
  // frame while `node` is on the screen or about to be.
  function whileVisible(node, frame) {
    var on = false;
    var id = 0;
    var last = 0;
    function tick(now) {
      id = requestAnimationFrame(tick);
      var dt = clamp((now - last) / 1000, 0.001, 0.05);
      last = now;
      frame(dt, now / 1000);
    }
    new IntersectionObserver(
      function (entries) {
        var visible = entries[entries.length - 1].isIntersecting;
        if (visible === on) return;
        on = visible;
        cancelAnimationFrame(id);
        if (!on) return;
        last = performance.now();
        id = requestAnimationFrame(tick);
      },
      { rootMargin: "15% 0px 15% 0px" },
    ).observe(node);
  }

  function mix(a, b, x) {
    return a + (b - a) * x;
  }

  // The photo at `path` ("archive/06.jpg"), as listed in js/data.js.
  function photo(path) {
    var item = kit.photosIn().find(function (p) {
      return p.folder + "/" + p.image.src === path;
    });
    var cat = kit.category(
      item.project ? item.project.category : item.image.category,
    );
    return {
      url: "images/" + path,
      image: item.image,
      ratio: item.image.w / item.image.h,
      place: item.image.place || (item.project ? item.project.title : ""),
      category: cat,
    };
  }

  // A text as words that light up while the page scrolls. In the text
  // [word](category) links a word to that category.
  function lit(text, words) {
    var nodes = [];
    text.split(/(\[[^\]]+\]\([^)]+\)\S*)/).forEach(function (part) {
      var link = /^\[([^\]]+)\]\(([^)]+)\)(\S*)$/.exec(part);
      if (link) {
        var word = el("span", { class: "w" }, [
          el("a", {
            class: "link",
            href: "work.html?c=" + link[2],
            text: link[1],
          }),
          link[3],
        ]);
        words.push(word);
        nodes.push(word);
        return;
      }
      part.split(/(\s+)/).forEach(function (piece) {
        if (!piece.trim()) {
          if (piece) nodes.push(" ");
          return;
        }
        var w = el("span", { class: "w", text: piece });
        words.push(w);
        nodes.push(w);
      });
    });
    return nodes;
  }

  /* ---------- the signature ---------- */

  // The seconds each stroke of a word starts at and lasts. Long strokes are
  // quicker for their length, as in a hand; dots and crosses come last.
  function timing(word, start) {
    var strokes = [];
    word.letters.forEach(function (letter, i) {
      signature.letters[letter[0]].strokes.forEach(function (stroke, k) {
        strokes.push({ at: [i, k], stroke: stroke });
      });
    });
    strokes = strokes
      .filter(function (s) {
        return !s.stroke.late;
      })
      .concat(
        strokes.filter(function (s) {
          return s.stroke.late;
        }),
      );
    var cost = strokes.map(function (s) {
      return Math.pow(Math.max(s.stroke.length, 90), 0.72);
    });
    var total = cost.reduce(function (a, b) {
      return a + b;
    }, 0);
    var times = {};
    strokes.forEach(function (s, n) {
      var lasts = (cost[n] / total) * word.seconds;
      times[s.at.join()] = { start: start, lasts: lasts };
      start += lasts;
    });
    return times;
  }

  // A word of the signature. With `start` (in seconds) it can be written:
  // each stroke of the pen is a thick line that uncovers the shape of its
  // letter, and the whole shape follows, so nothing is missing at the end.
  function word(index, start) {
    var w = signature.words[index];
    var times = start === undefined ? null : timing(w, start);
    var clips = [];
    var letters = w.letters.map(function (letter, i) {
      var shape = signature.letters[letter[0]].shape;
      var parts = [];
      var end = 0;
      if (times) {
        var id = "pen-" + index + "-" + i;
        clips.push(
          svg("clipPath", { id: id }, [svg("path", { d: shape })]),
        );
        parts.push(
          svg(
            "g",
            { "clip-path": "url(#" + id + ")" },
            signature.letters[letter[0]].strokes.map(function (s, k) {
              var time = times[i + "," + k];
              end = Math.max(end, time.start + time.lasts);
              var hidden = s.length * 1.02 + s.thick / 2 + 6;
              return svg("path", {
                class: "sign__pen",
                d: s.path,
                "data-length": hidden,
                "stroke-width": s.thick,
                style: {
                  strokeDasharray: s.length * 1.02 + " " + (s.length * 3 + 400),
                  strokeDashoffset: hidden,
                  animationDelay: time.start.toFixed(3) + "s",
                  animationDuration: time.lasts.toFixed(3) + "s",
                },
              });
            }),
          ),
        );
      }
      parts.push(
        svg("path", {
          class: "sign__shape",
          d: shape,
          style: times
            ? { animationDelay: (end - 0.06).toFixed(3) + "s" }
            : {},
        }),
      );
      return svg("g", { transform: "translate(" + letter[1] + " 0)" }, parts);
    });
    var node = svg(
      "svg",
      {
        class: "sign sign--" + (index ? "last" : "first"),
        viewBox: w.box.join(" "),
        "aria-hidden": "true",
        focusable: "false",
      },
      (clips.length ? [svg("defs", {}, clips)] : []).concat(letters),
    );
    node.style.setProperty("--units", w.box[2]);
    return node;
  }

  /* ---------- the opening ---------- */

  var START = 0.55; // the pen touches the page
  var LIFT = 0.12; // between one word and the next
  var REST = 0.5; // the finished signature, before it goes
  var GONE = 0.95; // the ink leaves, in the order it came

  // On a black screen the signature writes itself, and leaves; then the
  // black closes into the frame of the portrait, `frame()`, where the light
  // comes up. A click, a tap, a key or a scroll hurries it.
  function opening(frame, ready, arrive) {
    var second = START + signature.words[0].seconds + LIFT;
    var written = second + signature.words[1].seconds;
    var theme = document.querySelector('meta[name="theme-color"]');
    var credit = home.credit
      ? el("a", {
          class: "night__credit mono",
          href: home.credit.url,
          target: "_blank",
          rel: "noopener",
          text: home.credit.label,
        })
      : null;
    var sign = el("div", { class: "night__sign" }, [
      word(0, START),
      word(1, second),
    ]);
    var night = el("div", { class: "night" }, [sign, credit]);
    document.body.appendChild(night);
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    var timer = null;
    var leaving = false;
    var hurried = false;
    var pace = 1; // less than 1 once hurried
    var began = performance.now();
    var patience = 0;

    function wait(seconds, then) {
      clearTimeout(timer);
      timer = setTimeout(then, seconds * 1000);
    }

    // the ink goes, stroke after stroke, as it came
    function unwrite() {
      if (leaving) return;
      leaving = true;
      var total = written - START;
      night.classList.add("is-leaving");
      sign.querySelectorAll(".sign__pen").forEach(function (pen) {
        var from = parseFloat(pen.style.animationDelay) - START;
        var lasts = parseFloat(pen.style.animationDuration);
        pen.style.strokeDashoffset = 0;
        pen.style.animation = "none";
        pen.animate(
          [
            { strokeDashoffset: "0" },
            { strokeDashoffset: "-" + pen.getAttribute("data-length") },
          ],
          {
            delay: (from / total) * GONE * pace * 1000,
            duration: Math.max((lasts / total) * GONE * pace * 1000, 120),
            easing: "ease-in-out",
            fill: "both",
          },
        );
      });
      patience = performance.now() + 3000;
      wait((GONE - 0.1) * pace, close);
    }

    // the dark waits for the portrait, though not for long
    function close() {
      if (!ready() && performance.now() < patience) return wait(0.1, close);
      var r = frame();
      var W = night.clientWidth;
      var H = night.clientHeight;
      var inset = [
        Math.max(r.top, 0),
        Math.max(W - r.right, 0),
        Math.max(H - r.bottom, 0),
        Math.max(r.left, 0),
      ];
      root.classList.add("is-arriving");
      if (theme) theme.content = "#f7f6f2";
      night.animate(
        [
          { clipPath: "inset(0px 0px 0px 0px)" },
          { clipPath: "inset(" + inset.join("px ") + "px)" },
        ],
        {
          duration: 1500 * pace,
          easing: "cubic-bezier(0.76, 0, 0.18, 1)",
          fill: "forwards",
        },
      );
      night.animate([{ opacity: 1 }, { opacity: 0 }], {
        delay: 850 * pace,
        duration: 1100 * pace,
        easing: "cubic-bezier(0.4, 0, 0.3, 1)",
        fill: "both",
      });
      setTimeout(arrive, 700 * pace);
      setTimeout(finish, 1980 * pace);
    }

    function finish() {
      night.remove();
      root.classList.remove("has-opening", "is-arriving");
      ["wheel", "touchmove"].forEach(function (name) {
        window.removeEventListener(name, hold, { capture: true });
      });
      window.removeEventListener("keydown", hurry);
      if ("scrollRestoration" in history) history.scrollRestoration = "auto";
    }

    function hurry(e) {
      if (hurried || leaving) return;
      if (e.target.closest && e.target.closest(".night__credit")) return;
      if (e.key && /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return;
      hurried = true;
      pace = 0.6;
      var left = written - (performance.now() - began) / 1000;
      if (left > 0.3)
        sign.getAnimations({ subtree: true }).forEach(function (a) {
          a.updatePlaybackRate(left / 0.4);
        });
      wait(left > 0.3 ? 0.5 : 0, unwrite);
    }
    function hold(e) {
      if (e.cancelable) e.preventDefault();
      hurry(e);
    }

    kit.nextFrame(function () {
      began = performance.now();
      night.classList.add("is-writing");
      wait(written + REST, unwrite);
      night.addEventListener("click", hurry);
      window.addEventListener("keydown", hurry);
      ["wheel", "touchmove"].forEach(function (name) {
        window.addEventListener(name, hold, { capture: true, passive: false });
      });
    });
  }

  /* ---------- who the photographer is ---------- */

  function info() {
    var about = site.info;
    var parts = site.name.split(" ");
    var name = el(
      "h1",
      { class: "info__name", "aria-label": site.name },
      parts.map(function (part, i) {
        return el("span", { class: "info__part", "aria-hidden": "true" }, [
          el("span", { text: part + (i < parts.length - 1 ? "\u00a0" : "") }),
        ]);
      }),
    );
    var words = [];
    var bio = el(
      "div",
      { class: "info__bio" },
      about.bio.map(function (text) {
        return el("p", {}, lit(text, words));
      }),
    );
    var facts = el(
      "div",
      { class: "info__facts" },
      about.sections.map(function (s) {
        return el("div", { class: "reveal" }, [
          el("h2", { class: "mono", text: s.title }),
          el(
            "p",
            { class: "info__lines" },
            s.lines.map(function (line) {
              return el("span", { text: line });
            }),
          ),
          s.note ? el("p", { class: "info__note", text: s.note }) : null,
        ]);
      }),
    );
    var room = el("div", { class: "info__portrait" }); // the frame's place
    var text = el("div", { class: "info__text" }, [
      name,
      el("div", { class: "info__columns" }, [
        room,
        el("div", { class: "info__story" }, [
          el("p", { class: "info__role mono" }, [
            el("span", { text: site.role }),
            el("span", { class: "status", text: about.availability }),
          ]),
          bio,
          facts,
        ]),
      ]),
    ]);
    var node = el("section", { class: "info", "aria-label": "Info" }, [text]);
    return { node: node, name: name, room: room, text: text, words: words };
  }

  // The name fills the width on one line; on narrow screens the CSS sets
  // one part under the other, and the longest fills it.
  function fitName(name) {
    function fit() {
      name.style.fontSize = "";
      var size = parseFloat(window.getComputedStyle(name).fontSize);
      var stacked = window.getComputedStyle(name).display === "block";
      var widths = Array.prototype.map.call(name.children, function (part) {
        return part.firstChild.getBoundingClientRect().width;
      });
      var widest = stacked
        ? Math.max.apply(null, widths)
        : widths.reduce(function (a, b) {
            return a + b;
          }, 0);
      if (widest)
        name.style.fontSize = ((size * name.clientWidth) / widest) * 0.985 + "px";
    }
    fit();
    if (document.fonts) document.fonts.ready.then(fit);
    window.addEventListener("resize", fit);
  }

  // The frame of the portrait. While the text passes it stays, and opens to
  // the whole portrait; then it closes to the part of the landscape he
  // stands in front of, he goes, and it widens until it fills the screen.
  // The photo it opens onto was taken from the same shore: the two are laid
  // one over the other so that the mountains coincide and never move.
  //
  // Everything is measured in widths of the portrait: `seen` is the part of
  // the landscape in the frame.
  function stage(parts, portrait) {
    var over = home.view.over;
    var view = photo(home.view.src);
    var tall = portrait.h / portrait.w;
    var ground = {
      x: over.left,
      y: over.top,
      w: over.width,
      h: over.width / view.ratio,
    };
    var landscape = el("img", { alt: view.place });
    var man = el("img", { alt: "Portrait of " + site.name });
    // full size, and only where they are shown
    function load() {
      if (!wideQuery.matches || man.src) return;
      man.src = portrait.src;
      landscape.src = view.url;
    }
    load();
    wideQuery.addEventListener("change", load);
    var frame = el("div", { class: "stage__frame" }, [landscape, man]);
    var node = el("div", { class: "stage" }, [frame]);

    // the part of a landscape that fills a frame of these proportions
    function cover(area, shape, focus) {
      var w = Math.min(area.w, area.h * shape);
      var h = w / shape;
      return {
        w: w,
        x: area.x + (area.w - w) / 2 + w / 2,
        y: area.y + (area.h - h) * focus + h / 2,
      };
    }
    function between(a, b, x) {
      var r = {};
      Object.keys(a).forEach(function (k) {
        r[k] = mix(a[k], b[k], x);
      });
      return r;
    }

    var passed = null; // how far the text has gone, 0 to 1
    var opened = null; // how open the frame is, 0 to 1
    var gone = 0; // he goes in his own time, so he is never left half gone
    var rect = null;

    function draw(dt) {
      if (!wideQuery.matches) return;
      var W = root.clientWidth;
      var H = window.innerHeight;
      var edge = 24;
      var y = -parts.node.getBoundingClientRect().top;
      var room = parts.room;
      // where the frame is at first, and once the name has gone
      var small = {
        x: room.offsetLeft,
        y: room.offsetTop,
        w: room.offsetWidth,
        h: Math.min(H - room.offsetTop - edge, room.offsetWidth * tall),
      };
      var high = Math.min(H - edge * 2, small.w * tall);
      var whole = { x: edge, y: (H - high) / 2, w: high / tall, h: high };
      // the text ends, then the frame opens for the length of a screen
      var end = parts.text.offsetHeight - H * 0.62;
      var length = H * 1.25;
      var height = Math.round(end + length + H) + "px";
      if (parts.node.style.height !== height) parts.node.style.height = height;

      var a = clamp(y / small.y, 0, 1);
      var b = clamp((y - end) / length, 0, 1);
      if (still) b = y > end + length / 2 ? 1 : 0;
      passed = passed === null || still ? a : ease(passed, a, 14, dt);
      opened = opened === null || still ? b : ease(opened, b, 9, dt);

      // first the frame closes on the landscape, then it opens
      var close = soft(opened / 0.3);
      var go = soft((opened - 0.3) / 0.7);
      var strip = ground.h * 0.98; // as high as the landscape reaches
      var half = { x: edge, y: edge, w: whole.w, h: whole.w * strip };
      half.y = Math.max(edge, (H - half.h) / 2);
      rect = between(small, whole, soft(passed));
      var seen = cover({ x: 0, y: 0, w: 1, h: tall }, rect.w / rect.h, 0.28);
      if (close > 0) {
        rect = between(rect, half, close);
        seen = between(seen, { w: 1, x: 0.5, y: ground.y + ground.h / 2 }, close);
      }
      if (go > 0) {
        rect = between(rect, { x: 0, y: 0, w: W, h: H }, go);
        seen = between(seen, cover(ground, W / H, 0.5), go);
      }
      var k = rect.w / seen.w; // pixels for one width of the portrait
      var left = rect.x - (seen.x - seen.w / 2) * k;
      var top = rect.y + rect.h / 2 - seen.y * k;

      frame.style.clipPath =
        "inset(" +
        [rect.y, W - rect.x - rect.w, H - rect.y - rect.h, rect.x]
          .map(function (v) {
            return Math.max(v, 0).toFixed(2) + "px";
          })
          .join(" ") +
        ")";
      put(man, left, top, k);
      put(landscape, left + ground.x * k, top + ground.y * k, ground.w * k);
      var leaves = opened > 0.27;
      gone = still
        ? +leaves
        : clamp(gone + (leaves ? dt : -dt) / 0.7, 0, 1);
      var away = Math.max(soft(gone), soft((opened - 0.34) / 0.12));
      man.style.opacity = (1 - away).toFixed(3);
      landscape.style.visibility = away > 0 ? "visible" : "hidden";
      node.classList.toggle("is-open", opened > 0.97);
    }
    // the photos are laid out large and only ever made smaller
    var BASE = 1600;
    function put(photo, x, y, w) {
      photo.style.transform =
        "translate(" +
        x.toFixed(2) +
        "px, " +
        y.toFixed(2) +
        "px) scale(" +
        (w / BASE).toFixed(5) +
        ")";
    }

    draw(0);
    whileVisible(parts.node, draw);
    window.addEventListener("resize", function () {
      if (!wideQuery.matches) parts.node.style.height = "";
    });
    return {
      node: node,
      photo: view,
      source: landscape,
      ready: function () {
        var img = wideQuery.matches ? man : parts.room.querySelector("img");
        return img.complete && img.naturalWidth > 0;
      },
      rect: function () {
        if (!wideQuery.matches) return parts.room.getBoundingClientRect();
        return {
          left: rect.x,
          top: rect.y,
          right: rect.x + rect.w,
          bottom: rect.y + rect.h,
        };
      },
    };
  }

  /* ---------- the best shots ---------- */

  // A photo that starts from a detail and opens to the whole of it as it
  // reaches the middle of the screen. The photo itself never moves on the
  // page: it is the frame that opens.
  function shot(p, options, onOpen) {
    var from = (options.from || "0 0 100 100").split(" ").map(Number);
    var closed = [
      from[1],
      100 - from[0] - from[2],
      100 - from[1] - from[3],
      from[0],
    ];
    var img = kit.picture(p.url, p.place || p.category.title, p.image);
    img.style.transformOrigin =
      from[0] + from[2] / 2 + "% " + (from[1] + from[3] / 2) + "%";
    var frame = el("button", {
      type: "button",
      class: "shot__frame",
      "aria-label": "Open " + (p.place || "this photo") + " full screen",
    }, [img]);
    var node = el("figure", { class: "shot shot--" + options.at }, [
      frame,
      caption(p, options.number),
    ]);
    node.style.setProperty("--ar", p.ratio.toFixed(4));
    frame.addEventListener("click", function () {
      onOpen(frame);
    });
    var zoom = options.zoom || 1;
    if (still) {
      img.style.transform = "scale(" + zoom + ")";
      node.classList.add("is-open");
      return { node: node, source: img };
    }

    var open = null;
    whileVisible(frame, function (dt) {
      var r = frame.getBoundingClientRect();
      var middle = (r.top + r.height / 2) / window.innerHeight;
      var want = clamp((1.06 - middle) / 0.46, 0, 1);
      open = open === null ? want : ease(open, want, 9, dt);
      if (Math.abs(open - want) < 0.0005) open = want;
      var e = soft(open);
      frame.style.clipPath =
        e > 0.999
          ? "none"
          : "inset(" +
            closed
              .map(function (v) {
                return (v * (1 - e)).toFixed(3) + "%";
              })
              .join(" ") +
            ")";
      img.style.transform =
        "scale(" + (zoom + 0.08 * (1 - e)).toFixed(4) + ")";
      node.classList.toggle("is-open", open > 0.86);
    });
    return { node: node, source: img };
  }

  function caption(p, number) {
    return el("figcaption", { class: "shot__caption mono" }, [
      el("span", { text: p.place || p.category.title }),
      el("span", { text: number }),
    ]);
  }

  function shots(first) {
    var list = [{ photo: first.photo, source: first.source }].concat(
      home.shots.map(function (s) {
        return { photo: photo(s.src), options: s };
      }),
    );
    var viewer = null;
    function openAt(n, trigger) {
      viewer = viewer || kit.createViewer("Best shots");
      viewer.open(
        list.map(function (s) {
          return {
            url: s.photo.url,
            alt: s.photo.place || s.photo.category.title,
            w: s.photo.image.w,
            h: s.photo.image.h,
            caption: s.photo.place,
            link: {
              href: "work.html?c=" + s.photo.category.slug,
              text: s.photo.category.title,
            },
            source: s.source,
          };
        }),
        n,
        trigger,
      );
    }
    function number(n) {
      return pad(n + 1) + " / " + pad(list.length);
    }

    // on wide screens the first shot is the one the portrait opens onto; on
    // the others it opens from a detail, as the rest
    var lead = shot(
      first.photo,
      { at: "lead", from: "34 44 34 26", number: number(0) },
      function (trigger) {
        openAt(0, trigger);
      },
    );
    var nodes = [lead.node];
    list.slice(1).forEach(function (s, i) {
      var made = shot(
        s.photo,
        Object.assign({ number: number(i + 1) }, s.options),
        function (trigger) {
          openAt(i + 1, trigger);
        },
      );
      s.source = made.source;
      nodes.push(made.node);
    });
    function choose() {
      list[0].source = wideQuery.matches ? null : lead.source;
    }
    choose();
    wideQuery.addEventListener("change", choose);
    first.node.addEventListener("click", function () {
      openAt(0, first.node);
    });

    return el("section", { class: "shots", "aria-label": "Best shots" }, [
      el("div", { class: "shots__grid" }, nodes),
      el("a", { class: "all reveal", href: "work.html" }, [
        el("span", {}, ["See every ", el("em", { text: "photo" })]),
        el("sup", { class: "mono", text: pad(kit.photosIn().length) }),
        kit.arrow(),
      ]),
    ]);
  }

  /* ---------- projects ---------- */

  // Side by side, each shows a part of its photo, in black and white; the
  // one under the pointer opens to the whole of it, in colour, and the
  // others make room. On phones they are one under the other, whole, and
  // take their colour in the middle of the screen.
  function projects() {
    var cards = home.projects
      .map(function (entry) {
        var project = site.projects.find(function (p) {
          return p.slug === entry.project;
        });
        if (!project) return null;
        var cat = kit.category(project.category);
        var image = project.images.find(function (i) {
          return i.src === entry.cover;
        });
        var img = kit.picture(
          "images/" + project.slug + "/" + entry.cover,
          "",
          image,
        );
        img.style.objectPosition = entry.focus || "50% 50%";
        // on phones it is whole
        img.style.setProperty("--ar", image.w + " / " + image.h);
        return el(
          "a",
          { class: "panel", href: "project.html?p=" + project.slug },
          [
            el("div", { class: "panel__media" }, [img]),
            el("p", { class: "panel__title", text: project.title }),
            el("p", {
              class: "panel__meta mono",
              text: [
                cat && cat.title,
                project.year,
                project.images.length + " photos",
              ]
                .filter(Boolean)
                .join(" — "),
            }),
          ],
        );
      })
      .filter(Boolean);

    function open(card) {
      cards.forEach(function (c) {
        c.classList.toggle("is-open", c === card);
      });
    }
    cards.forEach(function (card) {
      card.addEventListener("pointerenter", function (e) {
        if (e.pointerType !== "touch") open(card);
      });
      card.addEventListener("focus", function () {
        if (card.matches(":focus-visible")) open(card);
      });
      // a click opens it first, then its cover grows into the project page
      card.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        var wait = card.classList.contains("is-open") ? 0 : 620;
        open(card);
        card.querySelector(".panel__media").style.viewTransitionName =
          "project-cover";
        setTimeout(
          function () {
            kit.navigate(card.href);
          },
          still ? 0 : wait,
        );
      });
    });
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      cards.forEach(function (c) {
        c.querySelector(".panel__media").style.viewTransitionName = "";
      });
    });

    // they arrive alike, then the first one opens
    var row = el("div", { class: "panels" }, cards);
    new IntersectionObserver(
      function (entries, watch) {
        if (!entries[0].isIntersecting) return;
        watch.disconnect();
        row.classList.add("is-in");
        setTimeout(
          function () {
            if (!row.querySelector(".is-open")) open(cards[0]);
          },
          still ? 0 : 500,
        );
      },
      { threshold: 0.35 },
    ).observe(row);
    var middle = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (e) {
          e.target.classList.toggle("is-focus", e.isIntersecting);
        });
      },
      { rootMargin: "-42% 0px -42% 0px" },
    );
    cards.forEach(function (card) {
      middle.observe(card);
    });

    return el(
      "section",
      { class: "works", "aria-labelledby": "works-title" },
      [
        el("div", { class: "works__head reveal" }, [
          el("h2", { id: "works-title" }, [
            "Projects",
            el("sup", { class: "mono", text: pad(site.projects.length) }),
          ]),
          el("a", {
            class: "u mono",
            href: "projects.html",
            text: "All projects",
          }),
        ]),
        row,
      ],
    );
  }

  /* ---------- contacts ---------- */

  // The page ends inside a photo: people under an arch, looking at the sea.
  // The paper of the page turns into the sky of the photo; the camera draws
  // back through the arch until its walls close all around, black as the
  // section itself; then the contacts light up on the walls. A sentence is
  // written along the arch, letter after letter.
  //
  // `home.ending.arch` says where the arch is, in a photo 1500 wide: the
  // centre and the radius of its curve, and the line below which it is dark.
  function contacts() {
    var c = site.info.contact;
    var base = site.base;
    var arch = home.ending.arch;
    var RING = 34; // from the arch to the foot of the letters
    var LETTERS = 60; // room for them above that
    var shown = photo(home.ending.src);
    var tall = 1500 / shown.ratio;

    var time = el("span");
    function tick() {
      time.textContent =
        base.city +
        ", " +
        new Intl.DateTimeFormat("en-GB", {
          hour: "2-digit",
          minute: "2-digit",
          timeZone: base.timeZone,
        }).format(new Date());
    }
    tick();
    setInterval(tick, 30000);

    // the sentence, on the curve
    var r = arch.r + RING;
    var letters = [];
    var line = svg("textPath", {
      href: "#arch-line",
      startOffset: "50%",
      "text-anchor": "middle",
    });
    c.lead.split("").forEach(function (letter) {
      var t = svg("tspan");
      t.textContent = letter;
      line.appendChild(t);
      if (letter.trim()) letters.push(t);
    });
    var sentence = svg("text", { class: "end__sentence" });
    sentence.appendChild(line);
    var curve = svg("path", {
      id: "arch-line",
      fill: "none",
      d:
        "M" + (arch.x - r) + " " + arch.y +
        "A" + r + " " + r + " 0 0 1 " + (arch.x + r) + " " + arch.y,
    });
    var ring = svg("svg", {
      class: "end__ring",
      viewBox: "0 0 1500 " + tall,
      "aria-hidden": "true",
    });
    ring.appendChild(curve);
    ring.appendChild(sentence);

    var img = el("img", {
      src: shown.url,
      alt: "People under an arch, looking at the sea",
      loading: "lazy",
      decoding: "async",
    });
    var view = el("div", { class: "end__view" }, [img, ring]);
    view.style.height = tall + "px";
    var paper = el("div", { class: "end__paper" });
    // hides the upper edge of the scene while it comes in
    var edge = el("div", { class: "end__edge" });

    var mail = el("a", {
      class: "end__mail",
      href: "mailto:" + site.email,
      "aria-label": site.email,
    });
    // the address may break only at the @
    var cut = site.email.indexOf("@");
    [site.email.slice(0, cut), site.email.slice(cut)].forEach(function (part) {
      mail.appendChild(el("span", { text: part, "aria-hidden": "true" }));
    });
    var walls = el("div", { class: "end__walls" }, [
      el("a", {
        class: "end__phone",
        href: "tel:" + site.phone.replace(/[^+\d]/g, ""),
        text: site.phone,
      }),
      el(
        "a",
        {
          class: "end__instagram",
          href: site.instagram.url,
          target: "_blank",
          rel: "noopener",
          "aria-label": "Instagram, " + site.instagram.handle,
        },
        [kit.instagram()],
      ),
    ]);
    var plan = el("div", { class: "end__plan" }, [
      el("p", { class: "end__corners mono" }, [
        time,
        el("span", { text: c.note }),
      ]),
      walls,
      mail,
    ]);
    var scene = el("div", { class: "end__scene" }, [view, paper, edge, plan]);
    var node = el(
      "section",
      {
        class: "end",
        id: "contact",
        tabindex: "-1",
        "aria-labelledby": "end-title",
      },
      [
        el("h2", {
          class: "visually-hidden",
          id: "end-title",
          text: "Contact",
        }),
        el("p", { class: "visually-hidden", text: c.lead }),
        scene,
      ],
    );

    // where the camera starts (the sky fills the screen) and where it stops
    var first = null;
    var last = null;
    var fixed = null; // the point of the screen that never moves

    function fit() {
      var W = scene.clientWidth;
      var H = scene.clientHeight;
      if (!W || !H) return;
      // the address fills the width, though never too tall
      mail.style.fontSize = "100px";
      var widths = Array.prototype.map.call(mail.children, function (part) {
        return part.getBoundingClientRect().width;
      });
      var two = window.getComputedStyle(mail).flexDirection === "column";
      var widest = two
        ? Math.max(widths[0], widths[1])
        : widths[0] + widths[1];
      mail.style.fontSize =
        Math.min((mail.clientWidth / widest) * 98.5, H * 0.2) + "px";
      // and the sentence its curve
      sentence.style.fontSize = "60px";
      var long = sentence.getComputedTextLength();
      if (long)
        sentence.style.fontSize = (60 * Math.PI * r * 0.93) / long + "px";

      // the arch takes the room above the address
      var top = plan.offsetTop;
      var beside = window.getComputedStyle(walls).position === "absolute";
      var foot = top + (beside ? mail : walls).offsetTop - (beside ? 6 : 20);
      var head = arch.y - r - LETTERS;
      var roof = top + (beside ? 30 : 40);
      var s = Math.min(
        (foot - roof) / (arch.dark - head),
        (W - 12) / ((r + LETTERS) * 2),
        beside ? (W * 0.68) / (arch.r * 2) : Infinity,
      );
      var spare = foot - roof - (arch.dark - head) * s;
      last = {
        s: s,
        x: W / 2 - arch.x * s,
        y: roof + spare * 0.7 - head * s,
      };
      plan.style.setProperty(
        "--wall",
        (last.y + arch.dark * s - top).toFixed(1) + "px",
      );

      // the widest part of the sky with the proportions of the screen:
      // its lower corners lie on the horizon, the upper ones on the curve
      var low = arch.y + 20;
      var high = 0;
      for (var h = 40; h < arch.r; h += 5) {
        var up = arch.y - (low - h);
        if (Math.sqrt(arch.r * arch.r - up * up) * 2 < (h * W) / H) break;
        high = h;
      }
      var s0 = (H / high) * 1.04;
      first = {
        s: s0,
        x: W / 2 - arch.x * s0,
        y: H / 2 - (low - high / 2) * s0,
      };
      fixed = {
        x: (first.s * last.x - last.s * first.x) / (first.s - last.s),
        y: (first.s * last.y - last.s * first.y) / (first.s - last.s),
        px: (last.x - first.x) / (first.s - last.s),
        py: (last.y - first.y) / (first.s - last.s),
      };
      if (still) draw(0);
    }

    var gone = null; // how far the camera has gone, 0 to 1
    var lit = 0;
    var lean = { x: 0, y: 0, tx: 0, ty: 0 };
    function draw(dt) {
      if (!last) return;
      var H = scene.clientHeight;
      var at = node.getBoundingClientRect();
      var early = H * 0.25;
      var want = clamp(
        (early - at.top) / (at.height - H + early - H * 0.08),
        0,
        1,
      );
      if (still) want = 1;
      gone = gone === null || still ? want : ease(gone, want, 9, dt);
      if (Math.abs(gone - want) < 0.0004) gone = want;

      var e = soft(gone / 0.8);
      var s = first.s * Math.pow(last.s / first.s, e);
      lean.x = ease(lean.x, lean.tx * e, 4, dt);
      lean.y = ease(lean.y, lean.ty * e, 4, dt);
      view.style.transform =
        "translate(" +
        (fixed.x - fixed.px * s + lean.x).toFixed(2) +
        "px, " +
        (fixed.y - fixed.py * s + lean.y).toFixed(2) +
        "px) scale(" +
        s.toFixed(5) +
        ")";
      paper.style.opacity = (1 - soft(gone / 0.36)).toFixed(3);
      edge.style.opacity = clamp(1 + at.top / (H * 0.22), 0, 1).toFixed(3);

      var n = Math.round(clamp((gone - 0.64) / 0.3, 0, 1) * letters.length);
      while (lit < n) letters[lit++].classList.add("is-lit");
      while (lit > n) letters[--lit].classList.remove("is-lit");
      node.classList.toggle("is-lit", gone > 0.78);
      root.classList.toggle("is-ending", gone > 0.5); // the top bar leaves
    }

    // the camera gives a little towards the mouse
    if (!still)
      scene.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        lean.tx = (0.5 - e.clientX / scene.clientWidth) * 22;
        lean.ty = (0.5 - e.clientY / scene.clientHeight) * 14;
      });
    if (!still) {
      whileVisible(node, draw);
      // left in one jump (Home key, a link): the top bar comes back, and
      // the shot starts over next time
      new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) return;
        gone = null;
        root.classList.remove("is-ending");
      }).observe(node);
    }
    return { node: node, fit: fit };
  }

  /* ---------- the page ---------- */

  kit.setTitle();
  var plays = kit.motion && root.classList.contains("has-opening");
  if (!plays) root.classList.remove("has-opening");

  var first = info();
  app.appendChild(first.node);
  var held = stage(first, site.info.portrait);
  first.node.insertBefore(held.node, first.text);
  // one column: the portrait sits in its place, whole
  first.room.appendChild(
    kit.picture(
      site.info.portrait.src,
      "Portrait of " + site.name,
      site.info.portrait,
      true,
    ),
  );
  app.appendChild(shots(held));
  app.appendChild(projects());
  var last = contacts();
  app.appendChild(last.node);

  fitName(first.name);
  last.fit();
  if (document.fonts) document.fonts.ready.then(last.fit);
  window.addEventListener("resize", last.fit);
  kit.reveal(app.querySelectorAll(".reveal"));
  kit.lightUp(first.words, 0.78);

  kit.topbar();
  var menu = kit.navigation("home");

  function arrive() {
    first.node.classList.add("is-in");
  }
  if (plays) opening(held.rect, held.ready, arrive);
  else kit.nextFrame(arrive);

  // Contact, in the links of this page, scrolls down to the contacts.
  function toContact(glide) {
    window.scrollTo({
      top: document.documentElement.scrollHeight, // the scene, complete
      behavior: glide && !still ? "smooth" : "instant",
    });
    last.node.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href$="#contact"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    menu.close();
    kit.stopScroll();
    toContact(true);
  });
  // Coming from another page the end moves while fonts and photos arrive:
  // stay there until the visitor does something.
  if (window.location.hash === "#contact") {
    // (the browser itself goes back to the beginning of the scene, once)
    var stay = function () {
      if (stay) toContact(false);
    };
    ["wheel", "touchstart", "keydown", "mousedown"].forEach(function (name) {
      window.addEventListener(
        name,
        function () {
          stay = null;
        },
        { once: true, passive: true },
      );
    });
    kit.nextFrame(stay);
    [150, 400, 900, 1600].forEach(function (after) {
      setTimeout(function () {
        if (stay) stay();
      }, after);
    });
  }
};
