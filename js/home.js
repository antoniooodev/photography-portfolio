/*
 * The home page: a signature that writes itself, who the photographer is,
 * the projects, every photo in one row, and the contacts.
 *
 * js/main.js calls it with the functions all pages share (`kit`). The texts
 * are in js/data.js; the signature is in js/signature.js; the outlines of
 * the projects and the row of photos are in js/home-data.js, made from the
 * photos by scripts/home.py. The looks are in css/home.css.
 */
window.renderHomePage = function (kit) {
  "use strict";

  var site = window.SITE;
  var data = window.HOME_DATA;
  var signature = window.SIGNATURE;
  var root = document.documentElement;
  var app = document.getElementById("app");
  var el = kit.el;
  var pad = kit.pad;
  var still = !kit.motion;
  var folder = "images/home/";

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

  function listen(node, names, fn) {
    names.split(" ").forEach(function (name) {
      node.addEventListener(name, fn, { passive: true });
    });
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

  // Text in which [word](category) links a word to that category.
  function linked(text) {
    var nodes = [];
    var rest = text.replace(
      /([^[]*)\[([^\]]+)\]\(([^)]+)\)/g,
      function (all, before, word, slug) {
        nodes.push(before);
        nodes.push(
          el("a", { class: "link", href: "work.html?c=" + slug, text: word }),
        );
        return "";
      },
    );
    nodes.push(rest);
    return nodes;
  }

  // "(02) Projects", the small label that opens every section.
  var numbered = 0;
  function label(title, id) {
    return el("h2", { class: "label mono", id: id }, [
      el("span", { class: "label__index", text: "(" + pad(++numbered) + ") " }),
      title,
    ]);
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
  function word(index, cls, start) {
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
        class: "sign sign--" + (index ? "last" : "first") + " " + cls,
        viewBox: w.box.join(" "),
        "aria-hidden": "true",
        focusable: "false",
      },
      (clips.length ? [svg("defs", {}, clips)] : []).concat(letters),
    );
    node.style.setProperty("--units", w.box[2]);
    return node;
  }

  /* ---------- first screen ---------- */

  var START = 0.55; // the pen touches the page
  var LIFT = 0.12; // between one word and the next
  var REST = 0.45; // the finished signature, before the dark closes

  function hero() {
    var info = site.info;
    var plays = kit.motion && root.classList.contains("has-opening");
    if (!plays) root.classList.remove("has-opening");

    var portrait = kit.picture(
      info.portrait.src,
      "Portrait of " + site.name,
      info.portrait,
      true,
    );
    var second = START + signature.words[0].seconds + LIFT;
    var night = el("div", { class: "hero__night" }, [
      el("div", { class: "hero__shot" }, [portrait]),
      word(0, "", plays ? START : undefined),
      word(1, "", plays ? second : undefined),
      plays && site.home.credit
        ? el("a", {
            class: "hero__credit mono",
            href: site.home.credit.url,
            target: "_blank",
            rel: "noopener",
            text: site.home.credit.label,
          })
        : null,
    ]);

    function go(href, text, count) {
      return el("a", { href: href }, [
        text,
        count ? el("span", { class: "mono", text: pad(count) }) : null,
      ]);
    }
    var node = el("header", { class: "hero" }, [
      el("h1", { class: "visually-hidden", text: site.name }),
      el("div", { class: "hero__side" }, [
        el("p", { class: "hero__intro" }, linked(site.home.intro)),
        el("nav", { class: "hero__links", "aria-label": "Sections" }, [
          go("work.html", "Overview", kit.photosIn().length),
          go("projects.html", "Projects", site.projects.length),
          go("#contact", "Contact"),
        ]),
      ]),
      word(1, "sign--ink"),
      night,
    ]);
    if (plays)
      opening(node, night, portrait, second + signature.words[1].seconds);
    return { node: node, shot: night.querySelector(".hero__shot") };
  }

  // The opening: on a black screen the signature writes itself; then the
  // dark draws back to the portrait, whose place it was, and the page is
  // there. A click, a tap, a key or a scroll hurries the pen.
  function opening(node, night, portrait, written) {
    var theme = document.querySelector('meta[name="theme-color"]');
    var timer = null;
    var closing = false;
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";

    function wait(seconds) {
      clearTimeout(timer);
      timer = setTimeout(close, seconds * 1000);
    }

    // The dark waits for the portrait, though not for long.
    var patience = performance.now() + (written + REST + 3) * 1000;
    function close() {
      if (closing) return;
      if (!portrait.complete || !portrait.naturalWidth)
        if (performance.now() < patience) return wait(0.1);
      closing = true;
      node.classList.add("is-opening");
      setTimeout(function () {
        root.classList.add("is-arriving");
        if (theme) theme.content = "#f7f6f2";
      }, 900);
      setTimeout(function () {
        root.classList.remove("has-opening", "is-arriving");
        node.classList.remove("is-writing", "is-opening");
        node.querySelectorAll(".hero__credit, .sign defs, .sign__pen").forEach(
          function (part) {
            part.remove();
          },
        );
        ["wheel", "touchmove"].forEach(function (name) {
          window.removeEventListener(name, hold, { capture: true });
        });
        window.removeEventListener("keydown", hurry);
        if ("scrollRestoration" in history) history.scrollRestoration = "auto";
      }, 2000);
    }

    var hurried = false;
    function hurry(e) {
      if (hurried || closing) return;
      if (e.target.closest && e.target.closest(".hero__credit")) return;
      if (e.key && /^(Tab|Shift|Control|Alt|Meta)$/.test(e.key)) return;
      hurried = true;
      var left = written - (performance.now() - began) / 1000;
      if (left > 0.3 && night.getAnimations)
        night.getAnimations({ subtree: true }).forEach(function (a) {
          if (a.animationName !== "credit") a.updatePlaybackRate(left / 0.45);
        });
      wait(left > 0.3 ? 0.6 : 0);
    }
    function hold(e) {
      if (e.cancelable) e.preventDefault();
      hurry(e);
    }

    var began = performance.now();
    kit.nextFrame(function () {
      began = performance.now();
      node.classList.add("is-writing");
      wait(written + REST);
      night.addEventListener("click", hurry);
      window.addEventListener("keydown", hurry);
      ["wheel", "touchmove"].forEach(function (name) {
        window.addEventListener(name, hold, { capture: true, passive: false });
      });
    });
  }

  /* ---------- projects ---------- */

  // A line of the pen crosses the page and becomes the outline of a photo.
  // The subject stands on the paper, without its sky, and the title behind
  // it; then the light comes in and brings the whole photo.
  //
  // On wide screens the three projects share one stage and one line; on
  // phones each has its own, one under the other.

  function scenes() {
    var list = site.home.projects
      .map(function (entry) {
        var project = site.projects.find(function (p) {
          return p.slug === entry.project;
        });
        if (!project) return null;
        var cat = kit.category(project.category);
        return {
          title: entry.title || project.title,
          href: "project.html?p=" + project.slug,
          meta: [project.location || (cat && cat.title), project.year]
            .filter(Boolean)
            .join(", "),
          wide: view(project, entry.wide),
          tall: view(project, entry.tall),
        };
      })
      .filter(Boolean);
    return [wideScenes(list), tallScenes(list)];
  }

  function view(project, name) {
    var path = project.slug + "/" + name;
    return {
      url: "images/" + path,
      image: project.images.find(function (image) {
        return image.src === name;
      }),
      outline: data.outlines[path],
    };
  }

  // The title, the photo in its light (with the title again, in the colour
  // it has on the photo) and the subject alone.
  function scene(project, side, n) {
    var v = project[side];
    var lines =
      side === "tall" && project.title.length > 10
        ? project.title.split(" ")
        : [project.title];
    function title() {
      return el("div", { class: "scene__title" }, [
        el(
          "span",
          {},
          lines.map(function (line) {
            return el("span", { text: line });
          }),
        ),
      ]);
    }
    var cut = el("div", { class: "scene__cut" }, [
      kit.picture(v.url, "", v.image),
    ]);
    cut.style.webkitMaskImage = cut.style.maskImage =
      "url(" + folder + v.outline.mask + ")";
    return el(
      "div",
      {
        class: "scene scene--" + (n + 1) + " is-" + side,
        "aria-hidden": "true",
      },
      [
        title(),
        el("div", { class: "scene__light" }, [
          el("div", { class: "scene__photo" }, [
            kit.picture(v.url, "", v.image),
            title(),
          ]),
        ]),
        cut,
      ],
    );
  }

  // The outline of a photo: points from its left side to its right, as
  // fractions of its width and height.
  function outlineOf(v) {
    var x = 0,
      y = 0;
    return v.outline.line.split(" ").map(function (step) {
      step = step.split(",");
      x += Number(step[0]);
      y += Number(step[1]);
      return [x / 2000, y / 2000];
    });
  }

  function trace(path, X, Y, from, to) {
    var d = "";
    for (var i = from; i < to; i++)
      d += (d ? "L" : "M") + X[i].toFixed(1) + " " + Y[i].toFixed(1);
    path.setAttribute("d", d);
  }

  // The light on a scene: a soft round that grows from x, y until, with
  // `p` at 1, the whole photo is there.
  function shine(node, p, x, y, reach) {
    var edge = reach * 0.3;
    var r = p * p * (reach * 1.12 + edge);
    node.style.visibility = p < 0.1 ? "hidden" : "visible";
    node.style.opacity = clamp((p - 0.1) * 7, 0, 1).toFixed(3);
    node.style.webkitMaskImage = node.style.maskImage =
      p < 0.985
        ? "radial-gradient(circle at " +
          x.toFixed(0) +
          "px " +
          y.toFixed(0) +
          "px, #000 " +
          Math.max(0, r - edge).toFixed(0) +
          "px, transparent " +
          r.toFixed(0) +
          "px)"
        : "none";
  }

  function wideScenes(projects) {
    var nodes = projects.map(function (p, n) {
      return scene(p, "wide", n);
    });
    // the outline, and the line before and after it
    var line = svg("path");
    var ends = [svg("path"), svg("path")];
    var hit = el("a", {
      class: "scenes__hit",
      tabindex: "-1",
      "aria-hidden": "true",
    });
    var stage = el(
      "div",
      { class: "scenes__stage" },
      nodes.concat([
        svg("svg", { class: "pen-line", "aria-hidden": "true" }, [
          line,
          ends[0],
          ends[1],
        ]),
        hit,
      ]),
    );
    var links = projects.map(function (p) {
      return el("a", { href: p.href }, [
        el("span", { text: p.title }),
        el("span", { text: p.meta }),
      ]);
    });
    var box = el("div", { class: "scenes" }, [
      stage,
      el("nav", { class: "scenes__nav mono", "aria-label": "Projects" }, links),
    ]);

    var photos = nodes.map(function (node) {
      return node.querySelector(".scene__photo");
    });
    var lights = nodes.map(function (node) {
      return node.querySelector(".scene__light");
    });
    var outlines = projects.map(function (p) {
      return outlineOf(p.wide);
    });
    var LEAD = 40; // points of the line on each side of the photo
    var count = outlines[0].length;
    var total = count + LEAD * 2;
    function points() {
      return new Float32Array(total);
    }
    // the line: where a change starts from, where it goes, where it is
    var fromX = points(),
      fromY = points(),
      toX = points(),
      toY = points(),
      X = points(),
      Y = points();

    var W = 0,
      H = 0;
    var current = 0;
    var written = 0; // 0 to 1 while the pen crosses the page, then 2
    var change = 9; // seconds since the last change
    var source = 0; // where on the page it started
    var age = 0; // seconds on this project
    var inside = false; // the pointer is on the stage
    var chosen = -1; // the name it is on
    var px = 0.5,
      py = 0.4;
    var lightX = 0,
      lightY = 0,
      shift = 0;
    var lit = projects.map(function () {
      return 0;
    });

    function aim(n) {
      var photo = photos[n];
      var o = outlines[n];
      var x = photo.offsetLeft,
        y = photo.offsetTop,
        w = photo.offsetWidth,
        h = photo.offsetHeight;
      for (var i = 0; i < LEAD; i++) {
        toX[i] = (x * i) / LEAD;
        toY[i] = y + o[0][1] * h;
        toX[LEAD + count + i] = x + w + ((W - x - w) * (i + 1)) / LEAD;
        toY[LEAD + count + i] = y + o[count - 1][1] * h;
      }
      for (i = 0; i < count; i++) {
        toX[LEAD + i] = x + o[i][0] * w;
        toY[LEAD + i] = y + o[i][1] * h;
      }
    }
    function put() {
      trace(line, X, Y, LEAD - 1, LEAD + count + 1);
      trace(ends[0], X, Y, 0, LEAD + 1);
      trace(ends[1], X, Y, LEAD + count - 1, total);
    }
    function mark() {
      nodes.forEach(function (node, n) {
        node.classList.toggle("is-on", n === current && written > 1);
      });
      links.forEach(function (link, n) {
        link.classList.toggle("is-lit", n === current);
      });
      hit.href = projects[current].href;
    }
    function go(n, x) {
      if (n === current) return;
      current = n;
      age = 0;
      change = 0;
      source = x;
      fromX.set(X);
      fromY.set(Y);
      aim(n);
      mark();
    }

    listen(stage, "pointermove", function (e) {
      if (e.pointerType === "touch") return;
      var r = stage.getBoundingClientRect();
      inside = true;
      px = (e.clientX - r.left) / r.width;
      py = (e.clientY - r.top) / r.height;
    });
    listen(stage, "pointerleave", function () {
      inside = false;
      age = Math.max(age, 4.6);
    });
    links.forEach(function (link, n) {
      function choose() {
        chosen = n;
        go(n, link.offsetLeft + 60);
      }
      listen(link, "pointerenter", function (e) {
        if (e.pointerType !== "touch") choose();
      });
      listen(link, "focus", function () {
        if (link.matches(":focus-visible")) choose();
      });
      listen(link, "pointerleave blur", function () {
        chosen = -1;
      });
    });
    mark();

    whileVisible(stage, function (dt) {
      var r = stage.getBoundingClientRect();
      if (!r.width) return;
      if (r.width !== W || r.height !== H) {
        W = r.width;
        H = r.height;
        aim(current);
        X.set(toX);
        Y.set(toY);
        change = 9;
        put();
      }

      // first the pen crosses the page, from the left edge to the right
      if (written < 2) {
        if (still) written = 2;
        else if (written || r.top + H * 0.45 < window.innerHeight)
          written += dt / 1.5;
        if (written > 1) {
          written = 2;
          age = 0;
          stage.classList.add("is-drawn");
          mark();
        }
        stage.style.setProperty("--pen", (soft(written) * 100).toFixed(2) + "%");
      }

      // then the line is like a string: a change starts under the pointer
      // and runs outwards
      if (change < 1.6) {
        change = still ? 9 : change + dt;
        for (var i = 0; i < total; i++) {
          var late = (Math.abs(toX[i] - source) / W) * 0.5;
          var u = 1 - Math.pow(1 - clamp((change - late) / 0.85, 0, 1), 4);
          X[i] = fromX[i] + (toX[i] - fromX[i]) * u;
          Y[i] = fromY[i] + (toY[i] - fromY[i]) * u;
        }
        put();
      }

      // left alone, it moves on by itself
      age += dt;
      if (!still && written > 1 && !inside && chosen < 0 && age > 7.4) {
        var next = (current + 1) % projects.length;
        go(next, W * (0.2 + 0.3 * next));
      }

      // the light comes in from the pointer
      var open = still
        ? inside
        : inside
          ? age > 0.7
          : chosen >= 0
            ? age > 1.5
            : age > 2.6 && age < 6.6;
      var goalX = inside ? px * W : W * 0.55;
      var goalY = inside ? py * H : H * 0.3;
      if (lit[current] < 0.02) {
        lightX = goalX;
        lightY = goalY;
      }
      lightX = ease(lightX, goalX, 5, dt);
      lightY = ease(lightY, goalY, 5, dt);
      lights.forEach(function (light, n) {
        var on = open && n === current;
        lit[n] = still
          ? Number(on)
          : Math.min(1, ease(lit[n], on ? 1.02 : 0, on ? 1.5 : 7, dt));
        shine(light, lit[n], lightX, lightY, Math.hypot(W, H));
      });
      line.style.opacity = (1 - soft(lit[current] * 1.25 - 0.2)).toFixed(3);

      // and the title leans a little away from it
      shift = ease(shift, inside && !still ? (px - 0.5) * -26 : 0, 4, dt);
      stage.style.setProperty("--shift", shift.toFixed(1) + "px");
    });
    return box;
  }

  // Phones: the line is drawn as the page scrolls, and the light comes in
  // while the photo is in the middle of the screen.
  function tallScenes(projects) {
    return el(
      "div",
      { class: "scenes-tall" },
      projects.map(function (project, n) {
        var node = scene(project, "tall", n);
        var line = svg("path", { pathLength: 1 });
        node.appendChild(
          svg("svg", { class: "pen-line", "aria-hidden": "true" }, [line]),
        );
        var link = el("a", { class: "scenes-tall__item", href: project.href }, [
          node,
          el("span", { class: "scenes-tall__caption mono" }, [
            el("span", { text: project.title }),
            el("span", { text: project.meta }),
          ]),
        ]);

        var photo = node.querySelector(".scene__photo");
        var light = node.querySelector(".scene__light");
        var outline = outlineOf(project.tall);
        var W = 0;
        var drawn = 0;
        var lit = 0;
        whileVisible(node, function (dt) {
          var r = node.getBoundingClientRect();
          var vh = window.innerHeight;
          if (!r.width) return;
          if (r.width !== W) {
            W = r.width;
            var top = photo.offsetTop,
              h = photo.offsetHeight;
            var X = outline.map(function (p) {
              return p[0] * W;
            });
            var Y = outline.map(function (p) {
              return top + p[1] * h;
            });
            trace(line, X, Y, 0, outline.length);
          }
          var seen = clamp((vh - (r.top + r.height * 0.3)) / (vh * 0.42), 0, 1);
          var away = Math.abs(r.top + r.height * 0.56 - vh / 2) / vh;
          var open = away < 0.22;
          drawn = still ? 1 : ease(drawn, seen, 9, dt);
          lit = still
            ? Number(open)
            : Math.min(
                1,
                ease(lit, open && drawn > 0.9 ? 1.02 : 0, open ? 1.9 : 5, dt),
              );
          line.style.strokeDashoffset = (1 - drawn).toFixed(4);
          line.style.opacity = (1 - soft(lit * 1.25 - 0.2)).toFixed(3);
          node.classList.toggle("is-on", drawn > 0.72);
          shine(light, lit, W / 2, r.height * 0.4, Math.hypot(W, r.height));
        });
        return link;
      }),
    );
  }

  /* ---------- overview ---------- */

  // Every photo in one row, by category. Squeezed, each is a line of its
  // own light; the one under the pointer (phones: in the middle of the
  // screen) opens to its shape and comes into focus when it stops moving.
  // A click opens it full screen.

  // A picture to draw on the canvas: { el, w, h } once it has loaded.
  function sheet(url, done) {
    var it = { url: url, el: null, w: 0, h: 0 };
    function set(node, w, h) {
      it.el = node;
      it.w = w;
      it.h = h;
      if (done) done(it);
    }
    function plain() {
      var img = new Image();
      img.onload = function () {
        set(img, img.naturalWidth, img.naturalHeight);
      };
      img.src = url;
    }
    // where possible, decoded away from the page, which keeps moving
    if (!window.createImageBitmap) plain();
    else
      fetch(url)
        .then(function (answer) {
          if (!answer.ok) throw new Error(url);
          return answer.blob();
        })
        .then(createImageBitmap)
        .then(function (bitmap) {
          set(bitmap, bitmap.width, bitmap.height);
        })
        .catch(plain);
    return it;
  }

  function overview() {
    var known = {};
    kit.photosIn().forEach(function (item) {
      known[item.folder + "/" + item.image.src] = item;
    });
    var categories = site.categories.map(function (c) {
      return { slug: c.slug, title: c.title, first: 0, count: 0 };
    });
    var photos = data.row.photos
      .filter(function (p) {
        return known[p[0]];
      })
      .map(function (p, n) {
        var item = known[p[0]];
        var slug = item.project ? item.project.category : item.image.category;
        var cat = categories.findIndex(function (c) {
          return c.slug === slug;
        });
        if (!categories[cat].count++) categories[cat].first = n;
        return {
          url: "images/" + p[0],
          image: item.image,
          project: item.project,
          category: cat,
          place: item.project ? item.project.title : item.image.place || "",
          cell: data.row.photos.indexOf(p),
          sheet: p[1],
          x: p[2],
          w: p[3],
          ratio: p[3] / data.row.height,
          sharp: null, // the photo itself, once it is close
          asked: "", // the copy asked for last
          focus: 0,
        };
      });
    var N = photos.length;

    var canvas = el("canvas", {
      class: "strip",
      role: "img",
      "aria-label":
        "All " + N + " photos side by side; the one you point at opens",
    });
    var place = el("span", { class: "strip__place" });
    var number = el("span", { class: "strip__number" });
    var all = el("a", { class: "u mono more", href: "work.html" });
    var words = categories.map(function (c) {
      var button = el(
        "button",
        { type: "button", class: "strip__word", "aria-pressed": "false" },
        [
          el("span", { text: c.title }),
          el("span", { class: "mono", text: pad(c.count) }),
        ],
      );
      button.style.setProperty("--share", c.count + "fr");
      return button;
    });
    var names = el("div", { class: "strip__words" }, words);
    names.style.setProperty(
      "--shares",
      categories
        .map(function (c) {
          return c.count + "fr";
        })
        .join(" "),
    );

    var g = canvas.getContext("2d");
    var rows = [];
    var lights = [];
    var width = new Float32Array(N);
    var goal = new Float32Array(N);
    var mass = new Float32Array(N).fill(1); // the room each one asks for
    var kept = []; // the photos loaded in full, the last ones first to stay
    var selected = -1;
    var shown = -1;
    var at = 12.5; // where the row is open
    var want = 12.5; // where it is asked to be
    var raw = 12.5;
    var openness = 0;
    var speed = 0;
    var before = null; // phones: where the row was a frame ago
    var inside = false;
    var idle = 0;
    var step = 0;
    var rested = 0; // seconds on the same photo
    var born = 0;
    var W = 0,
      H = 0,
      dots = 1;

    function phone() {
      return kit.phoneQuery.matches;
    }

    // a place along the row, from 0 to 1, as a photo; with a category
    // chosen, only among its photos
    function photoAt(x) {
      var c = categories[selected];
      x = clamp(x, 0, 0.9999);
      return c ? c.first + x * c.count : x * N;
    }

    function choose(n) {
      selected = n === selected ? -1 : n;
      var c = categories[selected];
      photos.forEach(function (p, i) {
        mass[i] = !c || p.category === selected ? 1 : 0.035;
      });
      words.forEach(function (w, i) {
        w.setAttribute("aria-pressed", String(i === selected));
      });
      if (c) {
        raw = want = c.first + Math.floor(c.count / 2) + 0.5;
        idle = 0;
      }
      all.textContent =
        "All " +
        (c ? c.count + " " + c.title.toLowerCase() : kit.photosIn().length) +
        " photos";
      all.href = "work.html" + (c ? "?c=" + c.slug : "");
    }
    words.forEach(function (w, n) {
      w.addEventListener("click", function () {
        choose(n);
      });
    });
    choose(-1);

    listen(canvas, "pointermove", function (e) {
      if (phone()) return;
      var r = canvas.getBoundingClientRect();
      inside = true;
      raw = photoAt((e.clientX - r.left) / r.width);
    });
    listen(canvas, "pointerleave", function () {
      inside = false;
      idle = 0;
    });

    var viewer = null;
    canvas.addEventListener("click", function (e) {
      var r = canvas.getBoundingClientRect();
      var left = phone() ? e.clientY - r.top : e.clientX - r.left;
      var n = 0;
      while (n < N - 1 && left > width[n]) left -= width[n++];
      viewer = viewer || kit.createViewer("Photo");
      var list = photos.filter(function (p) {
        return selected < 0 || p.category === selected;
      });
      viewer.open(
        list.map(function (p) {
          return {
            url: p.url,
            alt: p.place || categories[p.category].title,
            w: p.image.w,
            h: p.image.h,
            caption: p.project ? "" : p.place,
            link: p.project
              ? {
                  href: "project.html?p=" + p.project.slug,
                  text: p.project.title,
                }
              : null,
          };
        }),
        Math.max(list.indexOf(photos[n]), 0),
      );
    });

    // The photo itself, in the copy that fills `px` pixels, only where
    // somebody stops; the last few are kept.
    function sharpen(n, px) {
      var p = photos[n];
      if (!p) return;
      var url = kit.copyFor(p.url, p.image, px);
      var old = kept.indexOf(n);
      if (old >= 0) kept.splice(old, 1);
      kept.push(n);
      if (p.asked !== url) {
        p.asked = url;
        sheet(url, function (it) {
          if (p.asked !== url) return;
          release(p);
          p.sharp = it;
        });
      }
      if (kept.length > 7) {
        p = photos[kept.shift()];
        release(p);
        p.asked = "";
        p.focus = 0;
      }
    }
    function release(p) {
      if (p.sharp && p.sharp.el.close) p.sharp.el.close();
      p.sharp = null;
    }

    function measure() {
      var r = canvas.getBoundingClientRect();
      if (r.width !== W || r.height !== H) {
        W = r.width;
        H = r.height;
        dots = Math.min(2, window.devicePixelRatio || 1);
        canvas.width = Math.round(W * dots);
        canvas.height = Math.round(H * dots);
      }
      g.setTransform(dots, 0, 0, dots, 0, 0);
      return r;
    }

    // Where the row is open, and how much: closed while it runs, open
    // when it stops, on the middle of a photo.
    function follow(r, dt) {
      var tall = phone();
      if (still) {
        at = inside ? Math.floor(raw) + 0.5 : (tall ? N >> 1 : 40) + 0.5;
        openness = 1;
        return;
      }
      if (tall) {
        var moved = before === null ? 0 : Math.abs(r.top - before) / dt;
        speed = ease(speed, moved, 14, dt);
        before = r.top;
        raw = photoAt((window.innerHeight / 2 - r.top) / H);
      } else if (inside) {
        var run = (Math.abs(raw - want) * W) / N / Math.max(dt, 0.008);
        speed = ease(speed, run, 12, dt);
      } else {
        // left alone, it moves on by itself
        idle += dt;
        speed = 0;
        if (idle > 2.8) {
          idle = 0;
          step = (step * 7 + 5) % 23;
          var c = categories[selected] || { first: 0, count: N };
          raw = Math.floor(raw - c.first) + 6 + (step % 9);
          raw = c.first + (raw % c.count) + 0.5;
        }
      }
      want = raw;
      var calm = 1 / (1 + Math.pow(speed / (tall ? 260 : 300), 1.7));
      var middle = Math.floor(want) + 0.5;
      var aim = want + (middle - want) * clamp(calm * 1.3 - 0.25, 0, 1);
      at = ease(at, aim, inside || tall ? 13 : 3.2, dt);
      var far = clamp(Math.abs(at - aim) / 3, 0, 1);
      openness = ease(
        openness,
        clamp(calm, 0.12, 1) * (1 - 0.7 * far),
        calm > openness ? 5 : 10,
        dt,
      );
    }

    whileVisible(canvas, function (dt, t) {
      if (!rows.length) {
        for (var s = 0; s < data.row.sheets; s++)
          rows.push(sheet(folder + "row-" + s + ".webp"));
        lights = ["light-across", "blur-across", "light-down", "blur-down"].map(
          function (name) {
            return sheet(folder + name + ".webp");
          },
        );
      }
      var r = measure();
      if (!W) return;
      var tall = phone();
      var length = tall ? H : W;
      var across = tall ? W : H;
      born = still ? 1 : Math.min(1, born + dt / 1.5);
      follow(r, dt);

      // the open photo takes its own shape, the others share the rest
      var i, p;
      var open = 0,
        shares = 0;
      var most = tall ? across * 1.25 : length * 0.62;
      function breath(n) {
        return still ? 1 : 1 + 0.22 * Math.sin(n * 0.31 + t * 0.7);
      }
      for (i = 0; i < N; i++) {
        var whole = tall ? across / photos[i].ratio : across * photos[i].ratio;
        goal[i] =
          soft(1.14 - Math.abs(i + 0.5 - at) * 1.28) *
          openness *
          Math.min(whole, most);
        open += goal[i];
        shares += mass[i] * breath(i);
      }
      var sum = 0;
      for (i = 0; i < N; i++) {
        goal[i] += ((length - open) / shares) * mass[i] * breath(i);
        width[i] = width[i] && !still ? ease(width[i], goal[i], 15, dt) : goal[i];
        sum += width[i];
      }

      g.clearRect(0, 0, W, H);
      var x = 0;
      var widest = 0;
      var light = lights[tall ? 2 : 0];
      var blur = lights[tall ? 3 : 1];
      // one layer of a photo, from a part of a picture
      function layer(it, alpha, sx, sy, sw, sh, long, grown) {
        if (alpha <= 0.004 || !it || !it.el) return;
        g.globalAlpha = alpha;
        long += 1 / dots;
        var side = (across * (1 - grown)) / 2;
        if (tall)
          g.drawImage(it.el, sx, sy, sw, sh, side, x, across * grown, long);
        else g.drawImage(it.el, sx, sy, sw, sh, x, side, long, across * grown);
      }
      // the middle of a photo, as much of it as fits
      function middle(it, alpha, sx, sw, sh, long, grown) {
        var part;
        if (tall) {
          part = Math.min(sh, (long / across) * sw);
          layer(it, alpha, sx, (sh - part) / 2, sw, part, long, grown);
        } else {
          part = Math.min(sw, (long / across) * sh);
          layer(it, alpha, sx + (sw - part) / 2, 0, part, sh, long, grown);
        }
      }
      for (i = 0; i < N; i++) {
        p = photos[i];
        width[i] *= length / sum;
        var long = width[i];
        if (long > width[widest]) widest = i;
        // on arrival they grow one after the other
        var grown = 1 - Math.pow(1 - clamp((born * (N + 34) - i) / 34, 0, 1), 4);
        if (grown > 0 && long > 0.02) {
          // from a line of light, to out of focus, to the photo
          var c = p.cell;
          if (tall) {
            layer(light, 1, 0, c * 3 + 1, 150, 1, long, grown);
            layer(blur, clamp((long - 18) / 60, 0, 1), 0, c * 8 + 1, 150, 6, long, grown);
          } else {
            layer(light, 1, c * 3 + 1, 0, 1, 150, long, grown);
            layer(blur, clamp((long - 18) / 60, 0, 1), c * 8 + 1, 0, 6, 150, long, grown);
          }
          var clear = soft((long - 52) / 130);
          middle(rows[p.sheet], clear, p.x, p.w, data.row.height, long, grown);
          if (p.sharp) {
            p.focus = still ? 1 : Math.min(1, p.focus + dt / 0.35);
            middle(p.sharp, clear * soft(p.focus), 0, p.sharp.w, p.sharp.h, long, grown);
          }
        }
        x += long;
      }
      g.globalAlpha = 1;

      p = photos[widest];
      rested = widest === shown ? rested + dt : 0;
      if (width[widest] > 60) {
        var px = tall ? across : across * p.ratio;
        sharpen(widest, rested > 0.45 ? px : Math.min(px, 640));
        if (openness > 0.8) {
          sharpen(widest - 1, 640);
          sharpen(widest + 1, 640);
        }
      }
      if (widest !== shown) {
        shown = widest;
        place.textContent = p.place || categories[p.category].title;
        number.textContent = String(widest + 1).padStart(3, "0");
        words.forEach(function (w, n) {
          w.classList.toggle("is-lit", n === p.category);
        });
      }
    });

    return {
      all: all,
      nodes: [
        canvas,
        el("p", { class: "strip__caption mono", "aria-hidden": "true" }, [
          place,
          el("span", {}, [number, " / " + pad(N)]),
        ]),
        names,
      ],
    };
  }

  /* ---------- the page ---------- */

  function section(id, cls, children) {
    return el(
      "section",
      { class: "part " + cls, id: id, "aria-labelledby": id + "-title" },
      children,
    );
  }

  function heading(id, title, link) {
    return el("div", { class: "part__head" }, [
      label(title, id + "-title"),
      link,
    ]);
  }

  function about() {
    return section("about", "part--split", [
      label("About", "about-title"),
      el(
        "div",
        { class: "about-text" },
        site.info.bio.map(function (text) {
          return el("p", { class: "reveal" }, linked(text));
        }),
      ),
    ]);
  }

  function details() {
    return section("details", "part--split", [
      label("Details", "details-title"),
      el(
        "div",
        { class: "facts" },
        site.info.sections.map(function (s) {
          return el("div", { class: "facts__item reveal" }, [
            el("h3", { class: "mono", text: s.title }),
            el(
              "p",
              { class: "facts__lines" },
              s.lines.map(function (line) {
                return el("span", { text: line });
              }),
            ),
            s.note ? el("p", { class: "facts__note", text: s.note }) : null,
          ]);
        }),
      ),
    ]);
  }

  function contact() {
    var info = site.info.contact;
    function entry(name, href, text) {
      var outside = /^https?:/.test(href);
      return el("div", { class: "reach__entry" }, [
        el("dt", { class: "mono", text: name }),
        el("dd", {}, [
          el("a", {
            href: href,
            target: outside ? "_blank" : null,
            rel: outside ? "noopener" : null,
            text: text,
          }),
        ]),
      ]);
    }
    var node = section("contact", "part--split", [
      el("div", { class: "reach__lead" }, [
        label("Contact", "contact-title"),
        el("p", { class: "reveal", text: info.lead }),
      ]),
      el("div", { class: "reach reveal" }, [
        el("dl", {}, [
          entry("Email", "mailto:" + site.email, site.email),
          site.phone
            ? entry(
                "Phone",
                "tel:" + site.phone.replace(/[^+\d]/g, ""),
                site.phone,
              )
            : null,
          site.instagram
            ? entry("Instagram", site.instagram.url, site.instagram.handle)
            : null,
        ]),
        info.note
          ? el("p", { class: "reach__note mono", text: info.note })
          : null,
      ]),
    ]);
    node.tabIndex = -1;
    return node;
  }

  kit.setTitle();
  var first = hero();
  app.appendChild(first.node);
  app.appendChild(about());
  app.appendChild(
    section(
      "projects",
      "",
      [
        heading(
          "projects",
          "Projects",
          el("a", {
            class: "u mono more",
            href: "projects.html",
            text: "All projects",
          }),
        ),
      ].concat(scenes()),
    ),
  );
  var row = overview();
  app.appendChild(
    section(
      "overview",
      "",
      [heading("overview", "Overview", row.all)].concat(row.nodes),
    ),
  );
  app.appendChild(details());
  var last = contact();
  app.appendChild(last);
  kit.reveal(app.querySelectorAll(".reveal"));

  kit.topbar({ media: first.shot });
  var menu = kit.navigation("home");

  // Contact, in the links of this page, scrolls down to the contacts.
  function toContact(glide) {
    window.scrollTo({
      top: last.getBoundingClientRect().top + window.scrollY,
      behavior: glide && !still ? "smooth" : "instant",
    });
    last.focus({ preventScroll: true });
  }
  document.addEventListener("click", function (e) {
    var link = e.target.closest && e.target.closest('a[href$="#contact"]');
    if (!link || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    menu.close();
    kit.stopScroll();
    toContact(true);
  });
  if (window.location.hash === "#contact")
    kit.nextFrame(function () {
      toContact(false);
    });
};
