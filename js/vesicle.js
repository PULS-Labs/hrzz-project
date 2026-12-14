/* Hero illustration: a vesicle whose membrane separates into two lipid phases.
 *
 * This is a drawing, not a simulation. It starts from random noise on the
 * sphere, smooths it more and more, and colours each point by whether the
 * smoothed value is above or below a threshold. Smoothing over a growing
 * distance makes the patches grow, which looks much like domains coarsening
 * in a phase-separating membrane. The threshold keeps the share of each
 * phase fixed, as in a real membrane with a fixed composition.
 *
 * The pattern is new on every page load. With "reduce motion" switched on
 * in the visitor's system settings, the final pattern is drawn straight away.
 */
(function () {
  "use strict";

  var canvas = document.getElementById("vesicle-canvas");
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext("2d");
  var reduceMotion =
    window.matchMedia &&
    window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // --- Settings ----------------------------------------------------------
  var W = 256;                  // texture cells around the equator (longitude)
  var H = 128;                  // texture cells pole to pole (latitude)
  var ORDERED_SHARE = 0.34;     // share of the surface in the ordered phase
  var RADII = [0, 1, 2, 3, 4, 5]; // smoothing radii in cells: small = fine speckle, large = big domains
  var DURATION = 3000;          // length of the coarsening animation, ms
  var ORDERED = [52, 70, 176];  // --ordered    #3446b0
  var DISORDERED = [206, 230, 221]; // pale tint of --disordered #5db59a
  var LIGHT = normalize([-0.45, 0.55, 0.7]); // light from the upper left

  // --- Texture: random field on a longitude x latitude grid ---------------
  var noise = new Float32Array(W * H);
  for (var n = 0; n < noise.length; n++) noise[n] = Math.random() - 0.5;

  var cosLat = new Float32Array(H);
  for (var j = 0; j < H; j++) {
    cosLat[j] = Math.cos(((j + 0.5) / H - 0.5) * Math.PI);
  }

  function normalize(v) {
    var l = Math.sqrt(v[0] * v[0] + v[1] * v[1] + v[2] * v[2]);
    return [v[0] / l, v[1] / l, v[2] / l];
  }

  function wrap(i) {
    return ((i % W) + W) % W;
  }

  function clampRow(r) {
    return r < 0 ? 0 : r >= H ? H - 1 : r;
  }

  // Moving-average blur along one row (wraps around the sphere).
  function blurRow(src, dst, row, r) {
    var off = row * W, sum = 0, size = 2 * r + 1, k;
    for (k = -r; k <= r; k++) sum += src[off + wrap(k)];
    for (var i = 0; i < W; i++) {
      dst[off + i] = sum / size;
      sum += src[off + wrap(i + r + 1)] - src[off + wrap(i - r)];
    }
  }

  // Moving-average blur along one column (stops at the poles).
  function blurCol(src, dst, col, r) {
    var sum = 0, size = 2 * r + 1, k;
    for (k = -r; k <= r; k++) sum += src[clampRow(k) * W + col];
    for (var row = 0; row < H; row++) {
      dst[row * W + col] = sum / size;
      sum += src[clampRow(row + r + 1) * W + col] - src[clampRow(row - r) * W + col];
    }
  }

  // Three rounds of moving averages come close to a Gaussian blur.
  // Rows near the poles are shorter on the sphere, so they get a wider
  // blur in cells to cover the same distance on the surface.
  function smooth(r) {
    var a = new Float32Array(noise), b = new Float32Array(W * H);
    for (var pass = 0; pass < 3; pass++) {
      for (var row = 0; row < H; row++) {
        var rx = Math.min(Math.round(r / Math.max(cosLat[row], 0.08)), (W >> 1) - 1);
        blurRow(a, b, row, rx);
      }
      for (var col = 0; col < W; col++) blurCol(b, a, col, r);
    }
    return a;
  }

  // For each radius: shift and scale the field so that 0 is the phase
  // boundary, and record how steep it is (used to keep edges crisp).
  var levels = RADII.map(function (r) {
    var f = smooth(r);
    var sorted = Array.prototype.slice.call(f).sort(function (x, y) { return x - y; });
    var threshold = sorted[Math.floor((1 - ORDERED_SHARE) * sorted.length)];
    var mean = 0, sq = 0, i;
    for (i = 0; i < f.length; i++) mean += f[i];
    mean /= f.length;
    for (i = 0; i < f.length; i++) sq += (f[i] - mean) * (f[i] - mean);
    var sd = Math.sqrt(sq / f.length) || 1;
    var g = new Float32Array(f.length), slope = 0, count = 0;
    for (i = 0; i < f.length; i++) g[i] = (f[i] - threshold) / sd;
    for (var row = (H >> 2); row < H - (H >> 2); row++) {
      for (var c = 0; c < W; c++) {
        slope += Math.abs(g[row * W + wrap(c + 1)] - g[row * W + c]);
        count++;
      }
    }
    return { g: g, slope: slope / count };
  });

  // --- Sphere: which texture point each canvas pixel shows ----------------
  var size, image, count, pixel, U, V, shade, alpha, radius;

  function setup() {
    var cssSize = canvas.clientWidth || 400;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    size = Math.min(Math.round(cssSize * dpr), 860);
    canvas.width = size;
    canvas.height = size;
    image = ctx.createImageData(size, size);
    radius = size / 2 - 1.5;

    var c = size / 2, max = size * size;
    pixel = new Int32Array(max);
    U = new Float32Array(max);
    V = new Float32Array(max);
    shade = new Float32Array(max);
    alpha = new Uint8ClampedArray(max);
    count = 0;

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var nx = (x + 0.5 - c) / radius;
        var ny = (c - (y + 0.5)) / radius; // up is positive
        var d = Math.sqrt(nx * nx + ny * ny);
        if (d > 1 + 1.5 / radius) continue;
        var a = Math.min(1, Math.max(0, (1 - d) * radius + 0.5)); // soft outer edge
        if (d > 1) { nx /= d; ny /= d; }
        var nz = Math.sqrt(Math.max(0, 1 - nx * nx - ny * ny));
        var lon = Math.atan2(nx, nz);
        var lat = Math.asin(Math.max(-1, Math.min(1, ny)));
        var lambert = Math.max(0, nx * LIGHT[0] + ny * LIGHT[1] + nz * LIGHT[2]);

        pixel[count] = y * size + x;
        U[count] = (lon / (2 * Math.PI) + 0.5) * W - 0.5;
        V[count] = (lat / Math.PI + 0.5) * H - 0.5;
        shade[count] = 0.8 + 0.2 * lambert;
        alpha[count] = Math.round(a * 255);
        count++;
      }
    }
  }

  // --- Drawing ------------------------------------------------------------
  // t runs from 0 (fine speckle) to 1 (final domains).
  function draw(t) {
    var x = t * (levels.length - 1);
    var k = Math.min(Math.floor(x), levels.length - 2);
    var w = x - k;
    var g0 = levels[k].g, g1 = levels[k + 1].g;
    var slope = levels[k].slope * (1 - w) + levels[k + 1].slope * w;
    // Edge width of about 1.5 screen pixels, whatever the domain size.
    var soft = 1.5 * slope * W / (2 * Math.PI * radius);
    var data = image.data;

    for (var q = 0; q < count; q++) {
      var u = U[q], v = V[q];
      var i0 = Math.floor(u), j0 = Math.floor(v);
      var fu = u - i0, fv = v - j0;
      if (j0 < 0) { j0 = 0; fv = 0; }
      var j1 = j0 + 1 >= H ? H - 1 : j0 + 1;
      var i1 = wrap(i0 + 1);
      i0 = wrap(i0);
      var a = j0 * W + i0, b = j0 * W + i1, c = j1 * W + i0, d = j1 * W + i1;
      var val0 = (g0[a] * (1 - fu) + g0[b] * fu) * (1 - fv) + (g0[c] * (1 - fu) + g0[d] * fu) * fv;
      var val1 = (g1[a] * (1 - fu) + g1[b] * fu) * (1 - fv) + (g1[c] * (1 - fu) + g1[d] * fu) * fv;
      var val = val0 * (1 - w) + val1 * w;

      var s = val / soft + 0.5;
      s = s < 0 ? 0 : s > 1 ? 1 : s;
      var sh = shade[q], o = pixel[q] * 4;
      data[o] = (DISORDERED[0] + (ORDERED[0] - DISORDERED[0]) * s) * sh;
      data[o + 1] = (DISORDERED[1] + (ORDERED[1] - DISORDERED[1]) * s) * sh;
      data[o + 2] = (DISORDERED[2] + (ORDERED[2] - DISORDERED[2]) * s) * sh;
      data[o + 3] = alpha[q];
    }
    ctx.putImageData(image, 0, 0);

    // Thin outline, as the membrane looks in a microscope seen edge-on.
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, radius - 0.5 * (size / 480), 0, 2 * Math.PI);
    ctx.lineWidth = 1.5 * (size / 480);
    ctx.strokeStyle = "rgba(23, 34, 59, 0.55)";
    ctx.stroke();
  }

  function animate() {
    var start = null;
    function frame(now) {
      if (start === null) start = now;
      var p = Math.min(1, (now - start) / DURATION);
      draw(1 - (1 - p) * (1 - p)); // fast at first, then slowing, as real coarsening does
      if (p < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  setup();
  if (reduceMotion) {
    draw(1);
  } else {
    draw(0);
    animate();
  }

  // Redraw at the new size if the window changes (no second animation).
  var resizeTimer = null;
  var lastWidth = canvas.clientWidth;
  window.addEventListener("resize", function () {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(function () {
      if (canvas.clientWidth === lastWidth) return;
      lastWidth = canvas.clientWidth;
      setup();
      draw(1);
    }, 150);
  });
})();
