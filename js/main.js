/*
 * Renders every page from the content in js/data.js (window.SITE) and runs
 * everything that moves: page transitions, smooth scrolling, the home
 * slideshow, the overview filter and grid, the full-screen viewer and the
 * scroll effects. Plain JavaScript, no dependencies: <body data-page> says
 * which page to render (see "boot" at the end).
 */
(function () {
  "use strict";

  var site = window.SITE;
  var app = document.getElementById("app");
  var root = document.documentElement;
  var page = document.body.dataset.page;
  var params = new URLSearchParams(window.location.search);
  var canHover = window.matchMedia(
    "(hover: hover) and (pointer: fine)",
  ).matches;
  var motion = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  // Phones held upright get their own layouts (same breakpoint as the CSS).
  var phoneQuery = window.matchMedia("(max-width: 700px)");
  // Browsers that animate navigations between pages from CSS
  // (@view-transition).
  var crossDocumentTransitions = "CSSViewTransitionRule" in window;
  // Arrives fast, settles slowly: the curve of every movement in JS.
  var EASE_OUT = "cubic-bezier(0.22, 1, 0.36, 1)";

  /* ---------- helpers ---------- */

  function el(tag, attrs, children) {
    var node = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (key) {
      var value = attrs[key];
      if (value === null || value === undefined || value === false) return;
      if (key === "text") node.textContent = value;
      else if (key === "html") node.innerHTML = value;
      else if (key === "class") node.className = value;
      else if (key === "style") Object.assign(node.style, value);
      else node.setAttribute(key, value === true ? "" : value);
    });
    (children || []).forEach(function (child) {
      if (child === null || child === undefined || child === false) return;
      node.appendChild(
        typeof child === "string" ? document.createTextNode(child) : child,
      );
    });
    return node;
  }

  // Text that slides to a second label on hover (Info -> Contact); on touch
  // screens under the finger (see the end of this file).
  function swap(label, hoverLabel) {
    return el("span", { class: "swap" }, [
      el("span", { text: label }),
      el("span", { text: hoverLabel || label, "aria-hidden": "true" }),
    ]);
  }

  // A heading whose letters rise one after the other. Screen readers get the
  // plain text from aria-label.
  function letters(tag, cls, text) {
    var heading = el(tag, { class: cls + " letters", "aria-label": text });
    text.split(" ").forEach(function (word, w) {
      if (w) heading.appendChild(document.createTextNode(" "));
      heading.appendChild(
        el(
          "span",
          { class: "letters__word", "aria-hidden": "true" },
          word.split("").map(function (char) {
            return el("span", { class: "letters__char", text: char });
          }),
        ),
      );
    });
    heading.querySelectorAll(".letters__char").forEach(function (char, i) {
      char.style.transitionDelay = (0.3 + i * 0.03).toFixed(3) + "s";
    });
    return heading;
  }

  function category(slug) {
    return (
      site.categories.find(function (c) {
        return c.slug === slug;
      }) || null
    );
  }

  function projectsIn(slug) {
    return site.projects.filter(function (p) {
      return !slug || p.category === slug;
    });
  }

  function src(folder, image) {
    return "images/" + folder + "/" + image.src;
  }

  // Images without a known size are treated as landscapes (shown full width).
  function isPortrait(image) {
    return Boolean(image.w && image.h && image.w <= image.h);
  }

  function ratio(image) {
    return image.w && image.h ? image.w / image.h : 1.5;
  }

  // Splits photos (given by their width / height ratios) into rows that
  // fill `width` exactly, keeping every row's height as close as possible
  // to `target`. All the breaks are chosen together: filling rows one at a
  // time leaves some rows far taller than others. Returns [start, end) pairs.
  function rowsFor(ratios, width, gap, target) {
    var n = ratios.length;
    var best = [0];
    var from = [0];
    for (var j = 1; j <= n; j++) {
      best[j] = Infinity;
      var sum = 0;
      for (var i = j - 1; i >= 0 && j - i <= 12; i--) {
        sum += ratios[i];
        var height = (width - gap * (j - i - 1)) / sum;
        var off = (height - target) / target;
        // A short last row keeps the target height instead of stretching.
        var cost = j === n && height > target ? 0 : off * off;
        if (best[i] + cost < best[j]) {
          best[j] = best[i] + cost;
          from[j] = i;
        }
      }
    }
    var rows = [];
    for (var k = n; k > 0; k = from[k]) rows.unshift([from[k], k]);
    return rows;
  }

  function coverOf(project) {
    return (
      project.images.find(function (image) {
        return image.src === project.cover;
      }) || project.images[0]
    );
  }

  // Every photo of a category, or of all categories without a slug, as
  // { folder, image, project, index }. Each project is a source, and so are
  // the archive images of each category. The sources are woven together one
  // photo at a time, so a single story never fills the screen.
  //
  // Archive photos keep the order they have in data.js. A project's photos
  // are taken at even positions first, then odd ones: the two halves of a
  // pair on the project page are always neighbours in the list, and this
  // keeps them apart in the grid, where they would read as a repetition.
  function photosIn(slug) {
    var sources = projectsIn(slug).map(function (project) {
      var photos = project.images.map(function (image, i) {
        return {
          folder: project.slug,
          image: image,
          project: project,
          index: i,
        };
      });
      return photos
        .filter(function (p) {
          return p.index % 2 === 0;
        })
        .concat(
          photos.filter(function (p) {
            return p.index % 2 === 1;
          }),
        );
    });
    site.categories.forEach(function (c) {
      if (slug && c.slug !== slug) return;
      var images = (site.archive || []).filter(function (image) {
        return image.category === c.slug;
      });
      sources.push(
        images.map(function (image, i) {
          return { folder: "archive", image: image, project: null, index: i };
        }),
      );
    });

    var woven = [];
    var longest = sources.reduce(function (max, s) {
      return Math.max(max, s.length);
    }, 0);
    for (var i = 0; i < longest; i++) {
      sources.forEach(function (s) {
        if (s[i]) woven.push(s[i]);
      });
    }
    return woven;
  }

  // The lighter copies made by scripts/resize.sh, as a srcset: a WebP 640
  // and one 1280 pixels wide (for photos wider than that), then the original.
  // `w` is the photo's width in pixels; without it there is no srcset.
  function srcsetFor(url, image) {
    var w = image && image.w;
    if (!w || w <= 640 || !/\.(jpe?g|png)$/i.test(url)) return "";
    var cut = url.lastIndexOf("/");
    var dir = url.slice(0, cut);
    var name = url.slice(cut + 1).replace(/\.\w+$/, "");
    var list = [dir + "/640/" + name + ".webp 640w"];
    if (w > 1280) list.push(dir + "/1280/" + name + ".webp 1280w");
    list.push(url + " " + w + "w");
    return list.join(", ");
  }

  // The smallest copy that still fills `px` CSS pixels on this screen.
  function copyFor(url, image, px) {
    var need = px * (window.devicePixelRatio || 1);
    var w = image && image.w;
    if (!w || !/\.(jpe?g|png)$/i.test(url)) return url;
    var cut = url.lastIndexOf("/");
    var base = url.slice(0, cut) + "/";
    var name = url.slice(cut + 1).replace(/\.\w+$/, "") + ".webp";
    if (need <= 640 && w > 640) return base + "640/" + name;
    if (need <= 1280 && w > 1280) return base + "1280/" + name;
    return url;
  }

  // Photos start loading well before they scroll into view (a screen and a
  // half ahead), in the size they are shown at.
  var loader =
    "IntersectionObserver" in window
      ? new IntersectionObserver(
          function (entries) {
            entries.forEach(function (e) {
              if (!e.isIntersecting) return;
              loader.unobserve(e.target);
              e.target.dispatchEvent(new Event("photo:load"));
            });
          },
          { rootMargin: "150% 0px 150% 0px" },
        )
      : null;

  // <img> that fades in once loaded and reserves its space beforehand. It
  // loads the copy that fits its width (see srcsetFor); if a copy is
  // missing, the original instead.
  function picture(url, alt, image, eager) {
    var img = el("img", { alt: alt, class: "fade", decoding: "async" });
    if (image && image.w && image.h)
      img.style.aspectRatio = image.w + " / " + image.h;
    if (image && image.focus) img.style.objectPosition = image.focus;
    var set = srcsetFor(url, image);
    function done() {
      img.classList.add("is-loaded");
    }
    // The file has the last word on its proportions: if they are not the
    // ones in data.js, the frame takes the real ones and says so (the
    // overview then lays its rows out again), so no photo is ever drawn
    // stretched.
    img.addEventListener("load", function () {
      var w = img.naturalWidth,
        h = img.naturalHeight;
      if (
        w &&
        h &&
        (!image ||
          !image.w ||
          !image.h ||
          Math.abs(w / h / (image.w / image.h) - 1) > 0.01)
      ) {
        img.style.aspectRatio = w + " / " + h;
        img.dispatchEvent(
          new CustomEvent("photo:ratio", {
            bubbles: true,
            detail: { w: w, h: h },
          }),
        );
      }
      done();
    });
    img.addEventListener("error", function () {
      if (img.getAttribute("srcset")) {
        img.removeAttribute("srcset");
        img.src = url;
      } else done();
    });
    function start() {
      if (set) {
        var width = img.getBoundingClientRect().width;
        img.sizes = width ? Math.ceil(width) + "px" : "100vw";
        img.srcset = set;
      }
      img.src = url;
    }
    if (eager || !loader) requestAnimationFrame(start);
    else {
      img.addEventListener("photo:load", start, { once: true });
      loader.observe(img);
    }
    return img;
  }

  // After a layout change, photos ask again for the copy that fits.
  function refreshSizes(scope) {
    scope.querySelectorAll("img[srcset]").forEach(function (img) {
      var width = img.getBoundingClientRect().width;
      if (width) img.sizes = Math.ceil(width) + "px";
    });
  }

  function storage(key, value) {
    try {
      if (value === undefined) return window.localStorage.getItem(key);
      window.localStorage.setItem(key, value);
    } catch (e) {
      return null;
    }
  }

  // Freezes the page behind overlays. iOS ignores overflow: hidden on the
  // root, so the body is pinned in place and the scroll position restored.
  var lockedY = 0;
  function lockScroll(on) {
    if (on === root.classList.contains("is-locked")) return;
    if (on) {
      lockedY = window.scrollY;
      document.body.style.top = -lockedY + "px";
      root.classList.add("is-locked");
    } else {
      root.classList.remove("is-locked");
      document.body.style.top = "";
      window.scrollTo(0, lockedY);
    }
  }

  function setTitle(title) {
    document.title = title
      ? title + " — " + site.name
      : site.name + " — " + site.role;
  }

  // Shrinks a heading until its longest line fits `room` pixels. Each line
  // is a string (measured in the heading's own font) or an element (measured
  // in its font, for lines set in another face).
  function textWidth(parent, text) {
    var probe = el("span", {
      text: text,
      style: {
        position: "absolute",
        visibility: "hidden",
        whiteSpace: "nowrap",
        left: "0",
        top: "0",
      },
    });
    parent.appendChild(probe);
    var width = probe.getBoundingClientRect().width;
    parent.removeChild(probe);
    return width;
  }
  function fitLines(heading, lines, room) {
    heading.style.fontSize = "";
    var size = parseFloat(window.getComputedStyle(heading).fontSize);
    if (!size || !(room > 0)) return;
    var widest = Math.max.apply(
      null,
      lines.map(function (line) {
        return typeof line === "string"
          ? textWidth(heading, line)
          : textWidth(line, line.textContent);
      }),
    );
    if (widest > room)
      heading.style.fontSize = Math.floor((size * room) / widest) + "px";
  }

  // Sizes an element's text so its laid-out width (the widest line, for text
  // on several lines) fills `room` pixels. Without `max` it only ever
  // shrinks from its CSS size; with it, it may also grow, up to `max` pixels.
  function fitWidth(node, room, max) {
    node.style.fontSize = "";
    var size = parseFloat(window.getComputedStyle(node).fontSize);
    var width = node.scrollWidth;
    if (!size || !(room > 0) || !width) return;
    var fitted = ((size * room) / width) * 0.99;
    if (max) node.style.fontSize = Math.floor(Math.min(fitted, max)) + "px";
    else if (width > room) node.style.fontSize = Math.floor(fitted) + "px";
  }

  // Arrow icon, drawn so it never turns into an emoji. `round` sets it in a
  // circle.
  function arrow(round) {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 14 14");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "arrow" + (round ? " arrow--round" : ""));
    svg.innerHTML = '<path d="M1 7h12M8 2l5 5-5 5"/>';
    return svg;
  }

  function onResize(fn) {
    fn();
    if (document.fonts) document.fonts.ready.then(fn);
    window.addEventListener("resize", fn);
  }

  // Calls fn on every animation frame in which the page scrolled.
  function onScroll(fn) {
    var ticking = false;
    window.addEventListener(
      "scroll",
      function () {
        if (ticking) return;
        ticking = true;
        requestAnimationFrame(function () {
          ticking = false;
          fn();
        });
      },
      { passive: true },
    );
    fn();
  }

  function nextFrame(fn) {
    requestAnimationFrame(function () {
      requestAnimationFrame(fn);
    });
  }

  /* ---------- smooth scrolling ---------- */

  // With a mouse or a trackpad the page glides to where the wheel sends it
  // instead of moving in steps. Touch screens keep their own scrolling, and
  // so do visitors who prefer reduced motion. Scrolling by other means
  // (keys, the scrollbar, links) takes over at once.
  var smooth = { stop: function () {} };
  function smoothScroll() {
    if (!motion || !canHover) return;
    var target = window.scrollY;
    var current = target;
    var running = false;
    var last = 0;
    var ours = false;

    function bottom() {
      return Math.max(
        document.documentElement.scrollHeight - window.innerHeight,
        0,
      );
    }
    function step(now) {
      if (!running) return;
      if (root.classList.contains("is-locked")) {
        running = false;
        return;
      }
      var dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      current += (target - current) * (1 - Math.exp(-dt / 120));
      if (Math.abs(target - current) < 0.5) {
        current = target;
        running = false;
      }
      ours = true;
      window.scrollTo(0, current);
      if (running) requestAnimationFrame(step);
    }

    window.addEventListener(
      "wheel",
      function (e) {
        if (
          e.ctrlKey ||
          e.defaultPrevented ||
          root.classList.contains("is-locked")
        )
          return;
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        var unit =
          e.deltaMode === 1 ? 32 : e.deltaMode === 2 ? window.innerHeight : 1;
        if (!running) {
          current = target = window.scrollY;
          last = 0;
        }
        target = Math.min(Math.max(target + e.deltaY * unit, 0), bottom());
        if (!running) {
          running = true;
          requestAnimationFrame(step);
        }
      },
      { passive: false },
    );

    window.addEventListener(
      "scroll",
      function () {
        if (ours) {
          ours = false;
          return;
        }
        if (!running) current = target = window.scrollY;
      },
      { passive: true },
    );

    smooth.stop = function () {
      running = false;
      current = target = window.scrollY;
    };
  }

  /* ---------- motion ---------- */

  // Adds .is-in to elements as they scroll into view, so they fade softly
  // up into place. Elements arriving together (a row of photos) follow one
  // another by a few hundredths of a second.
  var revealer = null;
  function reveal(nodes) {
    nodes = Array.prototype.slice.call(nodes);
    if (!motion || !("IntersectionObserver" in window)) {
      nodes.forEach(function (n) {
        n.classList.add("is-in");
      });
      return;
    }
    // A node holding a photo waits for it to load (for a moment at most),
    // so no empty frame ever rises into place.
    revealer =
      revealer ||
      new IntersectionObserver(
        function (entries) {
          entries
            .filter(function (e) {
              return e.isIntersecting;
            })
            .forEach(function (entry, i) {
              var node = entry.target;
              revealer.unobserve(node);
              var photo = node.querySelector && node.querySelector("img.fade");
              function go(delay) {
                node.style.setProperty("--delay", delay.toFixed(2) + "s");
                node.classList.add("is-in");
              }
              if (!photo || photo.classList.contains("is-loaded")) {
                go(Math.min(i * 0.08, 0.4));
                return;
              }
              var wait = setTimeout(function () {
                go(0);
              }, 1400);
              photo.addEventListener(
                "load",
                function () {
                  clearTimeout(wait);
                  go(0.05);
                },
                { once: true },
              );
            });
        },
        { rootMargin: "0px 0px -6% 0px" },
      );
    nodes.forEach(function (n) {
      revealer.observe(n);
    });
  }

  // Scroll-linked drift: each node moves a little with or against the page
  // (data-speed, a fraction of its distance from the middle of the
  // screen), which gives the photos some depth as they pass. The photos
  // themselves are never zoomed or cropped: the whole frame moves. Only
  // nodes near the screen are touched; a speed of 0 leaves a node in place.
  var drifters = [];
  var driftWatch = null;
  function updateDrift() {
    var vh = window.innerHeight;
    // every position is read first, then the nodes are moved, so the page
    // is laid out once per frame
    var moves = [];
    drifters.forEach(function (d) {
      var speed = parseFloat(d.node.getAttribute("data-speed")) || 0;
      // off screen only to let go of a drift that has been switched off
      if (!d.on && (speed || !d.y)) return;
      var r = d.node.getBoundingClientRect();
      var y = speed ? (r.top - d.y + r.height / 2 - vh / 2) * speed : 0;
      if (Math.abs(y - d.y) >= 0.1) moves.push([d, y]);
    });
    moves.forEach(function (move) {
      move[0].y = move[1];
      move[0].node.style.translate = move[1]
        ? "0 " + move[1].toFixed(1) + "px"
        : "";
    });
  }

  // Words that light up as they rise past a line across the screen (`at`,
  // a fraction of its height). As with the drift, positions are read
  // first and classes set after.
  function lightUp(words, at) {
    if (!motion) {
      words.forEach(function (w) {
        w.classList.add("is-lit");
      });
      return;
    }
    onScroll(function () {
      var line = window.innerHeight * at;
      var tops = words.map(function (w) {
        return w.getBoundingClientRect().top;
      });
      words.forEach(function (w, i) {
        w.classList.toggle("is-lit", tops[i] < line);
      });
    });
  }
  function drift(nodes) {
    if (!motion || !("IntersectionObserver" in window)) return;
    if (!driftWatch) {
      driftWatch = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            var d = drifters.find(function (x) {
              return x.node === e.target;
            });
            if (d) d.on = e.isIntersecting;
          });
          updateDrift();
        },
        { rootMargin: "30% 0px 30% 0px" },
      );
      onScroll(updateDrift);
      window.addEventListener("resize", updateDrift);
    }
    drifters = drifters.filter(function (d) {
      if (d.node.isConnected) return true;
      driftWatch.unobserve(d.node);
      return false;
    });
    Array.prototype.forEach.call(nodes, function (node) {
      drifters.push({ node: node, y: 0, on: false });
      driftWatch.observe(node);
    });
  }

  // Leaves the page. Browsers with cross-document view transitions animate
  // the change from CSS; the others fade the page out first.
  function navigate(href) {
    if (crossDocumentTransitions || !motion) {
      window.location.href = href;
      return;
    }
    root.classList.add("is-leaving");
    setTimeout(function () {
      window.location.href = href;
    }, 400);
  }

  function pageTransitions() {
    if (crossDocumentTransitions) {
      root.classList.add("has-page-transitions");
      // While a transition runs the page is shown through snapshots, which
      // don't scroll with it: the moment the visitor scrolls (wheel, touch
      // or keys), the transition gives way to the page itself.
      window.addEventListener("pagereveal", function (e) {
        var transition = e.viewTransition;
        if (!transition) return;
        var kinds = ["wheel", "touchstart", "keydown"];
        function skip() {
          transition.skipTransition();
        }
        function stop() {
          kinds.forEach(function (kind) {
            window.removeEventListener(kind, skip, true);
          });
        }
        kinds.forEach(function (kind) {
          window.addEventListener(kind, skip, true);
        });
        transition.finished.then(stop, stop);
      });
    }
    if (crossDocumentTransitions || !motion) return;
    document.addEventListener("click", function (e) {
      var link = e.target.closest("a[href]");
      if (
        !link ||
        e.defaultPrevented ||
        e.button !== 0 ||
        e.metaKey ||
        e.ctrlKey ||
        e.shiftKey ||
        e.altKey
      )
        return;
      if (link.target === "_blank" || link.hasAttribute("download")) return;
      var url = new URL(link.href, window.location.href);
      if (
        url.origin !== window.location.origin ||
        /^(mailto|tel):/.test(link.href)
      )
        return;
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      e.preventDefault();
      navigate(url.href);
    });
    // Coming back through the history restores the faded-out page.
    window.addEventListener("pageshow", function (e) {
      if (e.persisted) root.classList.remove("is-leaving");
    });
  }

  /* ---------- shared chrome ---------- */

  function pad(n) {
    return String(n).padStart(2, "0");
  }

  // "Napoli — 14.11.2026": the base city and today's date there.
  function today() {
    var base = site.base || {};
    var date = new Intl.DateTimeFormat("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: base.timeZone,
    })
      .format(new Date())
      .replace(/\//g, ".");
    return (base.city ? base.city + " — " : "") + date;
  }

  // Top bar: the name, the base city and date, and the navigation (added by
  // navigation(): links on wide screens, Menu on phones).
  //
  // The bar is see-through at the top of the page; over an opening photo
  // that fills the width (options.media) its text is white (.is-on-media),
  // and once the page scrolls under it, it turns solid (.is-solid). It hides
  // while the page scrolls down and comes back as soon as it scrolls up.
  var bar = null;
  function topbar(options) {
    var media = options && options.media;
    bar = el("header", { class: "topbar mono" }, [
      el("div", { class: "topbar__left" }, [el("span", { text: today() })]),
      el(
        "a",
        {
          class: "topbar__name",
          href: "index.html",
          "aria-label": site.name + ", home",
        },
        [swap(site.name, "Homepage")],
      ),
      options && options.note
        ? el("p", { class: "topbar__note" }, [
            el("span", { class: "status", text: options.note }),
          ])
        : null,
    ]);
    document.body.insertBefore(bar, app);

    var limit = 0;
    function measure() {
      // `media` may be a function, for an opening shown on some screens only
      var m = typeof media === "function" ? media() : media;
      var r = m && m.getBoundingClientRect();
      limit =
        r && r.width >= document.documentElement.clientWidth - 1
          ? Math.max(m.offsetHeight - bar.offsetHeight, 1)
          : 0;
    }

    // Hidden while scrolling down so it never sits on top of text,
    // back as soon as the visitor scrolls up.
    var lastY = window.scrollY;
    function update() {
      var y = window.scrollY;
      bar.classList.toggle("is-on-media", y < limit);
      bar.classList.toggle("is-solid", limit ? y >= limit : y > 4);
      if (Math.abs(y - lastY) < 6) return;
      bar.classList.toggle("is-hidden", y > 80 && y > lastY);
      lastY = y;
    }
    measure();
    onScroll(update);
    window.addEventListener("resize", function () {
      measure();
      update();
    });
  }

  // Phones: the page title in the display face, with its count, above the
  // content. Placed before `before` in `parent`; the title shrinks to fit
  // the width. Returns the count, to update it.
  function pageHead(parent, before, title, count) {
    var number = el("span", {
      class: "page-head__count mono",
      text: pad(count),
    });
    var heading = el(
      "p",
      { class: "page-head__title", "aria-hidden": "true" },
      [el("span", { text: title }), number],
    );
    parent.insertBefore(
      el("header", { class: "page-head" }, [heading]),
      before,
    );
    onResize(function () {
      var room = heading.clientWidth - number.offsetWidth - 6;
      if (room > 0) fitLines(heading, [title], room);
    });
    return number;
  }

  // Small "designed by" line at the bottom of every page.
  function credit(cls) {
    if (!site.credit) return null;
    return el("p", { class: "credit mono" + (cls ? " " + cls : "") }, [
      el("a", {
        class: "u",
        href: site.credit.url,
        target: "_blank",
        rel: "noopener",
        text: site.credit.label,
      }),
    ]);
  }

  // Main navigation: Home, Overview, Projects, Info. Wide screens: links on
  // the right of the top bar. Phones: Menu in the top bar unrolls a
  // full-screen, numbered index with the contacts.
  function navigation(current) {
    var items = [
      { href: "index.html", label: "Home", key: "home" },
      {
        href: "work.html",
        label: "Overview",
        key: "overview",
        count: photosIn().length,
      },
      {
        href: "projects.html",
        label: "Projects",
        key: "projects",
        count: site.projects.length,
      },
      { href: "info.html", label: "Info", key: "info" },
    ];

    var links = items.map(function (item, i) {
      var link = el(
        "a",
        {
          class: "menu__link",
          href: item.href,
          "aria-current": item.key === current ? "page" : null,
        },
        [
          el("span", { class: "menu__index mono", text: pad(i + 1) }),
          el("span", { class: "menu__label", text: item.label }),
          item.count
            ? el("span", { class: "menu__count mono", text: pad(item.count) })
            : null,
        ],
      );
      link.style.setProperty("--i", i);
      return link;
    });
    var foot = el("div", { class: "menu__foot mono" }, [
      el("a", { href: "mailto:" + site.email, text: site.email }),
      site.instagram
        ? el("a", {
            href: site.instagram.url,
            target: "_blank",
            rel: "noopener",
            text: site.instagram.handle,
          })
        : null,
      el("span", { class: "menu__date", text: today() }),
    ]);
    foot.style.setProperty("--i", items.length);
    var menu = el(
      "div",
      {
        class: "menu",
        id: "menu",
        hidden: true,
        role: "dialog",
        "aria-modal": "true",
        "aria-label": "Menu",
      },
      [el("nav", { class: "menu__links", "aria-label": "Index" }, links), foot],
    );

    var label = el("span", { text: "Menu" });
    var button = el(
      "button",
      {
        type: "button",
        class: "topbar__menu burger",
        "aria-expanded": "false",
        "aria-controls": "menu",
      },
      [label, el("span", { class: "burger__icon", "aria-hidden": "true" })],
    );
    bar.appendChild(button);

    var open = false;
    var closing = null;
    function toggle(on) {
      if (on === open) return;
      open = on;
      clearTimeout(closing);
      button.setAttribute("aria-expanded", String(on));
      label.textContent = on ? "Close" : "Menu";
      root.classList.toggle("menu-open", on);
      lockScroll(on);
      if (on) {
        menu.hidden = false;
        nextFrame(function () {
          menu.classList.add("is-open");
        });
      } else {
        menu.classList.remove("is-open");
        closing = setTimeout(
          function () {
            menu.hidden = true;
          },
          motion ? 700 : 0,
        );
      }
    }
    button.addEventListener("click", function () {
      toggle(!open);
    });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && open) {
        toggle(false);
        button.focus();
      }
    });
    document.body.appendChild(menu);

    bar.appendChild(
      el(
        "nav",
        { class: "topbar__nav", "aria-label": "Main" },
        items.slice(1).map(function (item) {
          return el("a", {
            class: "u",
            href: item.href,
            "aria-current": item.key === current ? "page" : null,
            text: item.label,
          });
        }),
      ),
    );

    // The credit closes every page.
    var line = credit();
    if (line) app.appendChild(line);
  }

  // A small box that follows the pointer with a soft lag, leaning a little
  // into the movement. show(e) brings it in where the pointer is.
  function follower(box, lean) {
    var x = 0,
      y = 0,
      tx = 0,
      ty = 0,
      last = 0;
    var running = false,
      active = false;
    function frame(now) {
      var dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      var k = 1 - Math.exp(-dt / 110);
      x += (tx - x) * k;
      y += (ty - y) * k;
      var tilt = Math.max(Math.min((tx - x) * lean, 7), -7);
      box.style.transform =
        "translate(" +
        x.toFixed(1) +
        "px, " +
        y.toFixed(1) +
        "px) rotate(" +
        tilt.toFixed(2) +
        "deg)";
      if (active || Math.abs(tx - x) > 0.3 || Math.abs(ty - y) > 0.3)
        requestAnimationFrame(frame);
      else running = false;
    }
    function move(e) {
      tx = e.clientX;
      ty = e.clientY;
      if (running) return;
      running = true;
      last = 0;
      requestAnimationFrame(frame);
    }
    return {
      move: move,
      show: function (e) {
        if (!active && !box.classList.contains("is-shown")) {
          x = tx = e.clientX;
          y = ty = e.clientY;
        }
        active = true;
        box.classList.add("is-shown");
        move(e);
      },
      hide: function () {
        active = false;
        box.classList.remove("is-shown");
      },
    };
  }

  /* ---------- viewer ---------- */

  // Full-screen view of a series of photos. Opening, the photo lifts off the
  // page from where it sits and grows into place; closing, it returns there.
  // Only transform, clip-path and opacity are animated, so the movement
  // stays smooth.
  //
  // Each item: { url, alt, w, h, caption, link: { href, text }, source }
  // where `source` is the <img> on the page the photo opens from.
  function createViewer(label) {
    var icons = {
      close:
        '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M1 1l12 12M13 1L1 13"/></svg>',
      prev: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M9 1L3 7l6 6"/></svg>',
      next: '<svg viewBox="0 0 14 14" aria-hidden="true"><path d="M5 1l6 6-6 6"/></svg>',
    };
    var img = el("img", { class: "viewer__img", alt: "" });
    var stage = el("div", { class: "viewer__stage" }, [img]);
    var count = el("span", { class: "viewer__count" });
    var text = el("span", { class: "viewer__text" });
    var caption = el(
      "p",
      { class: "viewer__caption mono", "aria-live": "polite" },
      [count, text],
    );
    var closeBtn = el("button", {
      type: "button",
      class: "viewer__btn viewer__close",
      "aria-label": "Close",
      html: icons.close,
    });
    var prevBtn = el("button", {
      type: "button",
      class: "viewer__btn viewer__prev",
      "aria-label": "Previous image",
      html: icons.prev,
    });
    var nextBtn = el("button", {
      type: "button",
      class: "viewer__btn viewer__next",
      "aria-label": "Next image",
      html: icons.next,
    });
    var backdrop = el("div", { class: "viewer__backdrop" });
    var box = el(
      "div",
      {
        class: "viewer",
        role: "dialog",
        "aria-modal": "true",
        "aria-label": label,
        hidden: true,
      },
      [backdrop, stage, caption, closeBtn, prevBtn, nextBtn],
    );
    document.body.appendChild(box);

    var items = [];
    var current = 0;
    var opener = null;
    var change = 0;
    var hidden = null;

    // Where the photo sits on screen: as large as possible, whole, centred.
    function frameFor(item) {
      var phone = window.innerWidth <= 700;
      var x = phone ? 0 : 88,
        top = phone ? 60 : 64,
        bottom = phone ? 80 : 80;
      var maxW = window.innerWidth - 2 * x;
      var maxH = window.innerHeight - top - bottom;
      var r = item.w && item.h ? item.w / item.h : 1.5;
      var w = Math.min(maxW, maxH * r);
      var h = w / r;
      return {
        left: (window.innerWidth - w) / 2,
        top: top + (maxH - h) / 2,
        width: w,
        height: h,
      };
    }

    function place(rect) {
      img.style.left = rect.left + "px";
      img.style.top = rect.top + "px";
      img.style.width = rect.width + "px";
      img.style.height = rect.height + "px";
    }

    function onScreen(node) {
      if (!node) return false;
      var r = node.getBoundingClientRect();
      return r.width > 0 && r.bottom > 0 && r.top < window.innerHeight;
    }

    // The transform and clip that make the full photo look exactly like its
    // thumbnail on the page, including thumbnails cropped by object-fit.
    function asSource(node, rect) {
      var s = node.getBoundingClientRect();
      var scale = Math.max(s.width / rect.width, s.height / rect.height);
      var dx = s.left + s.width / 2 - (rect.left + rect.width / 2);
      var dy = s.top + s.height / 2 - (rect.top + rect.height / 2);
      var insetX = Math.max((rect.width * scale - s.width) / 2 / scale, 0);
      var insetY = Math.max((rect.height * scale - s.height) / 2 / scale, 0);
      return {
        transform:
          "translate(" +
          dx.toFixed(1) +
          "px, " +
          dy.toFixed(1) +
          "px) scale(" +
          scale.toFixed(4) +
          ")",
        clipPath:
          "inset(" + insetY.toFixed(1) + "px " + insetX.toFixed(1) + "px)",
      };
    }
    var AT_REST = {
      transform: "translate(0px, 0px) scale(1)",
      clipPath: "inset(0px 0px)",
    };

    function stopAnimations() {
      if (img.getAnimations)
        img.getAnimations().forEach(function (a) {
          a.cancel();
        });
    }

    function hideSource(node) {
      if (hidden) hidden.style.visibility = "";
      hidden = node;
      if (hidden) hidden.style.visibility = "hidden";
    }

    function describe(i) {
      var item = items[i];
      count.textContent =
        String(i + 1).padStart(2, "0") +
        " / " +
        String(items.length).padStart(2, "0");
      text.textContent = "";
      if (item.caption) text.appendChild(document.createTextNode(item.caption));
      if (item.link)
        text.appendChild(
          el("a", { class: "u viewer__link", href: item.link.href }, [
            item.link.text + " ",
            arrow(),
          ]),
        );
      img.alt = item.alt || "";
    }

    function load(url) {
      img.src = url;
      return img.decode
        ? img.decode().catch(function () {})
        : Promise.resolve();
    }

    function loaded(node) {
      return node && node.complete && node.naturalWidth
        ? node.currentSrc || node.src
        : null;
    }

    function sharpen(url, token) {
      var full = new Image();
      full.src = url;
      (full.decode ? full.decode() : Promise.resolve()).then(
        function () {
          if (token === change) img.src = url;
        },
        function () {},
      );
    }

    function open(list, index, trigger) {
      items = list;
      current = index;
      opener = trigger || document.activeElement;
      var item = items[current];
      var rect = frameFor(item);
      var token = ++change;
      stopAnimations();
      describe(current);
      place(rect);
      img.style.opacity = "0";
      box.hidden = false;
      lockScroll(true);
      nextFrame(function () {
        box.classList.add("is-open");
      });
      closeBtn.focus({ preventScroll: true });

      // The photo on the page is already loaded: the viewer starts from it
      // and swaps to the original, same proportions, once that is ready.
      var quick = loaded(item.source);
      (quick ? load(quick) : load(item.url)).then(function () {
        if (token !== change) return;
        img.style.opacity = "";
        if (quick && quick !== item.url) sharpen(item.url, token);
        if (!motion || !img.animate) return;
        if (onScreen(item.source)) {
          hideSource(item.source);
          img.animate([asSource(item.source, rect), AT_REST], {
            duration: 720,
            easing: EASE_OUT,
          });
        } else {
          img.animate(
            [
              { opacity: 0, transform: "scale(0.97)" },
              { opacity: 1, transform: "none" },
            ],
            { duration: 600, easing: EASE_OUT },
          );
        }
      });
      [current + 1, current - 1].forEach(preload);
    }

    function preload(i) {
      var item = items[(i + items.length) % items.length];
      if (item) new Image().src = item.url;
    }

    // Moving between photos: a short cross-fade with a slight drift towards
    // the direction of travel. `from` is where a swipe left the photo.
    function show(i, direction, from) {
      current = (i + items.length) % items.length;
      var item = items[current];
      var token = ++change;
      hideSource(null);
      describe(current);
      [current + 1, current - 1].forEach(preload);

      var quick = loaded(item.source);
      var first = quick || item.url;
      var incoming = new Image();
      incoming.src = first;
      var ready = incoming.decode
        ? incoming.decode().catch(function () {})
        : Promise.resolve();

      function enter() {
        if (token !== change) return;
        stopAnimations();
        place(frameFor(item));
        img.src = first;
        if (first !== item.url) sharpen(item.url, token);
        if (!motion || !img.animate) return;
        img.animate(
          [
            { opacity: 0, transform: "translateX(" + direction * 24 + "px)" },
            { opacity: 1, transform: "none" },
          ],
          { duration: 520, easing: EASE_OUT },
        );
      }

      if (!motion || !img.animate) {
        ready.then(enter);
        return;
      }
      var start =
        typeof from === "string" && from ? from : "translate(0px, 0px)";
      var leave = img.animate(
        [
          { opacity: 1, transform: start },
          {
            opacity: 0,
            transform: start + " translateX(" + direction * -16 + "px)",
          },
        ],
        {
          duration: 200,
          easing: "cubic-bezier(0.4, 0, 1, 1)",
          fill: "forwards",
        },
      );
      Promise.all([ready, leave.finished.catch(function () {})]).then(enter);
    }

    // `from` is where dragging the photo left it (from a swipe up or down).
    function close(from) {
      if (typeof from !== "string") from = "";
      if (box.hidden || !box.classList.contains("is-open")) return;
      var token = ++change;
      var item = items[current];
      box.classList.remove("is-open");

      function finish() {
        if (token !== change) return;
        box.hidden = true;
        stopAnimations();
        hideSource(null);
        lockScroll(false);
        if (opener && opener.focus) opener.focus({ preventScroll: true });
      }

      if (!motion || !img.animate) {
        finish();
        return;
      }
      stopAnimations();
      var animation;
      if (onScreen(item.source)) {
        hideSource(item.source);
        var rest = from
          ? { transform: from, clipPath: AT_REST.clipPath }
          : AT_REST;
        animation = img.animate([rest, asSource(item.source, frameFor(item))], {
          duration: 620,
          easing: EASE_OUT,
          fill: "forwards",
        });
      } else {
        animation = img.animate(
          [
            { opacity: 1, transform: from || "none" },
            { opacity: 0, transform: (from ? from + " " : "") + "scale(0.97)" },
          ],
          { duration: 380, easing: EASE_OUT, fill: "forwards" },
        );
      }
      animation.finished.then(finish, finish);
    }

    closeBtn.addEventListener("click", close);
    prevBtn.addEventListener("click", function () {
      show(current - 1, -1);
    });
    nextBtn.addEventListener("click", function () {
      show(current + 1, 1);
    });
    stage.addEventListener("click", close);
    window.addEventListener("resize", function () {
      if (!box.hidden) place(frameFor(items[current]));
    });

    document.addEventListener("keydown", function (e) {
      if (box.hidden || !box.classList.contains("is-open")) return;
      if (e.key === "Escape") close();
      else if (e.key === "ArrowLeft") show(current - 1, -1);
      else if (e.key === "ArrowRight") show(current + 1, 1);
      else if (e.key === "Tab") {
        var focusables = Array.prototype.slice.call(
          box.querySelectorAll("button, a[href]"),
        );
        var at = focusables.indexOf(document.activeElement);
        e.preventDefault();
        focusables[
          (at + (e.shiftKey ? -1 : 1) + focusables.length) % focusables.length
        ].focus();
      }
    });

    // Touch: the photo follows the finger. Swiped sideways it gives way to
    // the next or previous one; pulled up or down far enough it returns to
    // its place on the page, the backdrop fading as it goes.
    var touch = null;
    function settle() {
      img.style.transform = "";
      backdrop.style.transition = "";
      backdrop.style.opacity = "";
      box.classList.remove("is-dragging");
    }
    box.addEventListener(
      "touchstart",
      function (e) {
        touch = null;
        if (e.touches.length !== 1 || !box.classList.contains("is-open"))
          return;
        if (e.target.closest(".viewer__btn, a")) return;
        touch = {
          x: e.touches[0].clientX,
          y: e.touches[0].clientY,
          dx: 0,
          dy: 0,
          axis: null,
        };
      },
      { passive: true },
    );
    box.addEventListener(
      "touchmove",
      function (e) {
        if (!touch) return;
        if (e.touches.length !== 1) {
          touch = null;
          settle();
          return;
        }
        var dx = e.touches[0].clientX - touch.x;
        var dy = e.touches[0].clientY - touch.y;
        if (!touch.axis) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) < 10) return;
          touch.axis = Math.abs(dx) > Math.abs(dy) ? "x" : "y";
          stopAnimations();
          backdrop.style.transition = "none";
          if (touch.axis === "y" && motion) box.classList.add("is-dragging");
        }
        e.preventDefault();
        touch.dx = dx;
        touch.dy = dy;
        if (!motion) return;
        if (touch.axis === "x") {
          img.style.transform =
            "translate(" + (dx * 0.6).toFixed(1) + "px, 0px)";
        } else {
          var pull = Math.min(Math.abs(dy) / window.innerHeight, 1);
          img.style.transform =
            "translate(0px, " +
            dy.toFixed(1) +
            "px) scale(" +
            (1 - pull * 0.3).toFixed(4) +
            ")";
          backdrop.style.opacity = String(
            Math.max(1 - pull * 1.6, 0.2).toFixed(3),
          );
        }
      },
      { passive: false },
    );
    box.addEventListener("touchend", function () {
      var t = touch;
      touch = null;
      if (!t || !t.axis) return;
      var moved = img.style.transform;
      if (t.axis === "x" && Math.abs(t.dx) > 50) {
        settle();
        show(current + (t.dx < 0 ? 1 : -1), t.dx < 0 ? 1 : -1, moved);
      } else if (t.axis === "y" && Math.abs(t.dy) > 90) {
        settle();
        close(moved);
      } else {
        settle();
        if (moved && img.animate)
          img.animate(
            [
              { transform: moved },
              { transform: "translate(0px, 0px) scale(1)" },
            ],
            { duration: 450, easing: EASE_OUT },
          );
      }
    });
    box.addEventListener("touchcancel", function () {
      touch = null;
      settle();
    });

    return { open: open };
  }

  /* ---------- home ---------- */

  // One photo at a time, whole, centred in the room above the name, with
  // the place it shows. A hairline fills while each photo is shown; a click
  // or tap on the left third goes back, anywhere else forward, and so do a
  // swipe and the arrow keys. With a mouse the pointer reads Prev or Next.
  // Photos load one at a time, the next one while the current is shown.
  // With `hold` the first photo stays until begin() is called (the opening
  // covers it meanwhile).
  function slideshow(hold) {
    var slides = (site.home && site.home.slides) || [];
    if (!slides.length) return null;
    var DURATION = 4800;
    var autoplay = motion && slides.length > 1;
    var frame = el("div", { class: "home__frame" });
    var stage = el("figure", { class: "home__stage" }, [frame]);
    var place = el("span");
    var count = el("span", { class: "home__count" });
    var fill = el("span");
    var progress = el(
      "span",
      {
        class: "home__progress" + (autoplay ? "" : " is-still"),
        "aria-hidden": "true",
      },
      [fill],
    );
    progress.style.setProperty("--slide", DURATION + "ms");
    var caption = el(
      "p",
      { class: "home__caption mono", "aria-live": "polite" },
      [place, progress, count],
    );
    var imgs = slides.map(function (slide) {
      return el("img", {
        alt: slide.caption || "",
        "data-src": "images/" + slide.src,
        decoding: "async",
      });
    });
    imgs.forEach(function (img) {
      frame.appendChild(img);
    });
    var current = -1;
    var wanted = -1;
    var timer = null;

    // Each photo loads in the size the room needs (see copyFor).
    function fetch(img) {
      if (!img.getAttribute("src")) {
        var image = photoAt(img.dataset.src);
        var r = image && image.w && image.h ? image.w / image.h : 1;
        var room = Math.min(
          stage.clientWidth || window.innerWidth,
          (stage.clientHeight || window.innerHeight) * r,
        );
        img.src = copyFor(img.dataset.src, image, room);
      }
      return img.decode
        ? img.decode().catch(function () {})
        : Promise.resolve();
    }

    function show(i) {
      i = (i + slides.length) % slides.length;
      wanted = i;
      clearTimeout(timer);
      fetch(imgs[i]).then(function () {
        if (wanted !== i) return; // a later tap won
        if (current > -1 && current !== i)
          imgs[current].classList.remove("is-current");
        imgs[i].classList.add("is-current");
        current = i;
        place.textContent = slides[i].caption || "";
        count.textContent = pad(i + 1) + " / " + pad(slides.length);
        run();
        fetch(imgs[(i + 1) % slides.length]);
      });
    }
    function run() {
      if (!autoplay || hold) return;
      clearTimeout(timer);
      progress.classList.remove("is-running");
      void progress.offsetWidth; // restarts the fill
      progress.classList.add("is-running");
      timer = setTimeout(next, DURATION);
    }
    function next() {
      if (document.hidden) {
        timer = setTimeout(next, 600);
        return;
      }
      show(current + 1);
    }
    show(0);

    function back(x) {
      var r = stage.getBoundingClientRect();
      return x - r.left < r.width / 3;
    }
    var swiped = false;
    var startX = null;
    var startY = null;
    stage.addEventListener(
      "touchstart",
      function (e) {
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      },
      { passive: true },
    );
    stage.addEventListener("touchend", function (e) {
      if (startX === null) return;
      var dx = e.changedTouches[0].clientX - startX;
      var dy = e.changedTouches[0].clientY - startY;
      startX = null;
      if (Math.abs(dx) < 40 || Math.abs(dx) < Math.abs(dy)) return;
      swiped = true;
      setTimeout(function () {
        swiped = false;
      }, 400);
      flash(e.changedTouches[0].clientX, e.changedTouches[0].clientY, dx < 0);
      show(current + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("click", function (e) {
      if (swiped) return;
      var forward = !back(e.clientX);
      if (!canHover) flash(e.clientX, e.clientY, forward);
      show(current + (forward ? 1 : -1));
    });
    document.addEventListener("keydown", function (e) {
      if (root.classList.contains("menu-open")) return;
      if (e.key === "ArrowLeft") show(current - 1);
      else if (e.key === "ArrowRight") show(current + 1);
    });

    // With a mouse the label follows the pointer; on a touch screen it shows
    // for a moment where the finger tapped or let go.
    var label = el("span", {
      class: "home__cursor mono",
      "aria-hidden": "true",
    });
    stage.appendChild(label);
    var hide = null;
    function moveLabel(x, y) {
      var r = stage.getBoundingClientRect();
      label.style.transform =
        "translate(" +
        (x - r.left).toFixed(0) +
        "px, " +
        (y - r.top).toFixed(0) +
        "px)";
    }
    function flash(x, y, forward) {
      label.textContent = forward ? "Next" : "Prev";
      label.classList.add("is-touch");
      moveLabel(x, y);
      label.classList.add("is-visible");
      clearTimeout(hide);
      hide = setTimeout(function () {
        label.classList.remove("is-visible");
      }, 650);
    }
    if (canHover) {
      stage.classList.add("has-cursor");
      stage.addEventListener("mousemove", function (e) {
        label.textContent = back(e.clientX) ? "Prev" : "Next";
        moveLabel(e.clientX, e.clientY);
        label.classList.add("is-visible");
      });
      stage.addEventListener("mouseleave", function () {
        label.classList.remove("is-visible");
      });
    }
    return {
      stage: stage,
      caption: caption,
      first: imgs[0],
      begin: function () {
        hold = false;
        if (current > -1) run();
      },
    };
  }

  // The opening: a single shot. The screen is dark, and the first slide is
  // in it, seen from close: a light finds it, the camera draws back slowly,
  // and the dark closes in around it until it is the photo in its place on
  // the page, with the page around it. The name lies over all of it, white
  // on the dark and ink outside, and never moves.
  //
  // `show` is the slideshow and `name` the heading of the page; arrive() is
  // called when the rest of the page can show. A click, a tap, a key or a
  // scroll starts the way back at once.
  function opening(show, name, arrive) {
    var GO = 2300; // when the camera starts to draw back for good
    var BACK = 2300; // how long that takes
    var LIGHT = 2900; // the light, from the first glow to all of the photo
    var slide = site.home.slides[0];
    var url = "images/" + slide.src;
    var image = photoAt(url);
    var shape = ratio(image);
    var at = (site.home.opening.focus || "50% 50%").split(" ").map(function (v) {
      return parseFloat(v) / 100;
    });
    var W = 0, H = 0;
    var from = null, to = null; // the photo, close up and in its place
    var over = false;

    function clamp(x) { return Math.min(Math.max(x, 0), 1); }
    function smooth(x) { x = clamp(x); return x * x * x * (x * (x * 6 - 15) + 10); }
    function mix(a, b, x) { return a + (b - a) * x; }

    var photo = el("img", { alt: "", fetchpriority: "high" });
    var edge = el("span", { class: "film__edge" });
    var frame = el("div", { class: "film__photo" }, [photo, edge]);
    var dark = el("canvas", { class: "film__dark" });
    var title = name.cloneNode(true);
    title.setAttribute("aria-hidden", "true");
    title.removeAttribute("aria-label");
    title.classList.add("film__name");
    var skip = el("button", { type: "button", class: "film__skip mono", text: "Skip" });
    var box = el("div", { class: "film" }, [frame, dark, title, skip]);

    // The dark around the light: black with a soft hole in the middle, drawn
    // once and then only moved and enlarged.
    var HOLE = 0.24; // of half its side
    function paint() {
      var tone = night();
      box.style.setProperty("--night", "rgb(" + tone + ")");
      dark.width = dark.height = 512;
      var ink = dark.getContext("2d");
      var glow = ink.createRadialGradient(256, 256, 0, 256, 256, 256 * HOLE);
      for (var i = 0; i <= 12; i++)
        glow.addColorStop(i / 12, "rgba(" + tone + "," + smooth(i / 12).toFixed(3) + ")");
      ink.fillStyle = glow;
      ink.fillRect(0, 0, 512, 512);
    }
    // It has the tone of the photo's own dark, so that no border shows
    // between the two: the darker part of the photo's edges, if it is dark.
    function night() {
      try {
        var N = 32;
        var c = document.createElement("canvas");
        c.width = c.height = N;
        var g = c.getContext("2d");
        g.drawImage(photo, 0, 0, N, N);
        var px = g.getImageData(0, 0, N, N).data;
        var around = [];
        for (var i = 0; i < N * N; i++) {
          var x = i % N, y = Math.floor(i / N);
          if (x && y && x < N - 1 && y < N - 1) continue;
          around.push([px[i * 4], px[i * 4 + 1], px[i * 4 + 2]]);
        }
        around.sort(function (a, b) { return a[0] + a[1] + a[2] - b[0] - b[1] - b[2]; });
        var tone = around[Math.floor(around.length / 3)];
        if (Math.max.apply(null, tone) <= 24) return tone.join(",");
      } catch (e) {} // opened from a file: the photo can't be read
      return "0,0,0";
    }

    function measure() {
      // without the room kept for the scrollbar, where there is one
      W = root.clientWidth;
      H = window.innerHeight;
      var upright = H > W;
      var w = upright ? Math.min(W * 1.62, H * 1.2 * shape) : H * 1.62 * shape;
      from = {
        w: w,
        x: W / 2 + (0.5 - at[0]) * w,
        y: H * (upright ? 0.4 : 0.45) + (0.5 - at[1]) * (w / shape),
      };
      to = place();
      frame.style.width = from.w + "px";
      frame.style.height = from.w / shape + "px";
      // reaches past the corners of the screen wherever the light is
      dark.side = Math.max(W, H) * 2.4;
      dark.style.width = dark.style.height = dark.side + "px";
      cover();
    }
    // where the slide is on the page
    function place() {
      var r = show.first.getBoundingClientRect();
      if (r.width) return { w: r.width, x: r.left + r.width / 2, y: r.top + r.height / 2 };
      // not loaded yet: as large as its room allows, in the middle
      r = show.stage.getBoundingClientRect();
      return {
        w: Math.min(r.width, r.height * shape),
        x: r.left + r.width / 2,
        y: r.top + r.height / 2,
      };
    }
    // the name in white, exactly over the one of the page
    function cover() {
      var n = name.getBoundingClientRect();
      Object.assign(title.style, {
        left: n.left + "px", top: n.top + "px", width: n.width + "px",
        fontSize: name.style.fontSize,
      });
    }

    /* the shot */
    var start = 0;
    var go = Infinity; // when the way back starts, in ms from the start
    var arrived = false;
    function step(time) {
      if (over) return;
      start = start || time;
      var ms = time - start;
      if (ms >= GO && go === Infinity) back(GO);
      // The page can still move under it, when the fonts come late: the
      // shot follows it, and ends only once it is there.
      var there = false;
      if (go !== Infinity) {
        var now = place();
        there = ["w", "x", "y"].every(function (k) {
          var off = now[k] - to[k];
          to[k] = Math.abs(off) < 0.3 ? now[k] : to[k] + off * 0.16;
          return to[k] === now[k];
        });
        cover();
      }

      // the camera drifts from the first moment, then draws back
      var x = clamp((ms - go) / BACK);
      var drift = 0.13 * (1 - Math.pow(1 - clamp(ms / 5200), 2));
      var e = mix(drift, 1, smooth(Math.pow(x, 0.85)));
      var w = Math.exp(mix(Math.log(from.w), Math.log(to.w), e));
      var u = from.w === to.w ? 1 - e : (w - to.w) / (from.w - to.w);
      var cx = mix(to.x, from.x, u), cy = mix(to.y, from.y, u);
      var h = w / shape;
      frame.style.transform =
        "translate3d(" + (cx - from.w / 2).toFixed(3) + "px," + (cy - from.w / shape / 2).toFixed(3) + "px,0) scale(" + (w / from.w).toFixed(5) + ")";

      // the light starts on one side of the photo and widens over it
      var lit = Math.max(smooth(ms / LIGHT), smooth((x * BACK) / 900));
      frame.style.opacity = Math.max(smooth(ms / 1500), smooth((x * BACK) / 500)).toFixed(3);
      var lx = cx + mix(0.17, 0, lit) * w, ly = cy + mix(-0.03, 0, lit) * h;
      dark.style.opacity = (1 - smooth((lit - 0.55) / 0.45)).toFixed(3);
      dark.style.transform =
        "translate3d(" + (lx - dark.side / 2).toFixed(1) + "px," + (ly - dark.side / 2).toFixed(1) + "px,0) scale(" + mix(1, 4.5, lit * lit).toFixed(4) + ")";

      // the dark closes in, from the edges of the screen to the photo's
      if (x > 0) {
        var k = smooth(Math.pow(clamp(x / 0.74), 0.9));
        edge.style.opacity = (1 - smooth((k - 0.78) / 0.22)).toFixed(3);
        box.style.clipPath =
          "inset(" + [
            Math.max(cy - h / 2, 0) * k,
            Math.max(W - cx - w / 2, 0) * k,
            Math.max(H - cy - h / 2, 0) * k,
            Math.max(cx - w / 2, 0) * k,
          ].map(function (v) { return v.toFixed(2) + "px"; }).join(" ") + ")";
        if (!arrived && x > 0.52) {
          arrived = true;
          root.classList.add("is-arriving");
          arrive();
        }
      }
      // it stays, unseen, until the slide under it has loaded
      if (x === 1 && there && (show.first.classList.contains("is-current") || ms - go > BACK + 4000)) done();
      else requestAnimationFrame(step);
    }

    function back(ms) {
      go = ms;
      // the page takes its final width, scrollbar included; it can't scroll
      // until the shot is over
      root.classList.add("is-landing");
      measure();
      title.classList.add("is-in");
      skip.classList.remove("is-in");
    }

    function done() {
      if (over) return;
      over = true;
      kinds.forEach(function (k) { window.removeEventListener(k, hurry, true); });
      window.removeEventListener("resize", resized);
      if (!arrived) arrive();
      box.remove();
      root.classList.remove("has-opening", "is-landing", "is-arriving");
      if ("scrollRestoration" in history) history.scrollRestoration = "auto";
      show.begin();
    }

    var kinds = ["click", "keydown", "wheel", "touchmove"];
    function hurry(e) {
      // shortcuts such as reload keep working
      if (e.type === "keydown" && (e.metaKey || e.ctrlKey || e.altKey || e.key === "Shift")) return;
      if (e.cancelable) e.preventDefault();
      e.stopPropagation();
      if (go !== Infinity) return;
      if (start) back(performance.now() - start);
      else GO = 0; // still loading: straight to the way back
    }
    kinds.forEach(function (k) {
      window.addEventListener(k, hurry, { capture: true, passive: false });
    });
    var width = window.innerWidth;
    function resized() {
      if (go === Infinity) measure();
      // the place has moved while the photo was on its way
      else if (window.innerWidth !== width) done();
      width = window.innerWidth;
    }
    window.addEventListener("resize", resized);

    // a reload further down the page starts again from the top
    if ("scrollRestoration" in history) history.scrollRestoration = "manual";
    window.scrollTo(0, 0);
    document.body.appendChild(box);
    measure();
    // The light copy, which the slide mostly needs too, is enough to start in
    // the dark; the large one goes over it as soon as it is there.
    photo.src = copyFor(url, image, Math.min(from.w, 1280 / (window.devicePixelRatio || 1)));
    var large = copyFor(url, image, from.w);
    if (large !== photo.getAttribute("src")) {
      var sharp = el("img", { alt: "", src: large, fetchpriority: "high" });
      sharp.decode().then(function () {
        if (!over) frame.insertBefore(sharp, edge);
      }, function () {});
    }

    function wait(ms) {
      return new Promise(function (go) { setTimeout(go, ms); });
    }
    var serif = document.fonts
      ? Promise.all([
          document.fonts.load('40px "Instrument Serif"', site.name),
          document.fonts.load('italic 40px "Instrument Serif"', site.name),
        ])
          .then(function () { return document.fonts.ready; })
          // the page fits its name again once the fonts are there: so does this
          .then(function () { if (!over && go === Infinity) measure(); })
          .catch(function () {})
      : Promise.resolve();
    // without the photo there is nothing to see: the page comes at once
    Promise.race([
      photo.decode(),
      wait(6000).then(function () { throw 0; }),
    ]).then(function () {
      paint();
      requestAnimationFrame(step);
      skip.classList.add("is-in");
      Promise.all([wait(1250), Promise.race([serif, wait(1800)])]).then(function () {
        title.classList.add("is-in");
      });
    }, done);
  }

  // The data of a photo (w, h, category…) from its path in images/.
  function photoAt(path) {
    var m = /^images\/([^/]+)\/([^/]+)$/.exec(path);
    if (!m) return null;
    if (m[1] === "archive")
      return (
        (site.archive || []).find(function (image) {
          return image.src === m[2];
        }) || null
      );
    var project = site.projects.find(function (p) {
      return p.slug === m[1];
    });
    return project
      ? project.images.find(function (image) {
          return image.src === m[2];
        }) || null
      : null;
  }

  // Wide screens: two small grids of photos either side of the frame.
  // Touch screens held upright, or narrower: one strip of them under the
  // caption. Every so often one gives way to another photo, uncovered from
  // the bottom up (on wide screens on alternate sides). Each links to its
  // category in the overview. They load only on screens where they show.
  function sideGrids(exclude) {
    var pool = [];
    (site.archive || []).forEach(function (image) {
      if (isPortrait(image))
        pool.push({
          url: src("archive", image),
          image: image,
          category: image.category,
        });
    });
    site.projects.forEach(function (project) {
      project.images.forEach(function (image) {
        if (isPortrait(image))
          pool.push({
            url: src(project.slug, image),
            image: image,
            category: project.category,
          });
      });
    });
    pool = pool.filter(function (item) {
      return exclude.indexOf(item.url) === -1;
    });
    for (var k = pool.length - 1; k > 0; k--) {
      var j = Math.floor(Math.random() * (k + 1));
      var t = pool[k];
      pool[k] = pool[j];
      pool[j] = t;
    }
    var next = 0;
    function take() {
      return pool[next++ % pool.length];
    }

    var cells = [];
    var stripCells = [];
    function grid(side, count, list) {
      var cellsHere = [];
      for (var n = 0; n < count; n++) {
        var cell = el("a", { class: "home__thumb", tabindex: "-1" });
        cell.style.setProperty("--i", list.length);
        list.push(cell);
        cellsHere.push(cell);
      }
      return el(
        "div",
        { class: "home__thumbs home__thumbs--" + side, "aria-hidden": "true" },
        cellsHere,
      );
    }
    var left = grid("left", 4, cells);
    var right = grid("right", 4, cells);
    var strip = grid("strip", 5, stripCells);

    function put(cell, animate) {
      var item = take();
      var img = el("img", { alt: "", decoding: "async" });
      img.src = copyFor(item.url, item.image, cell.clientWidth || 120);
      var ready = img.decode ? img.decode() : Promise.resolve();
      ready.then(
        function () {
          cell.href = "work.html?c=" + item.category;
          if (animate) img.className = "is-entering";
          cell.appendChild(img);
          if (!animate) return;
          nextFrame(function () {
            img.classList.add("is-shown");
          });
          setTimeout(function () {
            while (cell.children.length > 1) cell.removeChild(cell.firstChild);
          }, 1600);
        },
        function () {},
      );
    }

    var wide = window.matchMedia(
      "(min-width: 1000px) and (orientation: landscape)",
    );
    // touch screens only (not phones held sideways: no room for it)
    var narrow = window.matchMedia(
      "(hover: none) and (orientation: portrait), (hover: none) and (max-width: 999px) and (min-height: 501px)",
    );
    var filled = [];
    var timer = null;
    var turn = 0;
    var lastCell = -1;
    function fill(list) {
      if (filled.indexOf(list) !== -1) return;
      filled.push(list);
      list.forEach(function (cell) {
        put(cell, false);
      });
    }
    function update() {
      clearInterval(timer);
      var list = wide.matches ? cells : narrow.matches ? stripCells : null;
      if (!list) return;
      fill(list);
      if (!motion) return;
      timer = setInterval(function () {
        if (document.hidden) return;
        var i;
        if (list === cells) {
          i = (turn++ % 2 ? 4 : 0) + Math.floor(Math.random() * 4);
        } else {
          // never the same cell twice in a row
          i = Math.floor(Math.random() * (list.length - 1));
          if (i >= lastCell) i++;
          lastCell = i;
        }
        put(list[i], true);
      }, 1800);
    }
    wide.addEventListener("change", update);
    narrow.addEventListener("change", update);
    return { left: left, right: right, strip: strip, start: update };
  }

  /* ---------- home: below the opening ---------- */

  // A section heading: a rule drawn across the width, the title on the left,
  // a note on the right.
  function homeHead(id, title, note) {
    return el("header", { class: "h-head mono reveal" }, [
      el("h2", { id: id, text: title }),
      note ? el("span", { text: note }) : null,
    ]);
  }

  // The photo that stands for a project in the index: a wide one, which
  // reads best beside a line of text. The cover, unless it is upright: then
  // the project's first landscape.
  function wideOf(project) {
    var cover = coverOf(project);
    if (!isPortrait(cover)) return cover;
    return (
      project.images.find(function (image) {
        return !isPortrait(image);
      }) || cover
    );
  }

  // The projects as an index: number, title set large, category and year,
  // size. With a mouse, a wide photo of the line under the pointer follows
  // it, uncovered from the bottom up over the one before, and the other
  // titles fade back. Elsewhere each line ends with its own photo. On a
  // touch screen it unrolls as the line comes in, and the line crossing the
  // middle of the screen takes the hover look: its photo turns to colour
  // and settles, and a line is drawn under it.
  function homeProjects() {
    var preview =
      motion && canHover
        ? el("div", { class: "h-preview", "aria-hidden": "true" })
        : null;
    var covers = [];
    var rows = site.projects.map(function (project, i) {
      var image = wideOf(project);
      var url = src(project.slug, image);
      var cat = category(project.category);
      var link = el(
        "a",
        { class: "h-item", href: "project.html?p=" + project.slug },
        [
          el("span", { class: "h-item__index mono", text: pad(i + 1) }),
          el("span", { class: "h-item__title", text: project.title }),
          el("span", {
            class: "h-item__meta mono",
            text: (cat ? cat.title : project.category) + ", " + project.year,
          }),
          el("span", {
            class: "h-item__count mono",
            text: pad(project.images.length) + " images",
          }),
          preview
            ? null
            : el("span", { class: "h-item__thumb" }, [picture(url, "", image)]),
        ],
      );
      if (preview) {
        // the size is known before the file arrives, so the photo is never
        // drawn from a box of no height
        var img = el("img", {
          alt: "",
          decoding: "async",
          width: image.w,
          height: image.h,
          "data-src": copyFor(url, image, 320),
        });
        preview.appendChild(img);
        covers.push(img);
      }
      return el("li", { class: "h-row reveal" }, [link]);
    });
    var list = el(
      "ol",
      { class: "h-list" + (preview ? "" : " has-thumbs") },
      rows,
    );
    var section = el(
      "section",
      { class: "h-section h-projects", "aria-labelledby": "h-projects-title" },
      [
        homeHead("h-projects-title", "Projects", pad(site.projects.length)),
        list,
      ],
    );
    if (!motion) return section;

    if (!preview) {
      // Touch: the line whose middle is nearest the middle of the screen,
      // within its central third, is the one in view. Only classes change
      // here; CSS does the moving.
      list.classList.add("is-touch");
      var active = -1;
      onScroll(function () {
        var mid = window.innerHeight / 2;
        var best = -1,
          gap = window.innerHeight / 6;
        rows.forEach(function (row, i) {
          var r = row.getBoundingClientRect();
          var d = Math.abs(r.top + r.height / 2 - mid);
          if (d < gap) {
            gap = d;
            best = i;
          }
        });
        if (best === active) return;
        active = best;
        rows.forEach(function (row, i) {
          row.classList.toggle("is-active", i === active);
        });
        list.classList.toggle("has-active", active >= 0);
      });
      return section;
    }

    // The photos load as the index comes near, so the first one shown is
    // already there to be uncovered.
    var loaded = false;
    function load() {
      if (loaded) return;
      loaded = true;
      covers.forEach(function (img) {
        img.src = img.getAttribute("data-src");
      });
    }
    if (loader) {
      list.addEventListener("photo:load", load);
      loader.observe(list);
    } else load();

    // Each photo shown is uncovered on top of the ones before, which stay
    // whole underneath until it has covered them: the box is never left
    // half empty, however quickly the lines change. A photo is hidden by
    // its style and shown by its animation, which holds its end.
    var current = -1,
      stack = 0,
      clear = 0;
    function conceal(img) {
      if (img.uncover) img.uncover.cancel();
      img.uncover = null;
    }
    function showCover(i) {
      load();
      clearTimeout(clear);
      if (i === current) return;
      current = i;
      var img = covers[i];
      conceal(img);
      img.style.zIndex = ++stack;
      img.uncover = img.animate(
        [{ clipPath: "inset(100% 0 0 0)" }, { clipPath: "inset(0 0 0 0)" }],
        {
          duration: 900,
          easing: "cubic-bezier(0.16, 1, 0.3, 1)",
          fill: "forwards",
        },
      );
      img.uncover.onfinish = function () {
        if (covers[current] !== img) return;
        covers.forEach(function (other) {
          if (other !== img) conceal(other);
        });
      };
    }
    function hideCovers() {
      current = -1;
      clearTimeout(clear);
      // once the box has faded out, the next photo starts from nothing
      clear = setTimeout(function () {
        covers.forEach(conceal);
      }, 500);
    }

    document.body.appendChild(preview);
    var pointer = follower(preview, 0.035);
    list.querySelectorAll(".h-item").forEach(function (link, i) {
      link.addEventListener("mouseenter", function (e) {
        showCover(i);
        pointer.show(e);
      });
    });
    list.addEventListener("mousemove", pointer.move);
    list.addEventListener("mouseleave", function () {
      pointer.hide();
      hideCovers();
    });
    return section;
  }

  // A few photos from the archive (home.selection), at different sizes and
  // heights, drifting at their own pace as the page scrolls. Each opens full
  // screen, with a link to its category.
  function homeSelection() {
    var paths = (site.home && site.home.selection) || [];
    if (!paths.length) return null;
    var viewer = createViewer("Selection");
    var items = [];
    var pace = [-0.05, 0.06, -0.08, 0.05, -0.04, 0.08];
    var shots = [];
    paths.forEach(function (path) {
      var full = "images/" + path;
      var image = photoAt(full);
      if (!image) return;
      var cat = category(image.category);
      var img = picture(full, image.place || (cat ? cat.title : ""), image);
      var shot = el(
        "button",
        {
          type: "button",
          class: "h-shot reveal",
          "aria-label":
            "Open " + (image.place || "this photo") + " full screen",
        },
        [
          img,
          el("span", { class: "h-shot__caption mono", "aria-hidden": "true" }, [
            el("span", { text: cat ? cat.title : "" }),
            el("span", { text: image.place || "" }),
          ]),
        ],
      );
      var index = items.length;
      items.push({
        url: full,
        alt: img.alt,
        w: image.w,
        h: image.h,
        caption: image.place || "",
        link: cat ? { href: "work.html?c=" + cat.slug, text: cat.title } : null,
        source: img,
      });
      shot.addEventListener("click", function () {
        viewer.open(items, index, shot);
      });
      shots.push(shot);
    });
    if (!shots.length) return null;
    // phones move them less: the photos sit closer together
    onResize(function () {
      var scale = phoneQuery.matches ? 0.6 : 1;
      shots.forEach(function (shot, i) {
        shot.setAttribute(
          "data-speed",
          (pace[i % pace.length] * scale).toFixed(3),
        );
      });
      updateDrift();
    });
    drift(shots);

    var total = photosIn().length;
    return el(
      "section",
      { class: "h-section h-archive", "aria-labelledby": "h-archive-title" },
      [
        homeHead(
          "h-archive-title",
          "From the archive",
          pad(shots.length) + " / " + pad(total),
        ),
        el("div", { class: "h-shots" }, shots),
        el("a", { class: "h-more reveal", href: "work.html" }, [
          el("span", { class: "h-more__label" }, [
            document.createTextNode("See every "),
            el("em", { text: "photo" }),
          ]),
          el("sup", { class: "h-more__count mono", text: pad(total) }),
          arrow(),
        ]),
      ],
    );
  }

  // The closing line, its words lighting up as it rises, then whether new
  // work is welcome and the contacts.
  function homeOutro() {
    var text = site.home && site.home.statement;
    var words = [];
    var statement = text
      ? el(
          "p",
          { class: "h-outro__statement" },
          text
            .split(/\s+/)
            .filter(Boolean)
            .map(function (word) {
              var w = el("span", { class: "w", text: word + " " });
              words.push(w);
              return w;
            }),
        )
      : null;
    lightUp(words, 0.75);
    return el("section", { class: "h-outro", "aria-label": "Contact" }, [
      statement,
      el("div", { class: "h-outro__foot mono reveal" }, [
        site.info && site.info.availability
          ? el("p", {}, [
              el("span", { class: "status", text: site.info.availability }),
            ])
          : null,
        el("a", { class: "u", href: "mailto:" + site.email, text: site.email }),
        site.instagram
          ? el("a", {
              class: "u",
              href: site.instagram.url,
              target: "_blank",
              rel: "noopener",
              text: site.instagram.handle,
            })
          : null,
        el("a", { class: "h-outro__info", href: "info.html" }, [
          swap("Info", "Contact"),
          arrow(),
        ]),
      ]),
    ]);
  }

  // The photo above, the name across the width below (on upright screens on
  // two lines, the surname on the right); phones add the main links. Below
  // this first screen: the projects, a few photos and the contacts.
  function renderHome() {
    setTitle();
    var lines =
      site.nameLines && site.nameLines.length
        ? site.nameLines
        : site.name.split(" ");
    var half = Math.ceil(lines.length / 2);

    // The outer span sits in the layout; the inner one comes into focus on
    // arrival.
    var halves = [
      lines.slice(0, half).join(" "),
      lines.slice(half).join(" "),
    ].filter(Boolean);
    var name = el("h1", { class: "home__name", "aria-label": site.name }, []);
    halves.forEach(function (line, i) {
      if (i) name.appendChild(document.createTextNode(" "));
      name.appendChild(
        el(
          "span",
          {
            class: "home__line",
            "data-half": i ? "bottom" : "top",
            "aria-hidden": "true",
          },
          [
            el("span", {
              text: line,
              style: { transitionDelay: 0.15 + i * 0.14 + "s" },
            }),
          ],
        ),
      );
    });

    var film =
      motion &&
      root.classList.contains("has-opening") &&
      site.home &&
      site.home.opening;
    if (!film) root.classList.remove("has-opening");
    var show = slideshow(Boolean(film));
    var sides = sideGrids(
      ((site.home && site.home.slides) || []).map(function (slide) {
        return "images/" + slide.src;
      }),
    );
    var home = el("section", { class: "home" }, [
      sides.left,
      show && show.stage,
      sides.right,
      show && show.caption,
      sides.strip,
      name,
      el("nav", { class: "home__links mono", "aria-label": "Main" }, [
        el("a", { href: "work.html" }, [swap("Overview", "Images")]),
        el("a", { href: "projects.html" }, [swap("Projects", "Stories")]),
        el("a", { href: "info.html" }, [swap("Info", "Contact")]),
      ]),
    ]);
    app.appendChild(home);
    // below the opening: the projects, a few photos, the closing line
    [homeProjects(), homeSelection(), homeOutro()].forEach(function (part) {
      if (part) app.appendChild(part);
    });
    reveal(
      app.querySelectorAll(".h-head, .h-row, .h-shot, .h-more, .h-outro__foot"),
    );

    // The name fills the width, as far as the height allows: the photo
    // keeps most of the screen.
    var stacked = window.matchMedia(
      "(max-width: 700px), (orientation: portrait)",
    );
    onResize(function () {
      var h = window.innerHeight;
      fitWidth(
        name,
        name.clientWidth,
        h * (stacked.matches ? 0.15 : h < 500 ? 0.17 : 0.26),
      );
    });

    topbar({ note: site.info && site.info.availability });
    navigation("home");

    function arrive() {
      sides.start();
      document.querySelector('meta[name="theme-color"]').content = "#f7f6f2";
      home.classList.add("is-in");
    }
    if (film && show) opening(show, name, arrive);
    else nextFrame(arrive);
  }

  /* ---------- work: image grid of a category ---------- */

  // Wide screens: justified rows. Every photo in a row has the same height
  // and keeps its proportions, so portraits and landscapes sit side by side
  // without crops or ragged edges, and all rows stay close to one height
  // (--row in CSS).
  // Phones: one editorial column. Landscapes take the full width, portraits
  // a narrower one, alternately on the left and on the right, each photo
  // with a numbered caption.
  function renderWork() {
    var current = category(params.get("c"));

    var title = el("h1", { class: "visually-hidden" });
    var grid = el("div", { class: "work__grid" });
    // Measures --row, which CSS sets per screen size.
    var probe = el("span", { class: "work__probe", "aria-hidden": "true" });
    var viewer = createViewer("Overview");
    var items = [];
    var tiles = [];
    var ratios = [];

    // The tiles of a category, or of every category without a slug.
    function build(slug) {
      items = [];
      tiles = [];
      ratios = [];
      var portraits = 0;
      photosIn(slug).forEach(function (item, n) {
        var name = item.project
          ? item.project.title
          : category(item.image.category).title;
        var place = item.image.place;
        var img = picture(
          src(item.folder, item.image),
          name + (place ? ", " + place : ""),
          item.image,
          n < 10,
        );
        var side = isPortrait(item.image)
          ? portraits++ % 2
            ? "right"
            : "left"
          : "full";
        var tile = el(
          "button",
          {
            type: "button",
            class: "tile reveal",
            "data-side": side,
            "aria-label":
              "Open " + name + (place ? ", " + place : "") + " full screen",
          },
          [
            img,
            el("span", { class: "tile__caption mono", "aria-hidden": "true" }, [
              el("span", { text: String(n + 1).padStart(3, "0") }),
              el("span", {
                text: item.project ? item.project.title : place || name,
              }),
            ]),
          ],
        );
        tile.style.setProperty("--ar", ratio(item.image).toFixed(4));
        var index = items.length;
        items.push({
          url: src(item.folder, item.image),
          alt: img.alt,
          w: item.image.w,
          h: item.image.h,
          caption: item.project ? "" : place,
          link: item.project
            ? {
                href: "project.html?p=" + item.project.slug,
                text: item.project.title,
              }
            : null,
          source: img,
        });
        tile.addEventListener("click", function () {
          viewer.open(items, index, tile);
        });
        tiles.push(tile);
        ratios.push(ratio(item.image));
      });
      drift(tiles);
    }

    // A photo whose file has other proportions than data.js gives (see
    // picture()) takes its real place: the rows are laid out again.
    var relayout = 0;
    grid.addEventListener("photo:ratio", function (e) {
      var tile = e.target.closest(".tile");
      var i = tiles.indexOf(tile);
      if (i < 0) return;
      ratios[i] = e.detail.w / e.detail.h;
      items[i].w = e.detail.w;
      items[i].h = e.detail.h;
      tile.style.setProperty("--ar", ratios[i].toFixed(4));
      if (ratios[i] > 1) tile.setAttribute("data-side", "full");
      else if (tile.getAttribute("data-side") === "full")
        tile.setAttribute("data-side", "left");
      if (!relayout)
        relayout = requestAnimationFrame(function () {
          relayout = 0;
          laidOut = "";
          layout();
        });
    });

    // Phones, one column: as they pass, the portraits on the left trail a
    // little and those on the right run a little ahead.
    function speeds() {
      var on = phoneQuery.matches;
      tiles.forEach(function (tile) {
        var side = tile.getAttribute("data-side");
        tile.setAttribute(
          "data-speed",
          on
            ? side === "left"
              ? "-0.035"
              : side === "right"
                ? "0.035"
                : "0.015"
            : "0",
        );
      });
      updateDrift();
    }

    // The category filter: a bar that floats at the bottom of the screen
    // from the first scroll on. Choosing swaps the photos in place, without
    // leaving the page; the address follows, so Back returns to the last
    // one.
    var pill = el("span", { class: "dock__mark", "aria-hidden": "true" });
    var filterLinks = [{ key: null, label: "All", href: "work.html" }]
      .concat(
        site.categories.map(function (c) {
          return {
            key: c.slug,
            label: c.title,
            href: "work.html?c=" + c.slug,
          };
        }),
      )
      .map(function (f) {
        var link = el("a", { class: "dock__item", href: f.href, text: f.label });
        link.addEventListener("click", function (e) {
          if (
            e.metaKey ||
            e.ctrlKey ||
            e.shiftKey ||
            e.altKey ||
            e.button !== 0
          )
            return;
          e.preventDefault();
          select(f.key, true);
        });
        return { link: link, key: f.key };
      });
    var dock = el("div", { class: "dock" }, [
      el(
        "nav",
        { class: "dock__nav", "aria-label": "Filter by category" },
        [pill].concat(
          filterLinks.map(function (f) {
            return f.link;
          }),
        ),
      ),
    ]);

    // The soft pill moves to the chosen one.
    function slide(instant) {
      var on = dock.querySelector("[aria-current]");
      if (!on || !on.offsetWidth) return;
      if (instant) pill.style.transition = "none";
      pill.style.width = on.offsetWidth + "px";
      pill.style.transform = "translateX(" + on.offsetLeft + "px)";
      if (instant) {
        void pill.offsetWidth;
        pill.style.transition = "";
      }
    }

    var count = null;
    function mark(instant) {
      var key = current ? current.slug : null;
      filterLinks.forEach(function (f) {
        if (f.key === key) f.link.setAttribute("aria-current", "page");
        else f.link.removeAttribute("aria-current");
      });
      title.textContent = current ? "Overview: " + current.title : "Overview";
      setTitle(current ? current.title : "Overview");
      if (count) count.textContent = pad(tiles.length);
      slide(instant);
    }

    var swapping = null;
    function select(slug, push) {
      var next = category(slug);
      if ((next && next.slug) === (current && current.slug)) return;
      current = next;
      if (push)
        history.pushState(
          { c: slug },
          "",
          slug ? "work.html?c=" + slug : "work.html",
        );
      clearTimeout(swapping);
      function swap() {
        // below the start of the grid, the page returns to the top first
        smooth.stop();
        if (window.scrollY > section.offsetTop + grid.offsetTop)
          window.scrollTo(0, 0);
        build(current && current.slug);
        laidOut = "";
        layout();
        mark();
        reveal(tiles);
        grid.classList.remove("is-swapping");
      }
      mark();
      if (!motion) {
        swap();
        return;
      }
      grid.classList.add("is-swapping");
      swapping = setTimeout(swap, 260);
    }
    window.addEventListener("popstate", function () {
      select(new URLSearchParams(window.location.search).get("c"), false);
    });

    // Groups the tiles into rows; each tile then grows in proportion to its
    // ratio (--ar), so the photos of a row share one height.
    var laidOut = "";
    function layout() {
      var column = phoneQuery.matches;
      var style = window.getComputedStyle(grid);
      var width =
        grid.clientWidth -
        parseFloat(style.paddingLeft) -
        parseFloat(style.paddingRight);
      var gap = parseFloat(style.rowGap) || 0;
      var target = probe.offsetHeight;
      var key = column ? "column" : width + "/" + target;
      if (!column && (!width || !target)) return;
      if (laidOut === key) return;
      laidOut = key;

      grid.classList.toggle("is-column", column);
      grid.textContent = "";
      grid.appendChild(probe);
      if (column) {
        tiles.forEach(function (tile) {
          grid.appendChild(tile);
        });
      } else {
        var rows = rowsFor(ratios, width, gap, target);
        rows.forEach(function (r, k) {
          var row = el("div", { class: "work__row" }, tiles.slice(r[0], r[1]));
          var sum = ratios.slice(r[0], r[1]).reduce(function (a, b) {
            return a + b;
          }, 0);
          var last = k === rows.length - 1;
          if (last && (width - gap * (r[1] - r[0] - 1)) / sum > target)
            row.classList.add("is-last");
          grid.appendChild(row);
        });
      }
      speeds();
    }
    var resizing = false;
    window.addEventListener("resize", function () {
      if (resizing) return;
      resizing = true;
      requestAnimationFrame(function () {
        resizing = false;
        layout();
      });
    });

    build(current && current.slug);
    grid.appendChild(probe);
    var section = el("section", { class: "work" }, [title, grid]);
    app.appendChild(section);
    count = pageHead(section, grid, "Overview", tiles.length);
    document.body.appendChild(dock);
    layout();
    reveal(tiles);

    topbar();
    navigation("overview");
    mark(true);
    onResize(function () {
      slide(true);
    });

    // The bar comes in with the first scroll and then stays, also when a
    // choice brings the page back to the top; at once if a category is
    // already chosen or the page is too short to scroll. It makes way for
    // the credit at the end.
    var called = Boolean(current);
    var end = false;
    function showDock() {
      var still = root.scrollHeight <= window.innerHeight + 24;
      if (still || window.scrollY > 24) called = true;
      dock.classList.toggle("is-shown", called && (!end || still));
    }
    onScroll(showDock);
    showDock();
    var foot = app.querySelector(".credit");
    if (foot && "IntersectionObserver" in window)
      new IntersectionObserver(function (entries) {
        end = entries[0].isIntersecting;
        showDock();
      }).observe(foot);
  }

  /* ---------- projects index ---------- */

  function renderProjects() {
    setTitle("Projects");
    var list = el("section", { class: "projects", "aria-label": "Projects" });
    list.style.setProperty("--count", Math.min(site.projects.length, 4));

    site.projects.forEach(function (project, i) {
      var cover = coverOf(project);
      var c = category(project.category);
      var media = el("div", { class: "card__media" }, [
        picture(src(project.slug, cover), "", cover, i < 4),
      ]);
      var card = el(
        "a",
        { class: "card reveal", href: "project.html?p=" + project.slug },
        [
          media,
          // phones: number, then category, year and number of photos
          el("p", { class: "card__info mono", "aria-hidden": "true" }, [
            el("span", { text: pad(i + 1) }),
            el("span", {
              text:
                [c && c.title, project.year].filter(Boolean).join(", ") +
                " — " +
                project.images.length +
                " Images",
            }),
          ]),
          el("p", { class: "card__meta" }, [
            el("span", { class: "card__title", text: project.title }),
            arrow(),
          ]),
        ],
      );

      // The cover turns from black and white to colour on hover; a click (or
      // a tap) brings the colour in first, then opens the project, the cover
      // growing into the project's opening photo.
      card.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        if (card.classList.contains("is-active")) return;
        card.classList.add("is-active");
        media.style.viewTransitionName = "project-cover";
        setTimeout(
          function () {
            navigate(card.href);
          },
          motion ? 520 : 0,
        );
      });
      list.appendChild(card);
    });

    app.appendChild(list);
    pageHead(app, list, "Projects", site.projects.length);
    reveal(list.children);

    // Touch screens, where nothing is hovered: the cover crossing the middle
    // of the screen turns to colour.
    if (!canHover && "IntersectionObserver" in window) {
      var middle = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            e.target.classList.toggle("is-focus", e.isIntersecting);
          });
        },
        { rootMargin: "-40% 0px -40% 0px" },
      );
      list.querySelectorAll(".card").forEach(function (card) {
        middle.observe(card);
      });
    }
    // Back from a project, the covers are black and white again.
    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      list.querySelectorAll(".card").forEach(function (c) {
        c.classList.remove("is-active");
        c.querySelector(".card__media").style.viewTransitionName = "";
      });
    });

    topbar();
    navigation("projects");
  }

  /* ---------- single project ---------- */

  // The next project follows the scroll. As it comes into view the rule
  // draws across, the strip of photos glides in from the right while each
  // frame opens out from a narrower one, one after another, and the letters
  // of the title rise one by one. CSS reads --open (0 to 1, eased and
  // smoothed here, so it glides even when the page jumps) and --x, where
  // the strip is. The title leans a little towards the pointer, or the
  // finger on a touch screen, and the strip the other way. Once it is fully
  // in view on a touch screen, it takes the look a mouse gives it on hover.
  function nextMotion(link, track, foot) {
    if (!motion) {
      link.style.setProperty("--open", "1");
      return;
    }
    var target = 0,
      shown = 0,
      tx = 0,
      ty = 0,
      px = 0,
      py = 0,
      last = 0,
      running = false;
    function frame(now) {
      var dt = last ? Math.min(now - last, 64) : 16;
      last = now;
      var k = 1 - Math.exp(-dt / 130);
      shown += (target - shown) * k;
      px += (tx - px) * k;
      py += (ty - py) * k;
      var open = 1 - Math.pow(1 - shown, 3);
      // the strip starts a third of the way in from the right and ends at
      // the left edge, or with its last photo at the right edge if longer
      var from = room * 0.35;
      var to = Math.min(0, room - length);
      link.style.setProperty("--open", open.toFixed(4));
      link.style.setProperty(
        "--x",
        (from + (to - from) * open).toFixed(1) + "px",
      );
      foot.style.translate = px.toFixed(1) + "px " + py.toFixed(1) + "px";
      track.parentNode.style.translate = (-px * 0.5).toFixed(1) + "px 0px";
      if (!canHover) link.classList.toggle("is-active", open > 0.97);
      var moving =
        Math.abs(target - shown) > 0.0005 ||
        Math.abs(tx - px) > 0.05 ||
        Math.abs(ty - py) > 0.05;
      if (moving) requestAnimationFrame(frame);
      else running = false;
    }
    var room = 0,
      length = 0;
    function measure() {
      room = track.parentNode.clientWidth;
      length = track.scrollWidth;
      update();
    }
    function update() {
      var r = link.getBoundingClientRect();
      // 0 as its top enters the screen, 1 once most of it is in view
      var seen = (window.innerHeight - r.top) / (r.height * 0.95);
      target = Math.min(Math.max(seen, 0), 1);
      if (running) return;
      running = true;
      last = 0;
      requestAnimationFrame(frame);
    }
    function lean(x, y) {
      var r = link.getBoundingClientRect();
      tx = ((x - r.left) / r.width - 0.5) * 28;
      ty = ((y - r.top) / r.height - 0.5) * 18;
      update();
    }
    function rest() {
      tx = ty = 0;
      update();
    }
    onScroll(update);
    onResize(measure);
    link.addEventListener("mousemove", function (e) {
      if (canHover) lean(e.clientX, e.clientY);
    });
    link.addEventListener("mouseleave", rest);
    function touch(e) {
      if (e.touches.length) lean(e.touches[0].clientX, e.touches[0].clientY);
    }
    link.addEventListener("touchstart", touch, { passive: true });
    link.addEventListener("touchmove", touch, { passive: true });
    link.addEventListener("touchend", rest);
    link.addEventListener("touchcancel", rest);
  }

  function renderProject() {
    var position = site.projects.findIndex(function (p) {
      return p.slug === params.get("p");
    });
    if (position === -1) {
      setTitle("Not found");
      app.appendChild(
        el("section", { class: "not-found" }, [
          el("p", { class: "mono", text: "This project does not exist." }),
          el("a", {
            class: "pill",
            href: "projects.html",
            text: "All projects",
          }),
        ]),
      );
      topbar();
      navigation("projects");
      return;
    }

    var project = site.projects[position];
    var next = site.projects[(position + 1) % site.projects.length];
    var c = category(project.category);
    var images = project.images;
    setTitle(project.title);

    var viewer = createViewer(project.title);
    var items = images.map(function (image, i) {
      return {
        url: src(project.slug, image),
        alt: project.title + " — image " + (i + 1),
        w: image.w,
        h: image.h,
        source: null,
      };
    });
    function openAt(index, trigger) {
      viewer.open(items, index, trigger);
    }

    var opening = images[0];
    var heroImg = picture(
      src(project.slug, opening),
      project.title,
      { focus: opening.focus },
      true,
    );
    items[0].source = heroImg;
    var hero = el(
      "button",
      {
        type: "button",
        class: "p-hero",
        "aria-label": "Open " + project.title + " full screen",
      },
      [
        el("div", { class: "p-hero__media" }, [heroImg]),
        letters("h1", "p-hero__title", project.title),
        el("span", { class: "p-hero__meta mono", "aria-hidden": "true" }, [
          c ? el("span", { text: c.title }) : null,
          el("span", { text: String(project.year) }),
          el("span", { text: images.length + " Images" }),
        ]),
      ],
    );
    hero.addEventListener("click", function () {
      openAt(0, hero);
    });

    var details = [
      ["Category", c && c.title],
      ["Year", project.year],
      ["Location", project.location],
      ["Client", project.client],
    ]
      .concat(project.credits || [])
      .filter(function (row) {
        return row[1];
      });

    var info = el("section", { class: "p-info" }, [
      el("p", {
        class: "p-info__text reveal",
        text: project.description || "",
      }),
      el(
        "dl",
        { class: "p-info__details mono" },
        details.map(function (row) {
          return el("div", { class: "reveal" }, [
            el("dt", { text: row[0] }),
            el("dd", { text: row[1] }),
          ]);
        }),
      ),
    ]);

    // Landscapes take the full width. Portraits sit in pairs, scaled to the
    // same height so neither is cropped; a portrait marked `solo`, or without
    // a portrait to pair with, is centred on its own.
    var gallery = el("section", { class: "p-gallery", "aria-label": "Images" });
    for (var i = 1; i < images.length; i++) {
      var image = images[i];
      var partner = images[i + 1];
      if (!isPortrait(image)) {
        gallery.appendChild(frame(i, "frame is-wide"));
      } else if (
        image.solo ||
        !partner ||
        !isPortrait(partner) ||
        partner.solo
      ) {
        gallery.appendChild(frame(i, "frame is-single"));
      } else {
        var pair = [frame(i, "frame"), frame(i + 1, "frame")];
        // Widths follow the proportions, so both photos share one height.
        pair.forEach(function (button, n) {
          button.style.flexGrow = String(ratio(images[i + n]));
        });
        gallery.appendChild(el("div", { class: "p-pair" }, pair));
        i++;
      }
    }

    function frame(index, cls) {
      var img = picture(
        items[index].url,
        items[index].alt,
        images[index],
        false,
      );
      items[index].source = img;
      var button = el(
        "button",
        {
          type: "button",
          class: cls + " reveal",
          "aria-label": "Open image " + (index + 1) + " full screen",
        },
        [img],
      );
      button.addEventListener("click", function () {
        openAt(index, button);
      });
      return button;
    }

    // Shown on hover with a mouse; on phones always, above the title.
    var nextCover = coverOf(next);
    // The next project: a rule with its number, a strip of its photos and
    // its title set large, with category, year and size (see nextMotion()).
    var nextIndex = site.projects.indexOf(next);
    var picks = [nextCover]
      .concat(
        next.images.filter(function (image) {
          return image !== nextCover;
        }),
      )
      .slice(0, 5);
    var track = el(
      "span",
      { class: "p-next__track" },
      picks.map(function (image, i) {
        var shot = el("span", { class: "p-next__shot" }, [
          el("img", {
            src: copyFor(src(next.slug, image), image, 420),
            alt: "",
            loading: "lazy",
            decoding: "async",
          }),
        ]);
        shot.style.setProperty("--i", i);
        shot.style.aspectRatio = ratio(image).toFixed(4);
        return shot;
      }),
    );
    // each letter rises on its own: --c runs from 0 (first) to 1 (last)
    var chars = next.title.replace(/\s+/g, " ").split("");
    var nextTitle = el("span", { class: "p-next__title" });
    var word = null;
    chars.forEach(function (char, i) {
      if (char === " ") {
        nextTitle.appendChild(document.createTextNode(" "));
        word = null;
        return;
      }
      if (!word) {
        word = el("span", { class: "p-next__word" });
        nextTitle.appendChild(word);
      }
      var c = el("span", { class: "p-next__char", text: char });
      c.style.setProperty(
        "--c",
        (i / Math.max(chars.length - 1, 1)).toFixed(3),
      );
      word.appendChild(c);
    });
    var nextCat = category(next.category);
    var nextFoot = el("span", { class: "p-next__foot" }, [
      nextTitle,
      el("span", {
        class: "p-next__meta mono",
        text:
          (nextCat ? nextCat.title : next.category) +
          ", " +
          next.year +
          " — " +
          pad(next.images.length) +
          " images",
      }),
      el("span", { class: "p-next__go" }, [arrow()]),
    ]);
    var nextLink = el(
      "a",
      {
        class: "p-next",
        href: "project.html?p=" + next.slug,
        "aria-label": "Next project: " + next.title,
      },
      [
        el("span", { class: "p-next__head mono" }, [
          el("span", { text: "Next project" }),
          el("span", {
            text: pad(nextIndex + 1) + " / " + pad(site.projects.length),
          }),
        ]),
        el("span", { class: "p-next__strip" }, [track]),
        nextFoot,
      ],
    );

    app.appendChild(hero);
    app.appendChild(info);
    app.appendChild(gallery);
    app.appendChild(nextLink);

    nextFrame(function () {
      hero.classList.add("is-in");
    });
    reveal(info.querySelectorAll(".reveal"));
    reveal(gallery.querySelectorAll(".reveal"));
    nextMotion(nextLink, track, nextFoot);

    topbar({ media: hero });
    navigation("projects");

    // How far through the project, as a hairline along the top.
    var progress = el("div", { class: "progress", "aria-hidden": "true" });
    document.body.appendChild(progress);
    onScroll(function () {
      var total = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.setProperty(
        "--progress",
        total > 0 ? Math.min(window.scrollY / total, 1).toFixed(4) : "0",
      );
    });
  }

  /* ---------- info ---------- */

  function renderInfo() {
    setTitle("Info");
    var info = site.info;

    function link(href, text, external) {
      return el("a", {
        class: "u",
        href: href,
        target: external ? "_blank" : null,
        rel: external ? "noopener" : null,
        text: text,
      });
    }

    // Numbered sections: index, title in the display face, then the body,
    // whose first line is set large.
    var sectionCount = 0;
    function row(title, children) {
      return el("section", { class: "row" }, [
        el("p", {
          class: "row__index mono",
          "aria-hidden": "true",
          text: "(" + pad(++sectionCount) + ")",
        }),
        el("h2", { class: "row__title", text: title }),
        el("div", { class: "row__body" }, children),
      ]);
    }

    // Name, revealed line by line.
    var nameParts = site.name.split(" ");
    var name = el(
      "h1",
      { class: "about__name", "aria-label": site.name },
      nameParts.map(function (part) {
        return el("span", { class: "line", "aria-hidden": "true" }, [
          el("span", { text: part }),
        ]);
      }),
    );

    // Local time in the base city, refreshed every 30 seconds.
    var base = site.base || {};
    var clock = null;
    if (base.timeZone) {
      var time = el("span");
      var format = new Intl.DateTimeFormat("en-GB", {
        hour: "2-digit",
        minute: "2-digit",
        timeZone: base.timeZone,
      });
      var tick = function () {
        time.textContent = format.format(new Date());
      };
      tick();
      setInterval(tick, 30000);
      clock = el("span", {}, [base.city ? base.city + ", " : "", time]);
    }

    // Bio split into words that light up while scrolling, one paragraph per
    // item.
    var bio = el(
      "div",
      { class: "about__bio" },
      [].concat(info.bio || []).map(function (text) {
        return el(
          "p",
          {},
          text
            .split(/\s+/)
            .filter(Boolean)
            .map(function (word) {
              return el("span", { class: "w", text: word + " " });
            }),
        );
      }),
    );
    var words = bio.querySelectorAll(".w");

    var rows = [];
    (info.sections || []).forEach(function (section) {
      rows.push(
        row(
          section.title,
          (section.lines || [])
            .map(function (line, i) {
              return el("p", {
                class: i ? "row__line" : "row__lead",
                text: line,
              });
            })
            .concat(
              section.note
                ? [el("p", { class: "row__note", text: section.note })]
                : [],
            ),
        ),
      );
    });

    // Contacts close the page: a sentence on the work in italics on the
    // left; on the right the address, phone and Instagram, each under a small
    // label, and a short note. The local time sits at the top.
    var contactInfo = info.contact || {};
    var copy = null;
    if (navigator.clipboard) {
      copy = el("button", { type: "button", class: "copy mono", text: "Copy" });
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(site.email).then(
          function () {
            copy.textContent = "Copied";
            setTimeout(function () {
              copy.textContent = "Copy";
            }, 1600);
          },
          function () {
            window.location.href = "mailto:" + site.email;
          },
        );
      });
    }
    function entry(label, value, extra) {
      return el("div", { class: "contact__entry" }, [
        el("dt", { class: "mono", text: label }),
        el("dd", {}, [value, extra || null]),
      ]);
    }
    // The signature under the lead: written out, left to right, once it
    // comes into view and its typeface has loaded.
    var sign = el("p", {
      class: "contact__sign",
      "aria-hidden": "true",
      text: site.name,
    });
    if (motion && "IntersectionObserver" in window) {
      sign.classList.add("is-unwritten");
      var signWatch = new IntersectionObserver(
        function (entries) {
          if (!entries[0].isIntersecting) return;
          signWatch.disconnect();
          var font =
            document.fonts && document.fonts.load
              ? document.fonts.load("48px 'Ms Madi'")
              : Promise.resolve();
          font
            .then(null, function () {})
            .then(function () {
              sign.classList.add("is-writing");
            });
        },
        { threshold: 0.9 },
      );
      signWatch.observe(sign);
    }

    var contact = el(
      "section",
      { class: "contact", "aria-labelledby": "contact-title" },
      [
        el("div", { class: "contact__head mono" }, [
          el("h2", { id: "contact-title", text: "Contact" }),
          clock ? el("p", { class: "contact__time" }, [clock]) : null,
        ]),
        el("div", { class: "contact__body" }, [
          el("div", { class: "contact__intro" }, [
            contactInfo.lead
              ? el("p", {
                  class: "contact__lead reveal",
                  text: contactInfo.lead,
                })
              : null,
            sign,
          ]),
          el("div", { class: "contact__side reveal" }, [
            el("dl", { class: "contact__list" }, [
              entry("Email", link("mailto:" + site.email, site.email), copy),
              site.phone
                ? entry(
                    "Phone",
                    link(
                      "tel:" + site.phone.replace(/[^+\d]/g, ""),
                      site.phone,
                    ),
                  )
                : null,
              site.instagram
                ? entry(
                    "Instagram",
                    link(site.instagram.url, site.instagram.handle, true),
                  )
                : null,
            ]),
            contactInfo.note
              ? el("p", { class: "contact__note mono", text: contactInfo.note })
              : null,
          ]),
        ]),
      ],
    );

    var portrait = info.portrait
      ? picture(
          info.portrait.src,
          "Portrait of " + site.name,
          info.portrait,
          true,
        )
      : null;

    var about = el("section", { class: "about" }, [
      el("div", { class: "about__media" }, [portrait]),
      el("div", { class: "about__content" }, [
        el("header", { class: "about__head" }, [
          name,
          info.availability
            ? el("p", { class: "about__meta mono" }, [
                el("span", { class: "status", text: info.availability }),
              ])
            : null,
        ]),
        bio,
        el("div", { class: "about__rows" }, rows),
      ]),
    ]);

    app.appendChild(about);
    app.appendChild(contact);

    // The name fits its column, however long it is.
    var nameLines = Array.prototype.slice.call(name.querySelectorAll(".line"));
    onResize(function () {
      fitLines(name, nameLines, name.parentNode.clientWidth);
    });

    reveal(contact.querySelectorAll(".reveal"));

    // Opening reveal of the portrait and the name.
    nextFrame(function () {
      about.classList.add("is-in");
    });

    // Rows draw their rule and fade in when they enter the viewport.
    reveal(about.querySelectorAll(".row"));

    // Scroll effects: bio words light up, the portrait slowly zooms out.
    lightUp(Array.prototype.slice.call(words), 0.72);
    if (motion && portrait) {
      onScroll(function () {
        var vh = window.innerHeight;
        var r = about.getBoundingClientRect();
        var progress = Math.min(
          Math.max(-r.top / Math.max(r.height - vh, 1), 0),
          1,
        );
        portrait.style.setProperty(
          "--zoom",
          (1.12 - 0.12 * progress).toFixed(4),
        );
      });
    }

    topbar({ media: about.querySelector(".about__media") });
    navigation("info");
  }

  /* ---------- boot ---------- */

  pageTransitions();
  smoothScroll();
  // iOS shows :active (the press on a photo) only with a touch listener
  document.addEventListener("touchstart", function () {}, { passive: true });

  // Photos are not offered for saving: no browser menu on a photo (right
  // click, or a long press on a phone), no dragging one out, no saving the
  // page with them. The CSS also keeps the pointer off the photos.
  var PHOTO_AREAS =
    "img, .tile, .home__stage, .home__thumb, .card__media, .frame, .p-hero__media, .p-next, .about__media, .viewer, .h-shot, .h-item__thumb";
  document.addEventListener("contextmenu", function (e) {
    if (e.target.closest && e.target.closest(PHOTO_AREAS)) e.preventDefault();
  });
  document.addEventListener("dragstart", function (e) {
    if (e.target.closest && e.target.closest(PHOTO_AREAS)) e.preventDefault();
  });
  document.addEventListener("keydown", function (e) {
    if (
      (e.metaKey || e.ctrlKey) &&
      !e.altKey &&
      (e.key === "s" || e.key === "S")
    )
      e.preventDefault();
  });
  (
    ({
      home: renderHome,
      work: renderWork,
      projects: renderProjects,
      project: renderProject,
      info: renderInfo,
    })[page] || renderHome
  )();

  // Touch screens: the words that change with a mouse on hover (Info ->
  // Contact) change under the finger, and the main links change once by
  // themselves when they first come into view.
  if (!canHover) {
    var swapped = function (node, ms) {
      node.classList.add("is-swapped");
      setTimeout(function () {
        node.classList.remove("is-swapped");
      }, ms);
    };
    document.addEventListener(
      "touchstart",
      function (e) {
        var link = e.target.closest && e.target.closest("a, button");
        if (link && link.querySelector(".swap")) swapped(link, 900);
      },
      { passive: true },
    );
    if (motion && "IntersectionObserver" in window) {
      var hint = new IntersectionObserver(
        function (entries) {
          entries.forEach(function (e) {
            if (!e.isIntersecting) return;
            hint.unobserve(e.target);
            var order = Array.prototype.indexOf.call(
              e.target.parentNode.children,
              e.target,
            );
            setTimeout(function () {
              swapped(e.target, 1500);
            }, 2200 + order * 160);
          });
        },
        { threshold: 1 },
      );
      document
        .querySelectorAll(".home__links a, .h-outro__info")
        .forEach(function (node) {
          hint.observe(node);
        });
    }
  }
})();
