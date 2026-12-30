/*
 * Renders every page from the content in js/data.js (window.SITE) and runs
 * everything that moves: page transitions, smooth scrolling, the overview
 * filter and grid, the full-screen viewer and the scroll effects. The home
 * page is in js/home.js. Plain JavaScript, no dependencies: <body data-page>
 * says which page to render (see "boot" at the end).
 */
(function () {
  "use strict";

  var site = window.SITE;
  var say = window.LANG.say;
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

  // Text that slides to a second label on hover (name -> Homepage); on touch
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

  // The address of a project. Coming from one of its photos, `photo`, the page
  // opens on that one, so the photo that was clicked is always there.
  function projectHref(project, photo) {
    return (
      "project.html?p=" +
      project.slug +
      (photo && photo !== project.cover
        ? "&photo=" + photo.replace(/\.\w+$/, "")
        : "")
    );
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
  // { folder, image, title, project, index }; those of `site.singles` have no
  // project. The projects are woven together one
  // photo at a time, so a single story never fills the screen. Films stay on
  // their own page.
  //
  // A project's photos are taken at even positions first, then odd ones: the
  // two halves of a pair on the project page are always neighbours in the
  // list, and this keeps them apart in the grid, where they would read as a
  // repetition.
  function photosIn(slug) {
    var sources = projectsIn(slug)
      .filter(function (project) {
        return !project.film;
      })
      .map(function (project) {
        var photos = project.images.map(function (image, i) {
          return {
            folder: project.slug,
            image: image,
            title: project.title,
            project: project,
            index: i,
          };
        });
        // the cover first: the page begins with the best of every project
        var cover = photos.filter(function (p) {
          return p.image === coverOf(project);
        });
        photos = photos.filter(function (p) {
          return p.image !== coverOf(project);
        });
        return cover
          .concat(
            photos.filter(function (p) {
              return p.index % 2 === 0;
            }),
          )
          .concat(
            photos.filter(function (p) {
              return p.index % 2 === 1;
            }),
          );
      });

    // the single photos, a series after every other project
    site.singles.forEach(function (series, n) {
      var photos = series.images
        .filter(function (image) {
          return !slug || image.category === slug;
        })
        .map(function (image, i) {
          return { folder: "overview", image: image, title: series.title, index: i };
        });
      sources.splice(Math.min(n * 3 + 2, sources.length), 0, photos);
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

  // The smallest copy of all, for the contact sheet of the overview.
  function tiny(url, image) {
    return image.w > 320
      ? url.replace(/([^/]+)\.\w+$/, "320/$1.webp")
      : url;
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
        img.sizes = width ? Math.ceil(width) + "px" : img.room || "100vw";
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

  // The Instagram mark, as thin as the other lines of the site.
  function instagram() {
    var svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("class", "instagram");
    svg.innerHTML =
      '<rect x="1.5" y="1.5" width="21" height="21" rx="6"/>' +
      '<circle cx="12" cy="12" r="5"/>' +
      '<circle class="instagram__dot" cx="18" cy="6" r="0.9"/>';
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
      var known = drifters.some(function (d) {
        return d.node === node;
      });
      if (known) return;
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
        [swap(site.name, "Home")],
      ),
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

  // The end of every page: a small "designed by" line, and an arrow that
  // goes back to the top.
  function credit(cls) {
    if (!site.credit) return null;
    var up = el(
      "button",
      { type: "button", class: "up", "aria-label": say("Back to top") },
    );
    up.innerHTML =
      '<svg viewBox="0 0 16 30" aria-hidden="true">' +
      '<path d="M8 29.5V1M1.5 7.5 8 1l6.5 6.5"/></svg>';
    up.addEventListener("click", function () {
      smooth.stop();
      window.scrollTo({ top: 0, behavior: motion ? "smooth" : "instant" });
    });
    return el("div", { class: "credit mono" + (cls ? " " + cls : "") }, [
      up,
      el("a", {
        class: "u",
        href: site.credit.url,
        target: "_blank",
        rel: "noopener",
        text: site.credit.label,
      }),
    ]);
  }

  // IT / EN: the language in use in full colour, a click changes it.
  function languages(cls) {
    var lang = window.LANG;
    return el(
      "div",
      { class: "lang mono " + cls, role: "group", "aria-label": "Lingua / Language" },
      lang.all.map(function (code) {
        var button = el(
          "button",
          {
            type: "button",
            class: "lang__one",
            lang: code,
            "aria-label": lang.names[code],
            "aria-pressed": String(code === lang.code),
          },
          [el("span", { text: code })],
        );
        button.addEventListener("click", function () {
          lang.change(code);
        });
        return button;
      }),
    );
  }

  // Main navigation: Home, Overview, Projects, Behind the scenes and Contact,
  // which is the end of the home page. Wide screens: links on the right of the top bar.
  // Phones: Menu in the top bar unrolls a full-screen, numbered index with
  // the contacts. Returns close(), to put the index away.
  function navigation(current) {
    var items = [
      { href: "index.html", label: "Home", key: "home" },
      {
        href: "work.html",
        label: say("Overview"),
        key: "overview",
        count: photosIn().length,
      },
      {
        href: "projects.html",
        label: say("Projects"),
        key: "projects",
        count: site.projects.length,
      },
      { href: "bts.html", label: site.bts.title, key: "bts" },
      { href: "index.html#contact", label: say("Contact"), key: "contact" },
    ];

    // The menu of phones has the contacts at its foot already.
    var pages = items.filter(function (item) {
      return item.key !== "contact";
    });
    var links = pages.map(function (item, i) {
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
        ? el(
            "a",
            {
              class: "menu__instagram",
              href: site.instagram.url,
              target: "_blank",
              rel: "noopener",
              "aria-label": "Instagram, " + site.instagram.handle,
            },
            [instagram()],
          )
        : null,
      el("span", { class: "menu__date", text: today() }),
    ]);
    foot.style.setProperty("--i", pages.length);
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

    var label = el("span", { text: say("Menu") });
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
    bar.appendChild(languages("topbar__lang"));
    bar.appendChild(button);

    var open = false;
    var closing = null;
    function toggle(on) {
      if (on === open) return;
      open = on;
      clearTimeout(closing);
      button.setAttribute("aria-expanded", String(on));
      label.textContent = on ? say("Close") : say("Menu");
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
    return {
      close: function () {
        toggle(false);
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
      "aria-label": say("Close"),
      html: icons.close,
    });
    var prevBtn = el("button", {
      type: "button",
      class: "viewer__btn viewer__prev",
      "aria-label": say("Previous image"),
      html: icons.prev,
    });
    var nextBtn = el("button", {
      type: "button",
      class: "viewer__btn viewer__next",
      "aria-label": say("Next image"),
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

  // The home page has its own file, js/home.js, loaded only there; it works
  // with the same functions as the other pages.
  function renderHome() {
    window.renderHomePage({
      motion: motion,
      el: el,
      say: say,
      projectHref: projectHref,
      category: category,
      picture: picture,
      arrow: arrow,
      instagram: instagram,
      lightUp: lightUp,
      navigate: navigate,
      setTitle: setTitle,
      nextFrame: nextFrame,
      reveal: reveal,
      topbar: topbar,
      navigation: navigation,
      stopScroll: function () {
        smooth.stop();
      },
    });
  }

  // So does the page behind the scenes, js/bts.js.
  function renderBts() {
    window.renderBtsPage({
      motion: motion,
      el: el,
      say: say,
      projectHref: projectHref,
      lightUp: lightUp,
      letters: letters,
      picture: picture,
      arrow: arrow,
      setTitle: setTitle,
      nextFrame: nextFrame,
      reveal: reveal,
      topbar: topbar,
      navigation: navigation,
    });
  }

  /* ---------- work: image grid of a category ---------- */

  // Wide screens: justified rows. Every photo in a row has the same height
  // and keeps its proportions, so portraits and landscapes sit side by side
  // without crops or ragged edges, and all rows stay close to one height
  // (--row in CSS).
  // Phones: one editorial column. Landscapes take the full width, portraits
  // a narrower one, alternately on the left and on the right, each photo
  // with a numbered caption.
  //
  // The page opens on a choice (see chooser()); the address says what was
  // chosen: ?c=<category>, or ?c=all for every photo.
  function renderWork() {
    // null: still to choose
    function known(key) {
      return key === "all" || category(key) ? key : null;
    }
    var chosen = known(params.get("c"));
    var current = category(chosen);

    var title = el("h1", { class: "visually-hidden" });
    var grid = el("div", { class: "work__grid" });
    // Measures --row, which CSS sets per screen size.
    var probe = el("span", { class: "work__probe", "aria-hidden": "true" });
    var viewer = createViewer(say("Overview"));
    var items = [];
    var tiles = [];
    var ratios = [];

    // The tiles of a category, or of every category without a slug. A tile is
    // made once: when the filter changes, its photo is there already.
    var made = {};
    function build(slug) {
      items = [];
      tiles = [];
      ratios = [];
      var portraits = 0;
      photosIn(slug).forEach(function (item, n) {
        var name = item.title;
        var url = src(item.folder, item.image);
        var known = made[url];
        var img = known
          ? known.img
          : picture(url, name, item.image, n < 10);
        img.room = Math.ceil(600 * Math.min(ratio(item.image), 1.5)) + "px";
        var side = isPortrait(item.image)
          ? portraits++ % 2
            ? "right"
            : "left"
          : "full";
        var tile = known ? known.tile : el(
          "button",
          {
            type: "button",
            class: "tile reveal",
            "data-side": side,
            "aria-label":
              say("Open {} full screen", name),
          },
          [
            img,
            el("span", { class: "tile__caption mono", "aria-hidden": "true" }, [
              el("span", { text: String(n + 1).padStart(3, "0") }),
              el("span", {
                text: name,
              }),
            ]),
          ],
        );
        tile.style.setProperty("--ar", ratio(item.image).toFixed(4));
        tile.setAttribute("data-side", side);
        tile.querySelector(".tile__caption span").textContent = String(
          n + 1,
        ).padStart(3, "0");
        items.push({
          url: src(item.folder, item.image),
          alt: img.alt,
          w: item.image.w,
          h: item.image.h,
          caption: item.project ? "" : name,
          link: item.project
            ? {
                href: projectHref(item.project, item.image.src),
                text: item.project.title,
              }
            : null,
          source: img,
        });
        if (!known) {
          made[url] = { tile: tile, img: img };
          tile.addEventListener("click", function () {
            viewer.open(items, tiles.indexOf(tile), tile);
          });
        }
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

    // The category filter: a bar that floats at the bottom of the screen.
    // Choosing swaps the photos in place, without
    // leaving the page; the address follows, so Back returns to the last
    // one.
    var pill = el("span", { class: "dock__mark", "aria-hidden": "true" });
    var filterLinks = [
      { key: "all", label: say("All"), href: "work.html?c=all" },
    ]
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
        { class: "dock__nav", "aria-label": say("Filter by category") },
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
      filterLinks.forEach(function (f) {
        if (f.key === chosen) f.link.setAttribute("aria-current", "page");
        else f.link.removeAttribute("aria-current");
      });
      title.textContent = say("Overview") + (current ? ": " + current.title : "");
      setTitle(current ? current.title : say("Overview"));
      slide(instant);
    }

    // The photos in view, named, so that the browser moves each one from its
    // old place to the new one; also from the contact sheet of the choice to
    // the grid, and back.
    var order = {};
    photosIn().forEach(function (item, i) {
      order[src(item.folder, item.image)] = "shot-" + i;
    });
    var lately = {};
    function named(on) {
      var high = window.innerHeight;
      var now = {};
      Object.keys(made).forEach(function (url) {
        var tile = made[url].tile;
        var r = on && tile.isConnected && tile.getBoundingClientRect();
        var seen = r && r.height && r.bottom > 0 && r.top < high;
        tile.style.viewTransitionName = seen ? order[url] : "";
        if (seen) now[url] = true;
      });
      if (on && !choice.node.hidden && chosen)
        photosIn(current && current.slug)
          .slice(0, 24)
          .forEach(function (item) {
            now[src(item.folder, item.image)] = true;
          });
      choice.name(on && !choice.node.hidden ? (chosen ? now : lately) : {}, order);
      lately = now;
    }

    // Choosing a category, the photos that stay glide to their new places and
    // grow or shrink to fit, the others fade. Where the browser cannot do it
    // the grid fades out and in.
    var turn = 0;
    var moving = null;
    function select(key, push) {
      key = known(key);
      if (key === chosen) return;
      chosen = key;
      current = category(key);
      if (push) history.pushState({ c: key }, "", "work.html?c=" + key);
      var mine = ++turn;
      if (moving) moving.skipTransition();
      moving = null;
      function swap() {
        // below the start of the grid, the page returns to the top first
        smooth.stop();
        if (window.scrollY > section.offsetTop + grid.offsetTop)
          window.scrollTo({ top: 0, behavior: "instant" });
        show();
        grid.classList.remove("is-swapping");
        choice.node.classList.remove("is-leaving");
      }
      mark();
      showDock();
      if (chosen) prepare(chosen);
      if (!motion) return swap(), reveal(tiles);

      // the first photos of the new choice, ready before the change
      var ready = Promise.all(
        (chosen ? photosIn(current && current.slug) : [])
          .slice(0, phoneQuery.matches ? 4 : 9)
          .map(function (item) {
            var one = made[src(item.folder, item.image)];
            if (!one || one.img.classList.contains("is-loaded")) return null;
            one.img.dispatchEvent(new Event("photo:load"));
            return new Promise(function (done) {
              one.img.addEventListener("load", done, { once: true });
              one.img.addEventListener("error", done, { once: true });
            });
          }),
      );
      var wait = new Promise(function (done) {
        setTimeout(done, 450);
      });
      Promise.race([ready, wait]).then(function () {
        if (mine !== turn) return;
        if (!document.startViewTransition) {
          grid.classList.add("is-swapping");
          choice.node.classList.add("is-leaving");
          setTimeout(function () {
            if (mine !== turn) return;
            swap();
            reveal(tiles);
          }, 260);
          return;
        }
        named(true);
        root.classList.add("is-sorting");
        moving = document.startViewTransition(function () {
          named(false);
          swap();
          // what is on the screen is there at once, the rest rises as usual
          tiles.forEach(function (tile) {
            if (tile.getBoundingClientRect().top < window.innerHeight)
              tile.classList.add("is-in", "is-still");
          });
          named(true);
        });
        var kinds = ["wheel", "touchmove", "keydown"];
        function skip() {
          if (moving) moving.skipTransition();
        }
        function end() {
          kinds.forEach(function (kind) {
            window.removeEventListener(kind, skip, true);
          });
          if (mine !== turn) return;
          moving = null;
          named(false);
          root.classList.remove("is-sorting");
          tiles.forEach(function (tile) {
            tile.classList.remove("is-still");
          });
          reveal(tiles);
        }
        kinds.forEach(function (kind) {
          window.addEventListener(kind, skip, { capture: true, passive: true });
        });
        moving.finished.then(end, end);
      });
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

    // Makes the photos of a choice and has the first ones loaded.
    function prepare(key) {
      var item = category(key);
      build(item && item.slug);
    }
    // Either the choice or the grid.
    function show() {
      var grid = Boolean(chosen);
      choice.show(!grid);
      section.hidden = !grid;
      if (!grid) return;
      build(current && current.slug);
      laidOut = "";
      layout();
      count.textContent = pad(tiles.length);
      window.dispatchEvent(new Event("resize")); // the heading finds its size
    }
    // phones have a choice of their own
    function makeChoice() {
      return (phoneQuery.matches ? reel : chooser)(function (key) {
        select(key, true);
      }, prepare);
    }
    var choice = makeChoice();
    phoneQuery.addEventListener("change", function () {
      var old = choice.node;
      choice.show(false);
      choice = makeChoice();
      old.replaceWith(choice.node);
      choice.show(!chosen);
    });
    var section = el("section", { class: "work" }, [title, grid]);
    app.appendChild(choice.node);
    app.appendChild(section);
    grid.appendChild(probe);
    count = pageHead(section, grid, say("Overview"), 0);
    document.body.appendChild(dock);
    show();
    reveal(tiles);

    topbar();
    navigation("overview");
    mark(true);
    onResize(function () {
      slide(true);
    });

    // The bar is there as soon as something is chosen, to change the choice.
    // It makes way for the credit at the end.
    var end = false;
    function showDock() {
      var still = root.scrollHeight <= window.innerHeight + 24;
      dock.classList.toggle("is-shown", Boolean(chosen) && (!end || still));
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

  // The choice on phones: one photo, whole and as large as it can be, and the
  // categories in a column under it, one of them large. Scrolling, the large
  // one passes from a category to the next, and the photos between them flick
  // by. A tap on any of them, or on the photo, opens it.
  function reel(choose, prepare) {
    var kinds = site.categories.map(function (c) {
      return { key: c.slug, title: c.title, items: photosIn(c.slug) };
    });
    // the photo of each category is the first of its page; "all" takes others,
    // upright ones, which fill the screen of a phone better
    var taken = kinds.map(function (kind) {
      return kind.items[0].image;
    });
    kinds.unshift({ key: "all", title: say("All"), items: photosIn() });
    var last = kinds.length - 1;
    var shots = []; // { at, item }: from which point of the scroll it is seen
    kinds.forEach(function (kind, i) {
      var own = kind.items.filter(function (item) {
        return i || (isPortrait(item.image) && taken.indexOf(item.image) < 0);
      });
      if (i && motion) {
        shots.push({ at: i - 0.5, item: own[2] || own[0] });
        shots.push({ at: i - 0.32, item: own[1] || own[0] });
      }
      shots.push({ at: i ? i - (motion ? 0.15 : 0.5) : -1, item: own[0] });
      if (i < last && motion) {
        shots.push({ at: i + 0.15, item: own[3] || own[0] });
        shots.push({ at: i + 0.32, item: own[4] || own[0] });
      }
    });
    var stage = el("div", { class: "reel__stage", "aria-hidden": "true" });
    shots.forEach(function (shot) {
      shot.url = src(shot.item.folder, shot.item.image);
      shot.img = el("img", { class: "reel__photo", alt: "", decoding: "async" });
      stage.appendChild(shot.img);
    });

    var links = kinds.map(function (kind, i) {
      var link = el("a", { class: "reel__item", href: "work.html?c=" + kind.key }, [
        el("span", { class: "reel__word", text: kind.title }),
        el("span", { class: "reel__side mono" }, [
          el("span", { text: say("{} photos", kind.items.length) }),
          arrow(),
        ]),
      ]);
      link.addEventListener("click", function (e) {
        e.preventDefault();
        choose(kind.key);
      });
      link.addEventListener("focus", function () {
        if (link.matches(":focus-visible")) scroller.scrollTop = i * step;
      });
      return link;
    });
    var nav = el(
      "nav",
      { class: "reel__nav", "aria-label": say("Filter by category") },
      links,
    );
    var stops = kinds.map(function () {
      return el("i", { class: "reel__stop" });
    });
    var track = el("div", { class: "reel__track" }, [
      el("div", { class: "reel__view" }, [stage, nav]),
    ]);
    stops.forEach(function (stop) {
      track.appendChild(stop);
    });
    var scroller = el("div", { class: "reel__scroller" }, [track]);
    var node = el("section", { class: "reel", hidden: "" }, [
      el("h1", { class: "visually-hidden", text: say("Overview") }),
      scroller,
    ]);

    var step = 1; // how far the finger goes from one category to the next
    var small = 0;
    var large = 0;
    var place = 0; // 0: all, 1: the first category, ...
    var lean = 0; // on arrival the column rolls into its place
    var shown = null;

    function draw() {
      var p = Math.max(0, Math.min(last, place + lean));
      var y = 0;
      links.forEach(function (link, i) {
        var near = Math.max(0, 1 - Math.abs(i - p));
        near = near * near * (3 - 2 * near);
        var high = small + (large - small) * near;
        link.style.transform = "translateY(" + y.toFixed(2) + "px)";
        link.style.height = high.toFixed(2) + "px";
        link.style.setProperty("--size", (high / large).toFixed(4));
        link.style.setProperty("--near", near.toFixed(3));
        y += high;
      });
      var now = shots[0];
      shots.forEach(function (shot) {
        if (p >= shot.at) now = shot;
      });
      if (now !== shown) {
        if (shown) shown.img.classList.remove("is-on");
        now.img.classList.add("is-on");
        shown = now;
      }
    }

    function measure() {
      if (node.hidden) return;
      small = Math.max(32, Math.min(44, scroller.clientHeight * 0.052));
      large = scroller.clientWidth * 0.235;
      nav.style.height = small * last + large + "px";
      nav.style.setProperty("--large", large + "px");
      var width = stage.clientWidth;
      var height = stage.clientHeight;
      step = Math.round(scroller.clientHeight * 0.42);
      track.style.height = scroller.clientHeight + step * last + "px";
      stops.forEach(function (stop, i) {
        stop.style.top = i * step + "px";
      });
      shots.forEach(function (shot) {
        var r = ratio(shot.item.image);
        var w = Math.min(width, height * r);
        shot.img.style.width = w.toFixed(1) + "px";
        shot.img.style.height = (w / r).toFixed(1) + "px";
        if (!shot.img.getAttribute("src"))
          shot.img.src = copyFor(shot.url, shot.item.image, Math.min(w, 320));
      });
      scroller.scrollTop = place * step;
      draw();
    }
    window.addEventListener("resize", measure);

    var likely = 0;
    scroller.addEventListener(
      "scroll",
      function () {
        if (node.hidden) return;
        place = scroller.scrollTop / step;
        lean = 0;
        draw();
        clearTimeout(likely);
        likely = setTimeout(function () {
          if (!node.hidden) prepare(kinds[Math.round(place)].key);
        }, 220);
      },
      { passive: true },
    );
    stage.addEventListener("click", function () {
      choose(kinds[Math.max(0, Math.min(last, Math.round(place)))].key);
    });

    var arrived = false;
    function arrive() {
      if (arrived || !motion) return;
      arrived = true;
      var from = performance.now() + 150;
      lean = 1;
      draw();
      requestAnimationFrame(function roll(now) {
        if (!lean) return;
        var t = Math.max(0, Math.min(1, (now - from) / 1300));
        lean = Math.pow(1 - t, 3);
        draw();
        if (t < 1) requestAnimationFrame(roll);
      });
    }

    return {
      node: node,
      show: function (on) {
        // back from a category, it is there that it opens
        var at = Math.round(place);
        node.hidden = !on;
        clearTimeout(likely);
        if (!on) return;
        place = at;
        measure();
        arrive();
      },
      name: function (urls, names) {
        shots.forEach(function (shot) {
          shot.img.style.viewTransitionName =
            shot === shown && urls[shot.url] ? names[shot.url] : "";
        });
      },
    };
  }

  // The opening of the overview: every photo of the site on one small contact
  // sheet, and under it the categories, set large. Pointing at a category sorts
  // the sheet: its photos come together and grow until they fill it, the others
  // step back. Left alone, it sorts itself, one category after the other.
  // `choose(key)` is called with the choice, `prepare(key)` when it is likely.
  function chooser(choose, prepare) {
    var all = photosIn();
    var kinds = [{ slug: "all", title: say("All") }].concat(site.categories);
    var lists = {}; // key: the photos, as places in `all`
    kinds.forEach(function (kind) {
      lists[kind.slug] = all
        .map(function (item, i) {
          return i;
        })
        .filter(function (i) {
          var own = all[i].project ? all[i].project : all[i].image;
          return kind.slug === "all" || own.category === kind.slug;
        });
    });

    var field = el("div", { class: "choose__field", "aria-hidden": "true" });
    var minis = all.map(function (item) {
      var img = el("img", { class: "choose__photo", alt: "", decoding: "async" });
      img.addEventListener("load", function () {
        img.classList.add("is-loaded");
      });
      field.appendChild(img);
      return img;
    });
    var number = el("span", { text: say("{} photos", all.length) });
    var links = kinds.map(function (kind, i) {
      var link = el(
        "a",
        { class: "choose__item", href: "work.html?c=" + kind.slug },
        [
          el("span", { class: "choose__word" }, [
            el("span", { text: kind.title }),
          ]),
          el("span", {
            class: "choose__count mono",
            text: String(lists[kind.slug].length),
          }),
        ],
      );
      link.style.setProperty("--i", i);
      return link;
    });
    var nav = el(
      "nav",
      { class: "choose__nav", "aria-label": say("Filter by category") },
      links,
    );
    var node = el("section", { class: "choose", hidden: "" }, [
      el("h1", { class: "visually-hidden", text: say("Overview") }),
      field,
      el("p", { class: "choose__line mono", "aria-hidden": "true" }, [
        el("span", { text: say("Choose what to look at") }),
        number,
      ]),
      nav,
    ]);

    // Where each photo of a list goes: rows of the same height, each from side
    // to side, as many as make the photos largest.
    var places = {};
    function arrange(key, width, height) {
      var ratios = lists[key].map(function (i) {
        return ratio(all[i].image);
      });
      var total = ratios.reduce(function (a, b) {
        return a + b;
      }, 0);
      var least = (width < 600 ? 3 : 6) * (ratios.length > 60 ? 1 : 1.8);
      var best = null;
      for (var count = 1; count <= Math.min(ratios.length, 24); count++) {
        // breaks where the rows come out as equal as they can
        var rows = [];
        var from = 0;
        var sum = 0;
        var passed = 0;
        ratios.forEach(function (r, n) {
          sum += r;
          passed += r;
          var after = ratios[n + 1] || 0;
          var end = (total * (rows.length + 1)) / count;
          if (n < ratios.length - 1 && passed + after / 2 < end) return;
          if (n < ratios.length - 1 && rows.length === count - 1) return;
          rows.push({ from: from, to: n + 1, sum: sum });
          from = n + 1;
          sum = 0;
        });
        var tall = rows.reduce(function (h, row) {
          return Math.min(h, (width - least * (row.to - row.from - 1)) / row.sum);
        }, (height - least * (rows.length - 1)) / rows.length);
        if (!best || tall > best.tall) best = { rows: rows, tall: tall };
      }
      var out = [];
      var many = best.rows.length;
      var room = height - best.tall * many;
      var between = many > 1 ? Math.min(room / (many - 1), least * 4) : 0;
      var y = (room - between * (many - 1)) / 2;
      best.rows.forEach(function (row) {
        var n = row.to - row.from;
        var gap = n > 1 ? (width - best.tall * row.sum) / (n - 1) : 0;
        var x = 0;
        for (var k = row.from; k < row.to; k++) {
          var w = best.tall * ratios[k];
          out.push({ x: x, y: y, w: w });
          x += w + gap;
        }
        y += best.tall + between;
      });
      return out;
    }

    var active = null; // null: the whole sheet, nothing pointed at
    function sort(key) {
      active = key;
      var list = lists[key || "all"];
      var spots = places[key || "all"];
      var rank = {};
      list.forEach(function (i, n) {
        rank[i] = n;
      });
      minis.forEach(function (img, i) {
        var spot = spots[rank[i]];
        img.classList.toggle("is-out", !spot);
        if (!spot) return;
        // it is laid out at its largest and made smaller, so it stays sharp
        img.style.transitionDelay = rank[i] * (240 / list.length) + "ms";
        img.style.transform =
          "translate(" +
          spot.x.toFixed(1) +
          "px," +
          spot.y.toFixed(1) +
          "px) scale(" +
          (spot.w / img.wide).toFixed(4) +
          ")";
      });
      nav.classList.toggle("is-sorting", Boolean(key));
      links.forEach(function (link, i) {
        link.classList.toggle("is-on", kinds[i].slug === key);
      });
      number.textContent = say("{} photos", list.length);
    }

    var size = "";
    function measure() {
      if (node.hidden) return;
      var width = field.clientWidth;
      var height = field.clientHeight;
      if (!width || !height || size === width + "/" + height) return;
      size = width + "/" + height;
      field.classList.add("is-still");
      kinds.forEach(function (kind) {
        places[kind.slug] = arrange(kind.slug, width, height);
      });
      minis.forEach(function (img, i) {
        img.wide = 1;
        kinds.forEach(function (kind) {
          var spot = places[kind.slug][lists[kind.slug].indexOf(i)];
          if (spot) img.wide = Math.max(img.wide, spot.w);
        });
        img.style.width = img.wide.toFixed(1) + "px";
        img.style.height = (img.wide / ratio(all[i].image)).toFixed(1) + "px";
        if (!img.getAttribute("src"))
          img.src = tiny(src(all[i].folder, all[i].image), all[i].image);
      });
      sort(active);
      void field.offsetWidth;
      field.classList.remove("is-still");
    }
    window.addEventListener("resize", measure);

    // By itself: the whole sheet, then each category, twice; it waits while
    // somebody is pointing at one.
    var timer = 0;
    var turns = 0;
    var busy = false;
    function wait(ms) {
      clearTimeout(timer);
      if (!motion || node.hidden || busy) return;
      timer = setTimeout(function () {
        if (document.hidden) return wait(1000);
        var steps = [null].concat(
          site.categories.map(function (c) {
            return c.slug;
          }),
        );
        var next = (steps.indexOf(active) + 1) % steps.length;
        sort(steps[next]);
        if (++turns < steps.length * 2) wait(next ? 2600 : 3200);
      }, ms);
    }
    var likely = 0;
    function point(key) {
      busy = true;
      clearTimeout(timer);
      if (active !== key) sort(key);
      clearTimeout(likely);
      likely = setTimeout(function () {
        if (!node.hidden) prepare(key);
      }, 180);
    }
    function leave() {
      clearTimeout(likely);
      busy = false;
      turns = 0;
      wait(2600);
    }
    links.forEach(function (link, i) {
      var key = kinds[i].slug;
      link.addEventListener("pointerenter", function (e) {
        if (e.pointerType === "mouse") point(key);
      });
      link.addEventListener("pointerdown", function () {
        point(key);
      });
      link.addEventListener("focus", function () {
        point(key);
      });
      link.addEventListener("blur", leave);
      link.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        point(key);
        clearTimeout(likely);
        choose(key);
      });
    });
    nav.addEventListener("pointerleave", function (e) {
      if (e.pointerType === "mouse") leave();
    });
    nav.addEventListener("pointercancel", leave);
    // the sheet itself opens what it is showing
    field.addEventListener("click", function () {
      choose(active || "all");
    });

    return {
      node: node,
      show: function (on) {
        node.hidden = !on;
        clearTimeout(timer);
        clearTimeout(likely);
        busy = false;
        turns = 0;
        if (!on) return;
        active = null;
        size = "";
        measure();
        wait(2400);
      },
      // gives the photos in `urls` their name for the change of view
      name: function (urls, names) {
        all.forEach(function (item, i) {
          var url = src(item.folder, item.image);
          var img = minis[i];
          img.style.viewTransitionName =
            urls[url] && !img.classList.contains("is-out") ? names[url] : "";
        });
      },
    };
  }

  /* ---------- projects index ---------- */

  function renderProjects() {
    setTitle(say("Projects"));
    var list = el("section", {
      class: "projects",
      "aria-label": say("Projects"),
    });
    list.style.setProperty("--count", Math.min(site.projects.length, 4));

    site.projects.forEach(function (project, i) {
      var cover = coverOf(project);
      var c = category(project.category);
      var media = el("div", { class: "card__media" }, [
        picture(src(project.slug, cover), "", cover, i < 4),
      ]);
      var card = el(
        "a",
        {
          class: "card reveal",
          href: projectHref(project),
        },
        [
          media,
          // phones: number, then category, year and number of photos
          el("p", { class: "card__info mono", "aria-hidden": "true" }, [
            el("span", { text: pad(i + 1) }),
            el("span", {
              text:
                [c && c.title, project.year].filter(Boolean).join(", ") +
                " — " +
                sizeOf(project),
            }),
          ]),
          el("p", { class: "card__meta" }, [
            el("span", { class: "card__title", text: project.title }),
            arrow(),
          ]),
        ],
      );

      // The cover grows into the opening photo of the project.
      card.addEventListener("click", function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0)
          return;
        e.preventDefault();
        media.style.viewTransitionName = "project-cover";
        navigate(card.href);
      });
      list.appendChild(card);
    });

    app.appendChild(list);
    pageHead(app, list, say("Projects"), site.projects.length);
    reveal(list.children);

    window.addEventListener("pageshow", function (e) {
      if (!e.persisted) return;
      list.querySelectorAll(".card__media").forEach(function (media) {
        media.style.viewTransitionName = "";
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

  // The number of photos of a project, or what kind of film it is.
  function sizeOf(project) {
    return project.film
      ? project.film.kind
      : say(
          project.clip ? "{} photos, 1 video" : "{} photos",
          project.images.length,
        );
  }

  // The opening of a film: a dark room with the trailer in the middle. It
  // runs without sound while it is in view, and its light spreads on the
  // black around it. A click starts it from the beginning with the sound:
  // the screen grows to fill the window and everything else goes dark.
  // Scrolling away, Escape or the end of the trailer bring the room back.
  function screening(project) {
    var film = project.film;
    var folder = "images/" + project.slug + "/";
    root.classList.add("is-dark");
    var colour = document.querySelector('meta[name="theme-color"]');
    if (colour) colour.content = "#0b0b0a";

    var video = el("video", {
      class: "film__video",
      poster: folder + film.still,
      preload: "metadata",
      playsinline: "",
      loop: "",
      "aria-label": project.title + ", trailer",
    });
    video.muted = true;
    var large = window.innerWidth * (window.devicePixelRatio || 1) > 1500;
    video.src = folder + (large && window.innerWidth > 700 ? film.trailer : film.small);

    var glow = el("canvas", { class: "film__glow", width: 32, height: 16, "aria-hidden": "true" });
    var start = el("button", {
      type: "button",
      class: "film__start",
      "aria-label": say("Play the trailer of {} with sound", project.title),
    });
    var toggle = el("button", { type: "button", class: "film__toggle", text: say("Pause") });
    var sound = el("button", { type: "button", class: "film__sound", text: say("Mute") });
    var full = el("button", { type: "button", class: "film__full", text: say("Full screen") });
    var close = el("button", { type: "button", class: "film__close", text: say("Close") });
    var time = el("span", { class: "film__time", text: "0:00" });
    var line = el("input", {
      type: "range",
      class: "film__line",
      min: 0,
      max: 1000,
      value: 0,
      step: 1,
      "aria-label": say("Position in the trailer"),
    });
    var controls = el("div", { class: "film__controls mono" }, [
      toggle,
      time,
      line,
      sound,
      full,
      close,
    ]);
    var play = el("button", { type: "button", class: "film__play" }, [
      el("span", { text: say("Play trailer") }),
      el("span", { class: "film__length mono", text: film.length }),
    ]);
    var screen = el("div", { class: "film__screen" }, [video, start]);
    var foot = el("div", { class: "film__foot" }, [
      letters("h1", "film__title", project.title),
      el("div", { class: "film__side" }, [
        el("span", {
          class: "film__meta mono",
          text: film.kind + " — " + project.year,
        }),
        play,
      ]),
    ]);
    var node = el("section", { class: "film", "aria-label": "Trailer" }, [
      el("div", { class: "film__room" }, [glow, screen]),
      foot,
      controls,
    ]);

    var on = false; // with sound, large
    var visible = true;

    // refused (a phone saving power, for instance), the still is there
    function run() {
      var promise = video.play();
      if (promise) promise.catch(function () {});
    }
    // The screen as large as the window, from where it is on the page.
    function grow() {
      if (!on) {
        screen.style.transform = "";
        return;
      }
      var was = screen.style.transform;
      screen.style.transition = "none";
      screen.style.transform = "none";
      var r = screen.getBoundingClientRect();
      screen.style.transform = was;
      screen.getBoundingClientRect();
      screen.style.transition = "";
      var W = document.documentElement.clientWidth;
      var H = node.clientHeight;
      var top = node.getBoundingClientRect().top;
      var s = Math.min(W / r.width, H / r.height);
      screen.style.transform =
        "translate(" +
        (W / 2 - r.left - r.width / 2).toFixed(1) +
        "px, " +
        (H / 2 - (r.top - top) - r.height / 2).toFixed(1) +
        "px) scale(" +
        s.toFixed(4) +
        ")";
    }
    function set(value) {
      if (value === on) return;
      on = value;
      node.classList.toggle("is-playing", on);
      root.classList.toggle("is-screening", on);
      video.loop = !on;
      video.muted = !on;
      sound.textContent = say("Mute");
      grow();
      if (on) {
        video.currentTime = 0;
        smooth.stop();
        window.scrollTo({ top: 0, behavior: motion ? "smooth" : "instant" });
        run();
        toggle.focus({ preventScroll: true });
        wake();
      } else {
        if (motion && visible) run();
        else video.pause();
        play.focus({ preventScroll: true });
      }
    }
    [start, play].forEach(function (button) {
      button.addEventListener("click", function () {
        if (!on) set(true);
        else if (video.paused) run();
        else video.pause();
      });
    });
    close.addEventListener("click", function () {
      set(false);
    });
    toggle.addEventListener("click", function () {
      if (video.paused) run();
      else video.pause();
    });
    sound.addEventListener("click", function () {
      video.muted = !video.muted;
      sound.textContent = say(video.muted ? "Unmute" : "Mute");
    });
    full.addEventListener("click", function () {
      if (video.requestFullscreen) video.requestFullscreen();
      else if (video.webkitEnterFullscreen) video.webkitEnterFullscreen();
    });
    line.addEventListener("input", function () {
      if (video.duration) video.currentTime = (line.value / 1000) * video.duration;
    });
    video.addEventListener("ended", function () {
      set(false);
    });
    ["play", "pause"].forEach(function (name) {
      video.addEventListener(name, function () {
        toggle.textContent = say(video.paused ? "Play" : "Pause");
        node.classList.toggle("is-paused", video.paused);
      });
    });
    document.addEventListener("keydown", function (e) {
      if (!on) return;
      if (e.key === "Escape" && !document.fullscreenElement) set(false);
    });
    window.addEventListener("resize", grow);

    // The controls go away while the trailer is watched.
    var idle = 0;
    function wake() {
      node.classList.remove("is-idle");
      clearTimeout(idle);
      idle = setTimeout(function () {
        if (on && !video.paused) node.classList.add("is-idle");
      }, 2600);
    }
    ["pointermove", "pointerdown", "keydown", "focusin"].forEach(function (name) {
      node.addEventListener(name, wake);
    });
    video.addEventListener("pause", wake);

    // Scrolled away, it goes back to silence; out of view, it stops.
    onScroll(function () {
      if (on && window.scrollY > node.clientHeight * 0.35) set(false);
    });
    if ("IntersectionObserver" in window)
      new IntersectionObserver(function (entries) {
        visible = entries[entries.length - 1].isIntersecting;
        if (!visible) video.pause();
        else if (motion && !on) run();
      }).observe(screen);

    // The light of the film on the walls, a few times a second.
    var paint = glow.getContext("2d");
    var last = 0;
    function shine(now) {
      if (visible && now - last > 90 && video.readyState > 1) {
        last = now;
        paint.globalAlpha = 0.3; // each frame melts into the one before
        paint.drawImage(video, 0, 0, 32, 16);
        node.classList.add("is-lit");
      }
      if (!video.paused) {
        time.textContent =
          Math.floor(video.currentTime / 60) +
          ":" +
          pad(Math.floor(video.currentTime % 60));
        if (document.activeElement !== line || !line.matches(":active"))
          line.value = (video.currentTime / (video.duration || 1)) * 1000;
        line.style.setProperty(
          "--at",
          ((video.currentTime / (video.duration || 1)) * 100).toFixed(2) + "%",
        );
      }
      requestAnimationFrame(shine);
    }
    requestAnimationFrame(shine);
    return node;
  }

  // A clip without sound among the photos: it runs, over and over, while it is
  // seen. With reduced motion it waits, with its controls.
  function clip(project) {
    var file = project.clip;
    var url = "images/" + project.slug + "/" + file.src;
    var video = el("video", {
      class: "p-clip reveal",
      width: file.w,
      height: file.h,
      poster: url.replace(/\.\w+$/, ".jpg"),
      preload: "none",
      loop: "",
      playsinline: "",
      disablepictureinpicture: "",
      "aria-label": project.title + ", video",
    });
    video.style.flexGrow = String(file.w / file.h);
    video.muted = true;
    video.setAttribute("muted", "");
    video.src = url;
    if (!motion || !("IntersectionObserver" in window)) {
      video.controls = true;
      return video;
    }
    var seen = false;
    function keep() {
      if (!seen || document.hidden) return video.pause();
      var promise = video.play();
      if (promise) promise.catch(function () {});
    }
    new IntersectionObserver(
      function (entries) {
        seen = entries[entries.length - 1].isIntersecting;
        keep();
      },
      { rootMargin: "25% 0px" },
    ).observe(video);
    document.addEventListener("visibilitychange", keep);
    // refused at first (a phone saving power), it starts with the next touch
    document.addEventListener("touchend", keep, { passive: true });
    return video;
  }

  function renderProject() {
    var position = site.projects.findIndex(function (p) {
      return p.slug === params.get("p") || p.was === params.get("p");
    });
    if (position === -1) {
      setTitle(say("Not found"));
      app.appendChild(
        el("section", { class: "not-found" }, [
          el("p", { class: "mono", text: say("This project does not exist.") }),
          el("a", {
            class: "pill",
            href: "projects.html",
            text: say("All projects"),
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
    // It opens on the photo it was reached from, or on its cover; the others
    // follow in their order.
    var images = project.images;
    if (!project.film) {
      var first =
        images.find(function (image) {
          return image.src.replace(/\.\w+$/, "") === params.get("photo");
        }) || coverOf(project);
      images = [first].concat(
        images.filter(function (image) {
          return image !== first;
        }),
      );
    }
    setTitle(project.title);

    var viewer = createViewer(project.title);
    var items = images.map(function (image, i) {
      return {
        url: src(project.slug, image),
        alt: project.title + " — " + say("photo {}", i + 1),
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
      opening,
      true,
    );
    heroImg.style.aspectRatio = "";
    items[0].source = heroImg;
    var hero = el(
      "button",
      {
        type: "button",
        class: "p-hero",
        "aria-label": say("Open {} full screen", project.title),
      },
      [
        el("div", { class: "p-hero__media" }, [heroImg]),
        letters("h1", "p-hero__title", project.title),
        el("span", { class: "p-hero__meta mono", "aria-hidden": "true" }, [
          c ? el("span", { text: c.title }) : null,
          el("span", { text: String(project.year) }),
          el("span", { text: sizeOf(project) }),
        ]),
      ],
    );
    hero.addEventListener("click", function () {
      openAt(0, hero);
    });
    // The photo fills the screen only if that does not cut much of it away;
    // otherwise (an upright photo on a computer, most photos on a phone) it is
    // shown whole, with the title beside it or under it.
    function frameHero() {
      var screen = window.innerWidth / window.innerHeight;
      var kept = Math.min(ratio(opening) / screen, screen / ratio(opening));
      hero.classList.toggle("is-whole", kept < 0.72);
      hero.style.setProperty("--ar", ratio(opening).toFixed(4));
    }
    if (project.film) hero = screening(project);
    else {
      frameHero();
      window.addEventListener("resize", frameHero);
    }

    var details = [
      [say("Category"), project.film ? project.film.kind : c && c.title],
      [say("Year"), project.year],
      [say("Location"), project.location],
      [say("Client"), project.client],
    ]
      .concat(project.credits || [])
      .filter(function (row) {
        return row[1];
      });

    var info = el("section", { class: "p-info" }, [
      el(
        "div",
        { class: "p-info__text" },
        [].concat(project.description || []).map(function (text, i) {
          return el("p", { class: (i ? "" : "p-info__lead ") + "reveal", text: text });
        }),
      ),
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
    if (project.film) {
      // the covers, whole and of the same height, side by side
      var covers = images.map(function (image, n) {
        var button = frame(n, "frame");
        button.style.flexGrow = String(ratio(image));
        return button;
      });
      gallery.appendChild(el("div", { class: "p-pair p-covers" }, covers));
    }
    // The clip stands next to its photo, or to the first upright one if the
    // page opens on that.
    var beside = null;
    if (project.clip) {
      var upright = images.slice(1).filter(isPortrait);
      beside =
        upright.find(function (image) {
          return image.src === project.clip.beside;
        }) || upright[0];
    }
    for (var i = project.film ? images.length : 1; i < images.length; i++) {
      var image = images[i];
      var partner = images[i + 1];
      if (image === beside) {
        var film = clip(project);
        var mate = frame(i, "frame");
        mate.style.flexGrow = String(ratio(image));
        gallery.appendChild(el("div", { class: "p-pair p-moving" }, [film, mate]));
      } else if (!isPortrait(image)) {
        gallery.appendChild(frame(i, "frame is-wide"));
      } else if (
        image.solo ||
        !partner ||
        !isPortrait(partner) ||
        partner === beside ||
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
          "aria-label": say("Open {} full screen", say("photo {}", index + 1)),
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
          sizeOf(next),
      }),
      el("span", { class: "p-next__go" }, [arrow()]),
    ]);
    var nextLink = el(
      "a",
      {
        class: "p-next",
        href: projectHref(next),
        "aria-label": say("Next project") + ": " + next.title,
      },
      [
        el("span", { class: "p-next__head mono" }, [
          el("span", { text: say("Next project") }),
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

    topbar(
      project.film
        ? null
        : {
            media: function () {
              return hero.classList.contains("is-whole") ? null : hero;
            },
          },
    );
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
          // the links to the categories are for the home page
          text
            .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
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
      copy = el("button", { type: "button", class: "copy mono", text: say("Copy") });
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(site.email).then(
          function () {
            copy.textContent = say("Copied");
            setTimeout(function () {
              copy.textContent = say("Copy");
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
          el("h2", { id: "contact-title", text: say("Contact") }),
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
                    say("Phone"),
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
          say("Portrait of {}", site.name),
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
    "img, .tile, .card__media, .frame, .p-hero__media, .p-next, .about__media, .viewer, .info__portrait, .work__row, video, .bts";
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
      bts: renderBts,
    })[page] || renderHome
  )();
  // after a change of language, back to where the visitor was
  window.LANG.settle();


  // Touch screens: the words that change with a mouse on hover (the name
  // in the top bar) change under the finger.
  if (!canHover)
    document.addEventListener(
      "touchstart",
      function (e) {
        var link = e.target.closest && e.target.closest("a, button");
        if (!link || !link.querySelector(".swap")) return;
        link.classList.add("is-swapped");
        setTimeout(function () {
          link.classList.remove("is-swapped");
        }, 900);
      },
      { passive: true },
    );
})();
