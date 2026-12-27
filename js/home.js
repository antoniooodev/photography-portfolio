/*
 * The home page: who the photographer is, the projects and the contacts.
 *
 * One gesture runs through it, the camera that draws back. The black screen
 * on which the signature writes itself closes into the portrait; every
 * project starts inside a photo and ends with it whole, next to others. At
 * the end the sun sets on the page, and the contacts stand on the horizon.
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

  /* ---------- the projects ---------- */

  // One scene for each project. On wide screens it starts inside its main
  // photo, which fills the screen; the camera draws back until the photo is
  // whole, in line with others of the same project, and the title comes in
  // under them. On the others the photos lie in one block, whole, and the
  // main one draws back a little inside its frame as it goes by. The photos
  // and the title lead to the project page.
  function work(entry) {
    var project = site.projects.find(function (p) {
      return p.slug === entry.project;
    });
    if (!project) return null;
    var GAP = 12;
    var cat = kit.category(project.category);
    var href = "project.html?p=" + project.slug;
    var cover = null;
    var img = null;

    function frame(src, extra) {
      var image = project.images.find(function (i) {
        return i.src === src;
      });
      var url = "images/" + project.slug + "/" + src;
      var main = src === entry.cover;
      var shown = kit.picture(url, "", image);
      var node = el(
        "div",
        {
          class:
            "work__photo" +
            (main ? " work__photo--main" : "") +
            (extra ? " work__photo--extra" : ""),
        },
        [shown],
      );
      node.style.setProperty("--ar", (image.w / image.h).toFixed(4));
      if (main) {
        cover = node;
        img = shown;
      }
      return { node: node, ratio: image.w / image.h };
    }
    var frames = entry.photos.map(function (src) {
      return frame(src);
    });
    var row = el(
      "a",
      { class: "work__row", href: href, tabindex: "-1", "aria-hidden": "true" },
      frames
        .concat(entry.extra ? [frame(entry.extra, true)] : [])
        .map(function (f) {
          return f.node;
        }),
    );
    var foot = el("a", { class: "work__foot", href: href }, [
      el("h2", { class: "work__title" }, [
        el("span", { text: project.title }),
      ]),
      el("span", { class: "work__side" }, [
        el("span", {
          class: "work__meta mono",
          text: [
            cat && cat.title,
            project.year,
            project.images.length + " photos",
          ]
            .filter(Boolean)
            .join(" — "),
        }),
        el("span", { class: "work__go" }, ["View project", kit.arrow()]),
      ]),
    ]);
    var scene = el("div", { class: "work__scene" }, [row, foot]);
    var node = el("article", { class: "work" }, [scene]);

    // the main photo grows into the opening of the project page
    [row, foot].forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        cover.style.viewTransitionName = "project-cover";
        kit.navigate(href);
      });
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) cover.style.viewTransitionName = "";
    });

    // Where everything is at the end, and how much closer the camera starts.
    // The row is laid out as large as it is at the start and only ever made
    // smaller, so the photos stay sharp.
    var plan = null;
    var size = "";
    function measure() {
      var W = scene.clientWidth;
      var H = scene.clientHeight;
      var key = W + "x" + H + "x" + foot.offsetHeight;
      if (key === size) return;
      size = key;
      // large on the screen: the full-size file
      if (img.getAttribute("srcset")) img.sizes = "2400px";
      var edge = 24;
      var under = foot.offsetTop - 22; // the lower side of the photos
      var ratios = frames.reduce(function (sum, f) {
        return sum + f.ratio;
      }, 0);
      var free = W - edge * 2;
      var h = Math.min(
        under - edge,
        (free - GAP * (frames.length - 1)) / ratios,
      );
      // the photos reach both sides: what is left goes between them
      var gap = (free - h * ratios) / Math.max(frames.length - 1, 1);
      var x = edge;
      var at = null;
      frames.forEach(function (f) {
        if (f.node === cover) at = { x: x, w: f.ratio * h };
        x += f.ratio * h + gap;
      });
      // on upright screens the scene moves up, towards the middle
      var lift = Math.max(under - h - H * 0.17, 0) / 2;
      foot.style.transform = "translateY(" + -lift.toFixed(1) + "px)";
      var y = under - h - lift;
      var s = Math.max(W / at.w, H / h) * 1.002;
      var focus = (entry.focus || "50% 50%").split(" ").map(parseFloat);
      plan = {
        s: s,
        x1: edge,
        y1: y,
        // the point to look at in the middle, without leaving the photo
        x0:
          clamp(W / 2 - (at.w * s * focus[0]) / 100, W - at.w * s, 0) -
          (at.x - edge) * s,
        y0: clamp(H / 2 - (h * s * focus[1]) / 100, H - h * s, 0),
      };
      row.style.width = free * s + "px";
      row.style.height = h * s + "px";
      frames.forEach(function (f) {
        f.node.style.width = f.ratio * h * s + "px";
      });
    }

    var gone = null;
    function draw(dt) {
      var want;
      if (!wideQuery.matches) {
        if (size) {
          size = "";
          row.removeAttribute("style");
          foot.style.transform = "";
          frames.forEach(function (f) {
            f.node.style.width = "";
          });
        }
        if (still) return;
        var r = cover.getBoundingClientRect();
        var H = window.innerHeight;
        want = clamp((H - r.top) / (H * 0.45 + r.height / 2), 0, 1);
        gone = gone === null ? want : ease(gone, want, 9, dt);
        img.style.transform =
          "scale(" + (1.22 - 0.22 * soft(gone)).toFixed(4) + ")";
        return;
      }
      measure();
      img.style.transform = "";
      var at = node.getBoundingClientRect();
      var length = at.height - scene.clientHeight;
      want = still ? 1 : clamp((-at.top / length - 0.06) / 0.74, 0, 1);
      gone = gone === null || still ? want : ease(gone, want, 9, dt);
      if (Math.abs(gone - want) < 0.0004) gone = want;
      var s = Math.pow(plan.s, 1 - soft(gone));
      var t = (s - 1) / (plan.s - 1);
      row.style.transform =
        "translate(" +
        mix(plan.x1, plan.x0, t).toFixed(2) +
        "px, " +
        mix(plan.y1, plan.y0, t).toFixed(2) +
        "px) scale(" +
        (s / plan.s).toFixed(5) +
        ")";
      node.classList.toggle("is-whole", gone > 0.82);
    }
    if (still) window.addEventListener("resize", draw);
    else whileVisible(node, draw);
    return { node: node, draw: draw };
  }

  function works() {
    var list = home.projects.map(work).filter(Boolean);
    return {
      node: el(
        "section",
        { class: "works", "aria-label": "Projects" },
        list.map(function (w) {
          return w.node;
        }),
      ),
      draw: function () {
        list.forEach(function (w) {
          w.draw(0);
        });
      },
    };
  }

  /* ---------- contacts ---------- */

  // The time the sun sets today, seen from `base` (its latitude and
  // longitude), to the minute or so.
  function sunset(base) {
    var RAD = Math.PI / 180;
    var today = new Date();
    var start = Date.UTC(today.getUTCFullYear(), 0, 0);
    var day = Math.floor((today - start) / 864e5);
    var g = ((2 * Math.PI) / 365) * (day - 0.5);
    var minutes = // the sundial and the clock
      229.18 *
      (0.000075 +
        0.001868 * Math.cos(g) -
        0.032077 * Math.sin(g) -
        0.014615 * Math.cos(2 * g) -
        0.040849 * Math.sin(2 * g));
    var tilt =
      0.006918 -
      0.399912 * Math.cos(g) +
      0.070257 * Math.sin(g) -
      0.006758 * Math.cos(2 * g) +
      0.000907 * Math.sin(2 * g);
    var lat = base.latitude * RAD;
    var half =
      Math.acos(
        Math.cos(90.833 * RAD) / (Math.cos(lat) * Math.cos(tilt)) -
          Math.tan(lat) * Math.tan(tilt),
      ) / RAD;
    var at = 720 - 4 * (base.longitude - half) - minutes;
    return new Date(
      Date.UTC(
        today.getUTCFullYear(),
        today.getUTCMonth(),
        today.getUTCDate(),
      ) +
        at * 6e4,
    );
  }

  // The day ends with the page. The paper becomes a sky, the sun comes down
  // to the horizon, and the address rises from the ground against the
  // light. The sun leans towards the mouse.
  function contacts() {
    var c = site.info.contact;
    var base = site.base;
    var clock = new Intl.DateTimeFormat("en-GB", {
      hour: "2-digit",
      minute: "2-digit",
      timeZone: base.timeZone,
    });

    var sun = el("div", { class: "dusk__sun" });
    var sky = el("div", { class: "dusk__sky" });
    var mail = el("a", {
      class: "dusk__mail",
      href: "mailto:" + site.email,
      "aria-label": site.email,
    });
    // on narrow screens it breaks before the dot and the @
    var cut = site.email.indexOf("@");
    site.email
      .slice(0, cut)
      .split(/(?=[.])/)
      .concat(site.email.slice(cut))
      .forEach(function (part) {
        mail.appendChild(
          el(
            "span",
            { class: "dusk__line", "aria-hidden": "true" },
            part.split("").map(function (letter) {
              return el("span", { text: letter });
            }),
          ),
        );
      });
    var scene = el("div", { class: "dusk__scene" }, [
      sky,
      sun,
      el("div", { class: "dusk__air" }, [
        el("p", { class: "dusk__lead", text: c.lead }),
        el("p", { class: "dusk__time mono" }, [
          el("span", {
            text: "Sunset in " + base.city + " today, " + clock.format(sunset(base)),
          }),
          el("span", { text: c.note }),
        ]),
      ]),
      mail,
      el("div", { class: "dusk__ground" }, [
        el("a", {
          class: "dusk__phone",
          href: "tel:" + site.phone.replace(/[^+\d]/g, ""),
          text: site.phone,
        }),
        el(
          "a",
          {
            class: "dusk__instagram",
            href: site.instagram.url,
            target: "_blank",
            rel: "noopener",
            "aria-label": "Instagram, " + site.instagram.handle,
          },
          [kit.instagram()],
        ),
      ]),
    ]);
    var node = el(
      "section",
      { class: "dusk", id: "contact", tabindex: "-1", "aria-labelledby": "end-title" },
      [
        el("h2", { class: "visually-hidden", id: "end-title", text: "Contact" }),
        scene,
      ],
    );

    var letters = Array.prototype.map.call(
      mail.querySelectorAll(".dusk__line > span"),
      function (letter) {
        return { node: letter, late: 0 };
      },
    );

    // the address fills the width, on one line or on three
    function fit() {
      mail.style.fontSize = "100px";
      var widths = Array.prototype.map.call(mail.children, function (line) {
        return line.getBoundingClientRect().width;
      });
      var stacked = window.getComputedStyle(mail).flexDirection === "column";
      var widest = stacked
        ? Math.max.apply(null, widths)
        : widths.reduce(function (a, b) {
            return a + b;
          }, 0);
      var room =
        scene.clientWidth -
        2 * parseFloat(window.getComputedStyle(mail).paddingLeft);
      if (widest)
        mail.style.fontSize =
          Math.min((room / widest) * 98, scene.clientHeight * 0.2) + "px";
      // the letters rise one after the other, from the middle to the sides
      var half = scene.clientWidth / 2;
      letters.forEach(function (l) {
        var x = l.node.offsetLeft + l.node.offsetWidth / 2;
        // (on three lines they stay closer together, or they would tangle)
        l.late = Math.min(Math.abs(x / half - 1), 1) * (stacked ? 0.03 : 0.2);
      });
      if (still) draw(0);
    }

    var gone = null;
    var lean = 0;
    var towards = 0;
    function draw(dt) {
      var H = scene.clientHeight;
      var at = node.getBoundingClientRect();
      var want = clamp(
        (H * 0.45 - at.top) / (at.height - H + H * 0.45 - H * 0.06),
        0,
        1,
      );
      if (still) want = 1;
      gone = gone === null || still ? want : ease(gone, want, 8, dt);
      if (Math.abs(gone - want) < 0.0004) gone = want;

      var down = soft(gone / 0.86);
      var size = sun.offsetWidth;
      lean = ease(lean, towards, 2.4, dt);
      // white in a white sky at first: it shows as the sky darkens around
      // it, and ends with a part of it below the horizon
      var high = mail.offsetHeight;
      var horizon = mail.offsetTop + high;
      var y = mix(H * 0.04, horizon - size * 0.8, down);
      sun.style.transform =
        "translate(" + (lean * down).toFixed(2) + "px, " + y.toFixed(2) + "px)";
      sun.style.opacity = soft(gone / 0.3).toFixed(3);
      sky.style.opacity = soft(gone / 0.8).toFixed(3);
      letters.forEach(function (l) {
        var up = soft((gone - 0.36 - l.late) / 0.36);
        l.node.style.transform =
          "translateY(" + ((1 - up) * high * 1.02).toFixed(2) + "px)";
      });
      node.classList.toggle("is-lit", gone > 0.7);
      root.classList.toggle("is-dusk", at.top < 1);
    }

    if (!still) {
      scene.addEventListener("pointermove", function (e) {
        if (e.pointerType === "mouse")
          towards = (e.clientX / scene.clientWidth - 0.5) * scene.clientWidth * 0.5;
      });
      whileVisible(node, draw);
      // left in one jump (Home key, a link)
      new IntersectionObserver(function (entries) {
        if (entries[entries.length - 1].isIntersecting) return;
        gone = null;
        root.classList.remove("is-dusk");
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
  var portrait = kit.picture(
    site.info.portrait.src,
    "Portrait of " + site.name,
    site.info.portrait,
    true,
  );
  first.room.appendChild(portrait);
  var scenes = works();
  app.appendChild(scenes.node);
  var last = contacts();
  app.appendChild(last.node);

  fitName(first.name);
  last.fit();
  if (document.fonts) document.fonts.ready.then(last.fit);
  window.addEventListener("resize", last.fit);
  scenes.draw();
  kit.reveal(app.querySelectorAll(".reveal"));
  kit.lightUp(first.words, 0.78);

  kit.topbar();
  var menu = kit.navigation("home");

  function arrive() {
    first.node.classList.add("is-in");
  }
  if (plays)
    opening(
      function () {
        return first.room.getBoundingClientRect();
      },
      function () {
        return portrait.complete && portrait.naturalWidth > 0;
      },
      arrive,
    );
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
