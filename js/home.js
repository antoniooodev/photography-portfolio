/*
 * The home page: who the photographer is, the projects and the contacts.
 *
 * One gesture runs through it, the camera that draws back. The black screen
 * on which the signature writes itself closes into the portrait; every
 * project starts inside a photo and ends with it whole, next to others. At
 * the end a lens goes over the page and brings the last words into focus.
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
  var say = kit.say;
  var still = !kit.motion;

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
    // what he does, on the screen from the first moment
    var role = el(
      "p",
      { class: "night__role", "aria-label": site.role },
      site.role.split(" & ").map(function (part, i) {
        return el("span", { class: "night__line", "aria-hidden": "true" }, [
          el("span", { text: (i ? "& " : "") + part }),
        ]);
      }),
    );
    var night = el("div", { class: "night" }, [
      el("div", { class: "night__title" }, [sign, role]),
      credit,
    ]);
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
      el("p", { class: "info__role" }, [
        el("span", { class: "info__part" }, [el("span", { text: site.role })]),
        el("span", { class: "status mono", text: about.availability }),
      ]),
      el("div", { class: "info__columns" }, [
        room,
        el("div", { class: "info__story" }, [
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

  // One scene for each project. It stays while its main photo, as large as
  // the screen, does what is its own (`effect`, below); then the camera
  // draws back until the photo is whole, next to others of the same project
  // (in one line on wide screens, above them on upright ones), and the title
  // comes in under them. The photos and the title lead to the project page.
  //
  //   open    the photo starts from a detail and opens to the rest
  //   colour  it starts in black and white, and the colour sweeps over it
  //           (two versions of the same shot)
  //   burst   other shots go by, one over the other, before it (on upright
  //           screens, or everywhere if the entry says `whole`, nothing is
  //           cut: each is whole, as large as the screen allows)
  //   light   it is in the dark, and a light goes over it
  //   travel  the camera goes along the photos up to the main one; on
  //           upright screens, from one side of it to the other
  var LEAD = { open: 0.32, colour: 0.32, burst: 0.56, light: 0.36, travel: 0.42 }; // part of the scene

  function work(entry) {
    var project = site.projects.find(function (p) {
      return p.slug === entry.project;
    });
    if (!project) return null;
    var cat = kit.category(project.category);
    var lead = LEAD[entry.effect];
    var cover = null;

    // A photo of the scene. `set(x)` moves its effect, from 0 to 1.
    function frame(src) {
      function picture(name) {
        return kit.picture(
          "images/" + project.slug + "/" + name,
          "",
          project.images.find(function (i) {
            return i.src === name;
          }),
        );
      }
      var image = project.images.find(function (i) {
        return i.src === src;
      });
      var img = picture(src);
      var before = entry.before && entry.before[src]; // in black and white
      var others = (entry.shots && entry.shots[src]) || [];
      var layers = others.map(picture).concat(img);
      var grey = before ? picture(before) : null;
      var node = el(
        "div",
        { class: "work__photo" },
        layers.concat(grey || []),
      );
      // it loads the copy that fits the size it is given in measure()
      layers.concat(grey || []).forEach(function (one) {
        one.addEventListener("photo:load", function () {
          if (one.room) one.sizes = one.room;
        });
      });

      var now = null;
      var whole = false;
      // `keep`: the photos are never cut, neither by the screen nor by one
      // another. Each takes the place of the one before in a moment (CSS).
      function set(x, keep) {
        if (x === now && keep === whole) return;
        if (keep !== whole) {
          whole = keep;
          node.classList.toggle("is-stack", keep);
          layers.forEach(function (layer) {
            layer.style.visibility = layer.style.clipPath = "";
            layer.style.transform = "";
          });
        }
        now = x;
        if (keep) {
          var last = Math.min(Math.floor(x * layers.length), layers.length - 1);
          layers.forEach(function (layer, i) {
            layer.classList.toggle("is-on", i <= last);
          });
          return;
        }
        if (grey) {
          grey.style.clipPath =
            "inset(0 0 0 " + (soft(x) * 100).toFixed(3) + "%)";
          grey.style.visibility = x < 1 ? "visible" : "hidden";
        }
        if (others.length) {
          // each comes up from below and pushes the one before it
          var at = x * others.length;
          layers.forEach(function (layer, i) {
            var here = i ? soft((at - i + 0.62) / 0.58) : 1;
            var next =
              i < others.length ? soft((at - i - 1 + 0.62) / 0.58) : 0;
            layer.style.visibility =
              here > 0 && next < 1 ? "visible" : "hidden";
            layer.style.clipPath =
              here < 1 ? "inset(" + ((1 - here) * 100).toFixed(3) + "% 0 0 0)" : "";
            layer.style.transform =
              next > 0 ? "translateY(" + (next * -9).toFixed(3) + "%)" : "";
          });
        }
      }
      return {
        src: src,
        node: node,
        img: img,
        others: layers.slice(0, -1),
        images: layers.concat(grey || []),
        ratio: image.w / image.h,
        plain: !grey && !others.length,
        set: set,
      };
    }
    var all = entry.wide.photos
      .concat(
        entry.upright.photos.filter(function (src) {
          return entry.wide.photos.indexOf(src) < 0;
        }),
      )
      .map(frame);
    var frames = []; // the ones in the present layout
    var dark =
      entry.effect === "light" ? el("div", { class: "work__dark" }) : null;
    var row = el(
      "a",
      { class: "work__row", tabindex: "-1", "aria-hidden": "true" },
      all.map(function (f) {
        return f.node;
      }),
    );
    var lens = el("div", { class: "work__lens" }, [row]);
    var title = el("h2", { class: "work__title" }, [
      el("span", { text: project.title }),
    ]);
    var foot = el("a", { class: "work__foot" }, [
      title,
      el("span", { class: "work__side" }, [
        el("span", {
          class: "work__meta mono",
          text: [
            cat && cat.title,
            project.year,
            say("{} photos", project.images.length),
          ]
            .filter(Boolean)
            .join(" — "),
        }),
        el("span", { class: "work__go" }, [say("View project"), kit.arrow()]),
      ]),
    ]);
    var scene = el("div", { class: "work__scene" }, [lens, foot]);
    var node = el("article", { class: "work work--" + entry.effect }, [scene]);

    // the main photo grows into the opening of the project page
    [row, foot].forEach(function (link) {
      link.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        cover.node.style.viewTransitionName = "project-cover";
        kit.navigate(link.href);
      });
    });
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) cover.node.style.viewTransitionName = "";
    });

    // Where everything is at the end, and how much closer the camera starts.
    // The row is laid out as large as it is at the start and only ever made
    // smaller, so the photos stay sharp.
    var plan = null;
    var stack = false; // the photos of a burst, each one whole
    var size = "";
    function measure() {
      var W = scene.clientWidth;
      var H = scene.clientHeight;
      var key = W + "x" + H + "x" + foot.offsetHeight;
      if (key === size) return;
      var upright = W < H;
      var small = W < 760;
      var shape = upright ? entry.upright : entry.wide;
      var edge = small ? 16 : 24;
      var gap = small ? 6 : 12;
      frames = shape.photos.map(function (src) {
        return all.find(function (f) {
          return f.src === src;
        });
      });
      all.forEach(function (f) {
        f.node.style.display = frames.indexOf(f) < 0 ? "none" : "block";
      });
      cover = frames.find(function (f) {
        return f.src === shape.cover;
      });
      // the project page opens on the photo seen here
      row.href = foot.href = kit.projectHref(project, cover.src);
      var lines = upright ? [frames.slice(0, 1), frames.slice(1)] : [frames];
      var ratios = lines.map(function (line) {
        return line.reduce(function (sum, f) {
          return sum + f.ratio;
        }, 0);
      });

      // as wide as the page, or as high as the room above the title
      foot.style.left = foot.style.right = title.style.fontSize = "";
      var free = W - edge * 2;
      var wide = free;
      var under = 0; // the lower side of the photos
      for (var pass = 0; pass < 2; pass++) {
        under = foot.offsetTop - (small ? 16 : 22);
        var room = under - edge - gap * (lines.length - 1);
        var slope = 0;
        lines.forEach(function (line, i) {
          slope += 1 / ratios[i];
          room += (gap * (line.length - 1)) / ratios[i];
        });
        wide = Math.min(free, room / slope);
        if (!upright) break;
        // the title starts where the photos do, and is no longer than them
        foot.style.left = foot.style.right = (W - wide) / 2 + "px";
        title.style.fontSize = "";
        var long = (title.firstChild.offsetWidth * 1.03) / wide;
        if (long > 1)
          title.style.fontSize =
            parseFloat(window.getComputedStyle(title).fontSize) / long + "px";
      }
      if (!upright) {
        // on low screens the photos are small: they stay close, in the middle
        var least = room * ratios[0];
        var few = Math.max(frames.length - 1, 1);
        if ((free - Math.min(least, free)) / few > 64) {
          wide = free = Math.min(least + gap * few, free);
          edge = (W - free) / 2;
          foot.style.left = foot.style.right = edge + "px";
        }
      }
      size = W + "x" + H + "x" + foot.offsetHeight;

      var y = 0;
      lines.forEach(function (line, i) {
        var h = (wide - gap * (line.length - 1)) / ratios[i];
        // in one line they reach both sides: what is left goes between them
        var between = upright
          ? gap
          : (free - h * ratios[i]) / Math.max(line.length - 1, 1);
        var x = 0;
        line.forEach(function (f) {
          f.at = { x: x, y: y, w: f.ratio * h, h: h };
          x += f.ratio * h + between;
        });
        y += h + (i < lines.length - 1 ? gap : 0);
      });
      var high = y;
      // where there is room to spare the scene moves up, towards the middle
      var lift = Math.max(under - high - H * (upright ? 0.08 : 0.17), 0) / 2;
      foot.style.transform = "translateY(" + -lift.toFixed(1) + "px)";

      var at = cover.at;
      stack = (upright || entry.whole) && entry.effect === "burst";
      // (what is seen of the scene while the bars of a phone are there)
      var seen = foot.offsetTop + foot.offsetHeight + (small ? 16 : 22);
      var s = stack
        ? Math.max(Math.min(W / at.w, (seen - edge * 2) / at.h), 1.002)
        : Math.max(W / at.w, H / at.h) * 1.002;
      var focus = (shape.focus || "50% 50%").split(" ").map(parseFloat);
      // the point to look at in the middle, without leaving the photo
      var left = clamp(W / 2 - (at.w * s * focus[0]) / 100, W - at.w * s, 0);
      var top = clamp(H / 2 - (at.h * s * focus[1]) / 100, H - at.h * s, 0);
      if (stack) {
        left = (W - at.w * s) / 2;
        top = (seen - at.h * s) / 2;
      }
      // where the camera starts from, when it goes along the photos
      var travel = 0;
      if (entry.effect === "travel") {
        var first = frames[0].at;
        travel = upright
          ? W - at.w * s - left // the far side of the cover
          : W / 2 - (first.x + first.w / 2) * s - (left - at.x * s);
      }
      // the detail an opening starts from: left, top, width and height, in
      // hundredths of the photo
      var from = (shape.from || "0 0 100 100").split(" ").map(Number);
      plan = {
        s: s,
        x1: upright ? (W - wide) / 2 : edge,
        y1: under - high - lift,
        x0: left - at.x * s,
        y0: top - at.y * s,
        travel: travel,
        // the detail on the screen: distances from its four sides
        window: [
          top + (at.h * s * from[1]) / 100,
          W - left - (at.w * s * (from[0] + from[2])) / 100,
          H - top - (at.h * s * (from[1] + from[3])) / 100,
          left + (at.w * s * from[0]) / 100,
        ],
      };
      row.style.width = (upright ? wide : free) * s + "px";
      row.style.height = high * s + "px";
      frames.forEach(function (f) {
        ["left", "top", "width", "height"].forEach(function (side, i) {
          f.node.style[side] = [f.at.x, f.at.y, f.at.w, f.at.h][i] * s + "px";
        });
        // The main photo is seen as large as the screen: the full-size file.
        // On phones the shots that only go by are lighter.
        var dense = window.devicePixelRatio || 1;
        f.images.forEach(function (one) {
          one.room =
            f !== cover && entry.effect !== "travel"
              ? Math.ceil(f.at.w) + "px"
              : small && f.others.indexOf(one) >= 0
                ? Math.floor(1280 / dense) + "px"
                : "2400px";
          if (one.getAttribute("srcset")) one.sizes = one.room;
        });
        f.img.style.transformOrigin = "";
        f.img.style.transform = "";
        f.node.style.opacity = "";
      });
      if (dark) cover.node.appendChild(dark);
      cover.img.style.transformOrigin =
        from[0] + from[2] / 2 + "% " + (from[1] + from[3] / 2) + "%";
      lens.style.clipPath = "";
    }

    function inset(sides, x) {
      return x > 0.999
        ? "none"
        : "inset(" +
            sides
              .map(function (v) {
                return Math.max(v * (1 - x), 0).toFixed(2) + "px";
              })
              .join(" ") +
            ")";
    }

    var gone = null;
    function draw(dt) {
      measure();
      var at = node.getBoundingClientRect();
      var length = at.height - scene.clientHeight;
      var want = still ? 1 : clamp(-at.top / length, 0, 1);
      gone = gone === null || still ? want : ease(gone, want, 9, dt);
      if (Math.abs(gone - want) < 0.0003) gone = want;

      // first the photo, then the camera
      var a = clamp((gone - 0.02) / lead, 0, 1);
      var b = clamp((gone - lead - 0.04) / (0.9 - lead - 0.04), 0, 1);
      var s = Math.pow(plan.s, 1 - soft(b));
      var t = (s - 1) / (plan.s - 1);
      row.style.transform =
        "translate(" +
        (mix(plan.x1, plan.x0, t) + plan.travel * (1 - soft(a))).toFixed(2) +
        "px, " +
        mix(plan.y1, plan.y0, t).toFixed(2) +
        "px) scale(" +
        (s / plan.s).toFixed(5) +
        ")";
      frames.forEach(function (f, i) {
        // the others, as the camera uncovers them
        var side = clamp((b - 0.2 - i * 0.12) / 0.5, 0, 1);
        if (stack) {
          f.set(f === cover ? a : 1, true);
          // the screen is not full: they come in with the camera
          if (f !== cover) f.node.style.opacity = soft((b - 0.15) / 0.5);
        } else f.set(f === cover ? a : side, false);
        if (f.plain && f !== cover && entry.effect !== "travel")
          f.img.style.transform =
            "scale(" + (1.2 - 0.2 * soft(b)).toFixed(4) + ")";
      });
      if (entry.effect === "open") {
        var e = soft(a);
        lens.style.clipPath = inset(plan.window, e);
        cover.img.style.transform =
          "scale(" + (1.1 - 0.1 * e).toFixed(4) + ")";
      }
      if (dark) {
        // from the right end of the shade, all dark, to its clear left end
        dark.style.transform =
          "translateX(" + (-66 * (1 - soft(a))).toFixed(3) + "%)";
        dark.style.visibility = a < 1 ? "visible" : "hidden";
      }
      node.classList.toggle("is-whole", b > 0.82);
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
        { class: "works", "aria-label": say("Projects") },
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

  // The business card: black, signed on one side; on the other the number,
  // which can be called or saved among the contacts. It comes up signed and
  // turns over; then it is turned by hand, with the mouse or a finger, and
  // settles on the nearest side. A click on the paper turns it too.
  function businessCard() {
    var c = site.info.contact;
    var parts = site.name.split(" ");
    var number = site.phone.replace(/[^+\d]/g, "");
    var save = el("button", { type: "button", class: "card__save" }, [
      say("Save contact"),
      el("span", { class: "card__plus", "aria-hidden": "true" }),
    ]);
    save.addEventListener("click", function () {
      var last = parts.slice(1).join(" ");
      var file = new Blob(
        [
          [
            "BEGIN:VCARD",
            "VERSION:3.0",
            "N:" + last + ";" + parts[0] + ";;;",
            "FN:" + site.name,
            "TITLE:" + site.role,
            "TEL;TYPE=CELL:" + number,
            "EMAIL:" + site.email,
            "URL:" + site.instagram.url,
            "END:VCARD",
            "",
          ].join("\r\n"),
        ],
        { type: "text/vcard" },
      );
      var url = URL.createObjectURL(file);
      var link = el("a", {
        href: url,
        download: site.name.toLowerCase().replace(/\s+/g, "-") + ".vcf",
      });
      document.body.appendChild(link);
      link.click();
      link.remove();
      setTimeout(function () {
        URL.revokeObjectURL(url);
      }, 10000);
    });
    var back = el("div", { class: "card__face card__back" }, [
      el("p", { class: "card__line mono" }, [
        el("span", { text: site.name }),
        el("span", { text: site.role }),
      ]),
      el("a", {
        class: "card__number",
        href: "tel:" + number,
        text: site.phone,
        "aria-label": say("Call {}", site.phone),
      }),
      el("p", { class: "card__line mono" }, [
        el("span", { text: c.note }),
        save,
      ]),
    ]);
    var body = el("div", { class: "card__body" }, [
      el("div", { class: "card__face card__front", "aria-hidden": "true" }, [
        el("div", { class: "card__sign" }, [word(0), word(1)]),
      ]),
      back,
    ]);
    var node = el("div", { class: "card" }, [body]);

    var ready = false; // it has come up and turned over by itself
    var timer = 0;
    var angle = -12; // 0 the signature, 180 the number, and so on
    var goal = 180;
    var coming = null; // the seconds since it began to turn over by itself
    var speed = 0; // degrees a second
    var lean = { x: 18, y: 0 };
    var want = { x: 0, y: 0 };
    var hold = null;
    var moved = false; // the click that ends a turn does nothing
    var id = 0;
    var last = 0;

    function signed() {
      return Math.cos((angle * Math.PI) / 180) > 0;
    }
    // (browsers do not agree on hiding the back of what is turned: one side
    // at a time is on the page)
    function show() {
      node.classList.toggle("is-signed", signed());
      node.style.setProperty("--turn", (angle + lean.y).toFixed(2) + "deg");
      node.style.setProperty("--lean", lean.x.toFixed(2) + "deg");
      if (card.turned) card.turned();
    }
    function tick(now) {
      var dt = clamp((now - last) / 1000, 0.001, 0.04);
      last = now;
      if (coming !== null) {
        coming += dt;
        var x = soft(coming / 1.25);
        angle = mix(-12, 180, x);
        lean.x = mix(18, 0, x);
        if (coming >= 1.25) {
          coming = null;
          ready = true;
        }
        id = requestAnimationFrame(tick);
        return show();
      }
      if (!hold) {
        speed += ((goal - angle) * 70 - speed * 13) * dt;
        angle += speed * dt;
      }
      lean.x = ease(lean.x, want.x, 9, dt);
      lean.y = ease(lean.y, want.y, 9, dt);
      var rest =
        !hold &&
        Math.abs(goal - angle) < 0.05 &&
        Math.abs(speed) < 1 &&
        Math.abs(want.x - lean.x) + Math.abs(want.y - lean.y) < 0.02;
      if (rest) {
        angle = goal;
        lean.x = want.x;
        lean.y = want.y;
        speed = 0;
      }
      id = rest ? 0 : requestAnimationFrame(tick);
      show();
    }
    function run() {
      if (!ready) return;
      if (still && !hold) {
        // no movement of its own
        angle = goal;
        lean.x = lean.y = speed = 0;
        return show();
      }
      if (id) return;
      last = performance.now();
      id = requestAnimationFrame(tick);
    }
    // to the side nearest to where it is going
    function settle(way) {
      goal = Math.round((angle + way) / 180) * 180;
      want.x = want.y = 0;
      run();
    }

    node.addEventListener("dragstart", function (e) {
      e.preventDefault();
    });
    node.addEventListener("pointerdown", function (e) {
      moved = false;
      if (!ready || e.button || hold) return;
      hold = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        from: angle,
        at: e.clientX,
        time: e.timeStamp,
        on: false,
      };
    });
    node.addEventListener("pointermove", function (e) {
      if (!ready) return;
      if (!hold) {
        if (e.pointerType !== "mouse" || still) return;
        // it leans towards the mouse
        var r = node.getBoundingClientRect();
        want.x = -((e.clientY - r.top) / r.height - 0.5) * 12;
        want.y = ((e.clientX - r.left) / r.width - 0.5) * 14;
        return run();
      }
      if (e.pointerId !== hold.id) return;
      var x = e.clientX - hold.x;
      if (!hold.on) {
        if (Math.abs(x) < 6) return;
        hold.on = moved = true;
        hold.x = e.clientX;
        hold.from = angle;
        x = speed = 0;
        node.setPointerCapture(e.pointerId);
        node.classList.add("is-held");
      }
      // the width of the card is half a turn
      angle = hold.from + (x / node.offsetWidth) * 180;
      want.x = clamp((hold.y - e.clientY) * 0.12, -16, 16);
      want.y = 0;
      var lasts = Math.max((e.timeStamp - hold.time) / 1000, 0.004);
      speed = mix(
        speed,
        (((e.clientX - hold.at) / node.offsetWidth) * 180) / lasts,
        0.4,
      );
      hold.at = e.clientX;
      hold.time = e.timeStamp;
      run();
    });
    function drop(e) {
      if (!hold || e.pointerId !== hold.id) return;
      var on = hold.on;
      if (e.timeStamp - hold.time > 90) speed = 0;
      speed = clamp(speed, -1400, 1400);
      hold = null;
      node.classList.remove("is-held");
      if (on) settle(clamp(speed * 0.16, -170, 170));
    }
    // (outside too: the mouse may leave the card before it is held)
    window.addEventListener("pointerup", drop);
    window.addEventListener("pointercancel", drop);
    node.addEventListener("pointerleave", function () {
      want.x = want.y = 0;
      run();
    });
    node.addEventListener(
      "click",
      function (e) {
        if (moved) {
          e.preventDefault();
          e.stopPropagation();
          moved = false;
          return;
        }
        if (!ready || e.target.closest("a, button")) return;
        var r = node.getBoundingClientRect();
        goal += e.clientX < r.left + r.width / 2 ? -180 : 180;
        run();
      },
      true,
    );
    // from the keyboard the number is always in sight
    back.addEventListener("focusin", function () {
      if (hold || !signed()) return;
      if (ready) return settle(180);
      over();
    });
    // turned over at once
    function over() {
      clearTimeout(timer);
      coming = null;
      ready = true;
      angle = goal = 180;
      speed = lean.x = lean.y = 0;
      show();
    }

    var card = {
      node: node,
      back: back,
      turned: null, // called while it turns
      angle: function () {
        return angle;
      },
      // the contacts are on the page, or no longer
      lit: function (on) {
        clearTimeout(timer);
        if (!on) {
          ready = false;
          cancelAnimationFrame(id);
          id = 0;
          hold = coming = null;
          node.classList.remove("is-held");
          // once it has gone
          timer = setTimeout(function () {
            angle = -12;
            goal = 180;
            lean.x = 18;
            speed = lean.y = want.x = want.y = 0;
            show();
          }, 420);
          return;
        }
        if (still || ready) return over();
        // the time to read the signature
        timer = setTimeout(function () {
          coming = 0;
          last = performance.now();
          id = requestAnimationFrame(tick);
        }, 1050);
      },
    };
    show();
    return card;
  }

  // A sentence on the work, out of focus, and a lens of glass that goes over
  // it: under the lens the words are sharp, and once it has passed they stay
  // so. Then come the contacts. The lens follows the mouse; on touch screens
  // a finger drags it, or calls it with a tap. The glass is in js/lens.js.
  // On phones one thing at a time: once read, the sentence leaves the screen
  // to the card and the links.
  function contacts() {
    var c = site.info.contact;
    var phone = window.matchMedia(
      "(max-width: 759px) and (max-aspect-ratio: 1/1)",
    );
    function alone() {
      return phone.matches && !still;
    }

    var words = c.lead.split(" ").map(function (text) {
      return el("span", { class: "focus__word", text: text });
    });
    var lead = el("p", { class: "focus__lead" });
    words.forEach(function (node, i) {
      if (i) lead.appendChild(document.createTextNode(" "));
      lead.appendChild(node);
    });
    var icon = kit.instagram();
    var card = businessCard();
    var follow = el(
      "a",
      {
        class: "focus__instagram",
        href: site.instagram.url,
        target: "_blank",
        rel: "noopener",
        "aria-label": "Instagram, " + site.instagram.handle,
      },
      [icon, el("span", { text: site.instagram.handle })],
    );
    var mail = el("a", {
      class: "focus__mail",
      href: "mailto:" + site.email,
    });
    var letter = svg(
      "svg",
      { class: "instagram", viewBox: "0 0 24 24", "aria-hidden": "true" },
      [
        svg("rect", { x: 1.5, y: 4, width: 21, height: 16, rx: 3.5 }),
        svg("path", { d: "M2.6 6.4 12 13.2l9.4-6.8" }),
      ],
    );
    mail.appendChild(letter);
    mail.appendChild(el("span", { text: site.email }));
    var details = el("div", { class: "focus__details" }, [
      el("div", { class: "focus__links" }, [follow, mail]),
      card.node,
    ]);
    var scene = el("div", { class: "focus__scene" }, [lead, details]);
    var node = el(
      "section",
      {
        class: "focus",
        id: "contact",
        tabindex: "-1",
        "aria-labelledby": "end-title",
      },
      [
        el("h2", { class: "visually-hidden", id: "end-title", text: say("Contact") }),
        scene,
      ],
    );

    // Where something is in the scene, whatever way it is turned.
    function place(n) {
      var x = 0;
      var y = 0;
      for (var p = n; p && p !== scene; p = p.offsetParent) {
        x += p.offsetLeft;
        y += p.offsetTop;
      }
      return { x: x, y: y, w: n.offsetWidth, h: n.offsetHeight };
    }

    // What the lens finds under it: the same words, in the same places.
    function paint(ctx, W, H) {
      var origin = scene.getBoundingClientRect();
      ctx.fillStyle = window.getComputedStyle(scene).backgroundColor;
      ctx.fillRect(0, 0, W, H);
      ctx.textBaseline = "alphabetic";
      function ink(n) {
        var style = window.getComputedStyle(n);
        ctx.font =
          style.fontStyle +
          " " +
          style.fontWeight +
          " " +
          style.fontSize +
          " " +
          style.fontFamily;
        ctx.fillStyle = style.color;
        return style;
      }
      function shown(text, style) {
        return style.textTransform === "uppercase" ? text.toUpperCase() : text;
      }
      var range = document.createRange();
      // on phones, either the sentence or the contacts
      var lit = node.classList.contains("is-lit");
      var first = !alone() || !lit;
      var second = !alone() || lit;
      // (the sentence may be on its way)
      var off =
        lead.getBoundingClientRect().top - origin.top - place(lead).y;
      var walk = document.createTreeWalker(scene, NodeFilter.SHOW_TEXT);
      while (walk.nextNode()) {
        var text = walk.currentNode;
        if (!text.data.trim() || card.node.contains(text)) continue;
        var mine = lead.contains(text);
        if (mine ? !first : !second) continue;
        var style = ink(text.parentNode);
        var rise = ctx.measureText("x").fontBoundingBoxAscent;
        for (var i = 0; i < text.data.length; i++) {
          if (!text.data[i].trim()) continue;
          range.setStart(text, i);
          range.setEnd(text, i + 1);
          var r = range.getBoundingClientRect();
          ctx.fillText(
            shown(text.data[i], style),
            r.left - origin.left,
            r.top - origin.top + rise - (mine ? off : 0),
          );
        }
      }
      if (!second) return;
      [icon, letter].forEach(function (drawing) {
        var at = drawing.getBoundingClientRect();
        if (!at.width) return;
        var look = window.getComputedStyle(drawing);
        ctx.save();
        ctx.translate(at.left - origin.left, at.top - origin.top);
        ctx.scale(at.width / 24, at.height / 24);
        ctx.strokeStyle = ctx.fillStyle = look.color;
        ctx.lineWidth = parseFloat(look.strokeWidth) || 1;
        drawing.querySelectorAll("rect, circle, path").forEach(function (shape) {
          function n(name) {
            return parseFloat(shape.getAttribute(name)) || 0;
          }
          var line = new Path2D(shape.getAttribute("d") || "");
          if (shape.tagName === "rect")
            line.roundRect(n("x"), n("y"), n("width"), n("height"), n("rx"));
          else if (shape.tagName === "circle")
            line.arc(n("cx"), n("cy"), n("r"), 0, 7);
          if (window.getComputedStyle(shape).fill === "none") ctx.stroke(line);
          else ctx.fill(line);
        });
        ctx.restore();
      });
      // the card, on the side it shows and as narrow as it looks
      var box = place(card.node);
      var side = Math.cos((card.angle() * Math.PI) / 180);
      ctx.save();
      ctx.translate(box.x + box.w / 2, 0);
      ctx.scale(Math.max(Math.abs(side), 0.004), 1);
      ctx.translate(-box.x - box.w / 2, 0);
      ctx.fillStyle = window.getComputedStyle(card.back).backgroundColor;
      ctx.fillRect(box.x, box.y, box.w, box.h);
      if (side > 0) {
        // the signature
        ctx.fillStyle = window.getComputedStyle(card.back).color;
        var signs = card.node.querySelectorAll(".sign");
        var total = 0;
        signature.words.forEach(function (w) {
          total += w.box[2];
        });
        var unit =
          parseFloat(window.getComputedStyle(signs[0]).width) /
          signature.words[0].box[2];
        var x = box.x + (box.w - total * unit) / 2;
        signature.words.forEach(function (w) {
          ctx.save();
          ctx.translate(x, box.y + box.h / 2);
          ctx.scale(unit, unit);
          ctx.translate(-w.box[0], -w.box[1] - w.box[3] / 2);
          w.letters.forEach(function (one) {
            ctx.save();
            ctx.translate(one[1], 0);
            ctx.fill(new Path2D(signature.letters[one[0]].shape));
            ctx.restore();
          });
          ctx.restore();
          x += w.box[2] * unit;
        });
      } else
        card.back.querySelectorAll("span, a, button").forEach(function (n) {
          var first = n.firstChild;
          if (!first || first.nodeType !== 3 || !n.offsetWidth) return;
          var look = ink(n);
          if ("letterSpacing" in ctx) ctx.letterSpacing = look.letterSpacing;
          var b = place(n);
          var m = ctx.measureText("x");
          ctx.fillText(
            shown(first.data, look),
            b.x + parseFloat(look.paddingLeft),
            b.y +
              b.h / 2 +
              (m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2,
          );
        });
      ctx.restore();
      if ("letterSpacing" in ctx) ctx.letterSpacing = "0px";
    }

    var glass = window.createLens ? window.createLens(scene, paint) : null;
    // on touch screens, what the finger takes hold of
    var grip = el("div", { class: "lens-grip", "aria-hidden": "true" });
    if (glass) {
      scene.appendChild(glass.node);
      scene.appendChild(grip);
      // the copy under the glass follows the card, when the glass is on it
      var painted = null;
      var when = 0;
      card.turned = function () {
        var angle = card.angle();
        if (angle === painted || !now) return;
        var stopped = angle % 180 === 0;
        var time = performance.now();
        if (!stopped) {
          var b = place(card.node);
          if (
            time - when < 30 ||
            now.x < b.x - R ||
            now.x > b.x + b.w + R ||
            now.y < b.y - R ||
            now.y > b.y + b.h + R
          )
            return;
        }
        painted = angle;
        when = time;
        glass.paint(!stopped);
      };
    }

    // The way of the lens: from beyond the right side, along the words, and
    // to its place. `stops` are points of the scene, in px.
    var stops = [];
    var W = 0;
    var H = 0;
    var R = 0;
    function fit(e) {
      // the bars of a phone come and go: nothing changes here
      if (
        e &&
        e.type === "resize" &&
        W === scene.clientWidth &&
        H === scene.clientHeight
      )
        return;
      W = scene.clientWidth;
      H = scene.clientHeight;
      if (!W || !H) return;
      var most = clamp(Math.min(W * 0.2, H * 0.185), 58, 210);
      var box = place(card.node);
      var rest;
      if (alone()) {
        // above the card, on the right
        R = clamp((box.y - 56) / 2 - 16, 40, most * 1.08);
        rest = { x: box.x + box.w - R - 4, y: (box.y + 40) / 2 };
      } else {
        rest = clearing(most);
        R = rest.r;
        if (R < Math.min(most * 0.8, 90)) {
          // nowhere to be alone: on a corner of the card
          var last = place(words[words.length - 1]);
          R = clamp(most * 0.86, 54, 110);
          rest = {
            x: Math.min(box.x + box.w - R * 0.6, W - R * 0.9),
            y: box.y + R - Math.min(box.y - last.y - last.h * 0.9, R * 0.7),
          };
        }
      }
      stops = words.map(function (n) {
        var b = place(n);
        return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
      });
      stops.unshift({ x: W + R * 1.6, y: stops[0].y - R * 0.6 });
      stops.push(rest);
      grip.style.width = grip.style.height = R * 2 + "px";
      parked = null;
      if (glass) glass.fit(R);
      if (still) draw(0, 0);
    }

    // Where the lens comes to rest: the widest empty place, the one most to
    // the right, then the lowest, if there are several. It is as large as
    // the place allows.
    function clearing(most) {
      var boxes = words.concat(follow, mail, card.node).map(function (n) {
        var b = place(n);
        // the letters leave the upper part of their line empty
        var air = words.indexOf(n) < 0 ? 0 : b.h * 0.14;
        return { left: b.x, right: b.x + b.w, top: b.y + air, bottom: b.y + b.h };
      });
      var best = { x: 0, y: 0, r: 0 };
      for (var x = W - 40; x > 40; x -= 10) {
        for (var y = H - 90; y > 40; y -= 10) {
          // (clear of the top bar and of the last line of the page)
          var free = Math.min(x, W - x, y - 56, H - 34 - y) - 14;
          for (var i = 0; i < boxes.length && free > best.r; i++) {
            var b = boxes[i];
            free = Math.min(
              free,
              Math.hypot(
                Math.max(b.left - x, 0, x - b.right),
                Math.max(b.top - y, 0, y - b.bottom),
              ),
            );
          }
          free = Math.min(free * 0.95, most);
          if (free > best.r + 3) best = { x: x, y: y, r: free };
        }
      }
      return best;
    }

    // a smooth curve through the stops
    function along(x) {
      var n = stops.length - 1;
      var i = Math.min(Math.floor(x * n), n - 1);
      var t = x * n - i;
      function at(k) {
        return stops[clamp(k, 0, n)];
      }
      function curve(k) {
        var a = at(i - 1)[k],
          b = at(i)[k],
          c1 = at(i + 1)[k],
          d = at(i + 2)[k];
        return (
          b +
          0.5 *
            t *
            (c1 - a + t * (2 * a - 5 * b + 4 * c1 - d + t * (3 * (b - c1) + d - a)))
        );
      }
      return { x: curve("x"), y: curve("y") };
    }

    var gone = null;
    var now = null; // where the lens is
    var mouse = null;
    var held = 0; // how much it follows the mouse, 0 to 1
    var parked = null; // where a finger has left it
    var drag = null;
    var push = { x: 0, y: 0 }; // its speed when let go, px a second
    function draw(dt, time) {
      if (!stops.length) return;
      var at = node.getBoundingClientRect();
      var early = H * 0.35;
      var want = clamp(
        (early - at.top) / (at.height - H + early - H * 0.1),
        0,
        1,
      );
      if (still) want = 1;
      gone = gone === null || still ? want : ease(gone, want, 7, dt);
      if (Math.abs(gone - want) < 0.0004) gone = want;

      var n = stops.length - 1;
      var x = clamp(gone / 0.86, 0, 1);
      var done = x > 0.86;
      if (alone()) {
        // it stops on the last word, for the time to read, and is out of the
        // way when the contacts take the place of the sentence
        done = gone > 0.76;
        x = done ? 1 : (clamp(gone / 0.6, 0, 1) * (n - 1)) / n;
      }
      words.forEach(function (one, i) {
        one.classList.toggle("is-sharp", x * n > i + 0.9);
      });
      if (done !== node.classList.contains("is-lit")) {
        node.classList.toggle("is-lit", done);
        card.lit(done);
        if (glass && alone()) glass.paint();
      }
      if (!glass) return;

      var way = along(x);
      // at rest it never lies quite still
      if (!still) {
        way.x += Math.sin(time * 0.5) * R * 0.07 * x;
        way.y += Math.cos(time * 0.37) * R * 0.06 * x;
      }
      if (!done && !drag) parked = null;
      if (parked) {
        if (!drag) {
          // it slides on a little, and comes back from the sides
          parked.x += push.x * dt;
          parked.y += push.y * dt;
          ["x", "y"].forEach(function (k) {
            push[k] *= Math.exp(-3.2 * dt);
            var end = k === "x" ? W : H;
            if (parked[k] < R * 0.7 || parked[k] > end - R * 0.7) {
              push[k] *= -0.45;
              parked[k] = clamp(parked[k], R * 0.7, end - R * 0.7);
            }
          });
        }
        way = { x: parked.x, y: parked.y };
      }
      held = clamp(held + (mouse && done ? dt : -dt) / 0.9, 0, 1);
      if (mouse && held) {
        way.x = mix(way.x, mouse.x, soft(held));
        way.y = mix(way.y, mouse.y, soft(held));
      }
      now = now || way;
      var speed = drag ? 26 : parked ? 9 : done && held ? 5 : done && alone() ? 7 : 12;
      now = still
        ? way
        : { x: ease(now.x, way.x, speed, dt), y: ease(now.y, way.y, speed, dt) };
      glass.move(now.x, now.y);
      grip.style.transform =
        "translate(" +
        (now.x - R).toFixed(1) +
        "px, " +
        (now.y - R).toFixed(1) +
        "px)";
    }

    function point(e) {
      var r = scene.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    }
    if (glass) {
      grip.addEventListener("pointerdown", function (e) {
        var p = point(e);
        now = now || p;
        drag = {
          id: e.pointerId,
          dx: now.x - p.x,
          dy: now.y - p.y,
          far: 0,
          from: p,
          last: p,
          time: e.timeStamp,
        };
        parked = { x: now.x, y: now.y };
        push = { x: 0, y: 0 };
        grip.setPointerCapture(e.pointerId);
      });
      grip.addEventListener("pointermove", function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var p = point(e);
        var lasts = Math.max((e.timeStamp - drag.time) / 1000, 0.004);
        push.x = mix(push.x, (p.x - drag.last.x) / lasts, 0.4);
        push.y = mix(push.y, (p.y - drag.last.y) / lasts, 0.4);
        drag.last = p;
        drag.time = e.timeStamp;
        drag.far = Math.max(
          drag.far,
          Math.hypot(p.x - drag.from.x, p.y - drag.from.y),
        );
        parked = { x: p.x + drag.dx, y: p.y + drag.dy };
        if (still) draw(0, 0);
      });
      var drop = function (e) {
        if (!drag || e.pointerId !== drag.id) return;
        var tap = drag.far < 7 && e.type === "pointerup";
        if (e.timeStamp - drag.time > 90) push = { x: 0, y: 0 };
        drag = null;
        if (!tap) return;
        // a tap goes through the glass, to the link under it
        push = { x: 0, y: 0 };
        grip.style.visibility = "hidden";
        var under = document.elementFromPoint(e.clientX, e.clientY);
        grip.style.visibility = "";
        var link = under && under.closest("a, button");
        if (link) link.click();
      };
      grip.addEventListener("pointerup", drop);
      grip.addEventListener("pointercancel", drop);
      // a tap elsewhere calls it there
      scene.addEventListener("click", function (e) {
        if (e.pointerType === "mouse" || !node.classList.contains("is-lit"))
          return;
        if (!window.matchMedia("(pointer: coarse)").matches) return;
        if (e.target.closest("a, button, .lens-grip, .card")) return;
        parked = point(e);
        push = { x: 0, y: 0 };
        if (still) draw(0, 0);
      });
    }
    if (!still) {
      scene.addEventListener("pointermove", function (e) {
        if (e.pointerType !== "mouse") return;
        // the card is for the hand: there the lens goes back to its place
        mouse = card.node.contains(e.target) ? null : point(e);
      });
      scene.addEventListener("pointerleave", function () {
        held = 0;
        mouse = null;
      });
      whileVisible(node, draw);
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
    say("Portrait of {}", site.name),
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
