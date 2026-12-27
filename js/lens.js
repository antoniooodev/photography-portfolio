/*
 * The glass lens of the contacts, on the home page: a dome of glass lying on
 * the page, drawn with WebGL. It bends, enlarges and splits into colours
 * what is under it, as real glass does, and throws a shadow with the light
 * it gathers.
 *
 *   var lens = window.createLens(scene, draw)
 *
 * `scene` is the element it moves over; draw(ctx) paints on a 2D canvas, in
 * CSS pixels, what the lens finds under itself (the page can't be read from
 * WebGL). Returns null where WebGL 2 is missing: the page works without it.
 */
window.createLens = function (scene, draw) {
  "use strict";

  var SIDE = 3.3; // the canvas, in radii: room for the shadow
  var canvas = document.createElement("canvas");
  canvas.className = "lens";
  canvas.setAttribute("aria-hidden", "true");
  var gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: true,
    antialias: false,
  });
  if (!gl) return null;

  var VERTEX =
    "#version 300 es\n" +
    "in vec2 at; out vec2 uv;" +
    "void main(){ uv = at; gl_Position = vec4(at, 0., 1.); }";

  var FRAGMENT = [
    "#version 300 es",
    "precision highp float;",
    "in vec2 uv; out vec4 color;",
    "uniform sampler2D page;",
    "uniform vec2 size;   // of the scene, in px",
    "uniform vec2 centre; // of the lens, in px",
    "uniform float radius;",
    "uniform float side;",
    "uniform float turn;  // of the light, with the movement",
    "",
    "// the room it reflects: light above, darker below, and a tall window",
    "float pane(vec2 p, vec2 c, vec2 s, float blur){",
    "  vec2 d = abs(p - c) - s;",
    "  return smoothstep(blur, -blur, max(d.x, d.y));",
    "}",
    "vec3 room(vec3 r){",
    "  float a = turn * .35;",
    "  r.xz = mat2(cos(a), -sin(a), sin(a), cos(a)) * r.xz;",
    "  vec2 p = r.xy / (1. + abs(r.z));",
    "  vec3 c = mix(vec3(.62,.58,.53), vec3(.98,.97,.95), smoothstep(.5,-.6,p.y));",
    "  float w = pane(p, vec2(-.36,-.34), vec2(.13,.2), .012);",
    "  w *= 1. - .85 * pane(p, vec2(-.36,-.34), vec2(.006,.3), .004);",
    "  c += w * vec3(1.9,1.88,1.8);",
    "  return c;",
    "}",
    "",
    "void main(){",
    "  vec2 p = vec2(uv.x, -uv.y) * side * .5;",
    "  float r = length(p);",
    "  float px = 1. / radius;",
    "",
    "  // its shadow, and the light it gathers inside it",
    "  vec2 q = p - vec2(.13, .24);",
    "  float d = length(q);",
    "  float dark = .30 * exp(-pow(max(d - .80, 0.) * 3.6, 2.));",
    "  dark += .22 * exp(-pow(max(length(p - vec2(.02,.05)) - .97, 0.) * 13., 2.));",
    "  float bright = exp(-pow((length(q - vec2(.06,.12)) - .73) * 8., 2.))",
    "    * smoothstep(.1, .95, dot(normalize(q + 1e-4), normalize(vec2(.5,.86))));",
    "  float fade = smoothstep(side * .5, side * .5 - .3, max(abs(p.x), abs(p.y)));",
    "  vec4 under = vec4(vec3(.10,.07,.05) * dark, dark);",
    "  float glow = bright * .8;",
    "  under = under * (1. - glow) + vec4(vec3(1.,.90,.74) * glow, glow);",
    "  under *= fade;",
    "",
    "  if (r > 1. + px * 2.) { color = under; return; }",
    "",
    "  // a dome: gentle in the middle, steep at the rim",
    "  float k = min(r, .9995);",
    "  float z = sqrt(1. - k * k);",
    "  vec3 n = normalize(vec3(p * (.62 + .38 * k * k), z));",
    "  float deep = .30 + z * .78;",
    "",
    "  // each colour bends a little more than the one before",
    "  vec3 sum = vec3(0.), all = vec3(0.);",
    "  for (int i = 0; i < 9; i++) {",
    "    float t = float(i) / 8.;",
    "    vec3 w = clamp(vec3(1.5 - abs(4.*t - .6), 1.5 - abs(4.*t - 2.), 1.5 - abs(4.*t - 3.4)), 0., 1.);",
    "    vec3 ray = refract(vec3(0.,0.,-1.), n, 1. / (1.47 + .075 * t));",
    "    vec2 hit = p + ray.xy / -ray.z * deep;",
    "    sum += w * texture(page, (centre + hit * radius) / size).rgb;",
    "    all += w;",
    "  }",
    "  vec3 c = sum / all;",
    "",
    "  // the glass itself",
    "  c *= mix(vec3(1.), vec3(.93,.95,.94), smoothstep(.2, 1., k));",
    "  c *= 1. - .42 * smoothstep(.86, 1., k) * (.55 + .45 * dot(p, normalize(vec2(-.5,-.8))));",
    "  c += .16 * smoothstep(.35, 1., k) * smoothstep(.0, 1., dot(p, normalize(vec2(.5,.8)))) * vec3(1.,.86,.66);",
    "  vec3 bounce = reflect(vec3(0.,0.,-1.), normalize(vec3(p, z)));",
    "  float f = .045 + .75 * pow(1. - z, 4.);",
    "  c = mix(c, room(bounce), clamp(f, 0., .85));",
    "  // a thin bright line where the edge catches the window",
    "  c += .55 * smoothstep(.955, .985, k) * smoothstep(1., .985, k) * smoothstep(.1, .9, dot(p, normalize(vec2(-.6,-.8))));",
    "",
    "  float inside = smoothstep(1. + px, 1. - px, r);",
    "  color = mix(under, vec4(min(c, 1.), 1.), inside);",
    "}",
  ].join("\n");

  function shader(type, source) {
    var s = gl.createShader(type);
    gl.shaderSource(s, source);
    gl.compileShader(s);
    if (!gl.getShaderParameter(s, gl.COMPILE_STATUS))
      console.warn("Lens:", gl.getShaderInfoLog(s));
    return s;
  }

  var uniforms, texture;
  function start() {
    var program = gl.createProgram();
    gl.attachShader(program, shader(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, shader(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.bindAttribLocation(program, 0, "at");
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 3, -1, -1, 3]),
      gl.STATIC_DRAW,
    );
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    uniforms = {};
    ["size", "centre", "radius", "side", "turn"].forEach(function (name) {
      uniforms[name] = gl.getUniformLocation(program, name);
    });
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    return true;
  }
  if (!start()) return null;

  var W = 0;
  var H = 0;
  var R = 0;
  var lost = false;
  canvas.addEventListener("webglcontextlost", function (e) {
    e.preventDefault();
    lost = true;
  });
  canvas.addEventListener("webglcontextrestored", function () {
    lost = !start();
    if (R) lens.fit(R);
  });

  var lens = {
    node: canvas,
    // The page has changed: `radius` of the lens, in px.
    fit: function (radius) {
      if (lost) return;
      W = scene.clientWidth;
      H = scene.clientHeight;
      R = radius;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      canvas.style.width = canvas.style.height = SIDE * R + "px";
      canvas.width = canvas.height = Math.round(SIDE * R * ratio);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uniforms.size, W, H);
      gl.uniform1f(uniforms.radius, R);
      gl.uniform1f(uniforms.side, SIDE);
      lens.paint();
    },
    // What is under the glass, drawn again; coarser while it `moves`.
    paint: function (moves) {
      if (lost || !R) return;
      var ratio = Math.min(window.devicePixelRatio || 1, 2);
      // what is under it is enlarged: painted finer than the screen
      var limit = Math.min(gl.getParameter(gl.MAX_TEXTURE_SIZE), 5120);
      var fine =
        Math.min(ratio * 1.4, limit / Math.max(W, H)) * (moves ? 0.5 : 1);
      var sheet = document.createElement("canvas");
      sheet.width = Math.round(W * fine);
      sheet.height = Math.round(H * fine);
      var ctx = sheet.getContext("2d");
      ctx.scale(fine, fine);
      draw(ctx, W, H);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, sheet);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(
        gl.TEXTURE_2D,
        gl.TEXTURE_MIN_FILTER,
        gl.LINEAR_MIPMAP_LINEAR,
      );
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      sheet.width = 0; // free the memory at once
    },
    // Its centre, in px from the corner of the scene.
    move: function (x, y) {
      if (lost || !R) return;
      canvas.style.transform =
        "translate(" +
        (x - (SIDE * R) / 2).toFixed(2) +
        "px, " +
        (y - (SIDE * R) / 2).toFixed(2) +
        "px)";
      gl.uniform2f(uniforms.centre, x, y);
      gl.uniform1f(uniforms.turn, (x / W - 0.5) * 2);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
  };
  return lens;
};
