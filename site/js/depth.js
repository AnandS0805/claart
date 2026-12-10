/* CLAART — photo depth effect
   A small WebGL1 shader that shifts each pixel by its depth value (from a depth map
   generated for the hero photo), driven by pointer position and scroll progress.
   Falls back silently to the plain <img> if WebGL is unavailable. */
(function () {
  'use strict';
  var CLAART = (window.CLAART = window.CLAART || {});

  var VS = 'attribute vec2 p;varying vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0.,1.);}';
  var FS = [
    'precision mediump float;',
    'varying vec2 v;',
    'uniform sampler2D img;uniform sampler2D dep;',
    'uniform vec2 res;uniform vec2 ires;uniform vec2 m;uniform float s;uniform float z;',
    'vec2 cover(vec2 uv){',
    '  float rs=res.x/res.y, ri=ires.x/ires.y;',
    '  vec2 sc = rs<ri ? vec2(rs/ri,1.) : vec2(1.,ri/rs);',
    '  return (uv-.5)*sc+.5;',
    '}',
    'void main(){',
    '  vec2 uv=cover(v);',
    '  uv=(uv-.5)/z+.5;',
    '  float d=texture2D(dep,uv).r;',
    '  vec2 off=(m*vec2(.022,.016)+vec2(0.,s*.045))*(d-.45);',
    '  gl_FragColor=texture2D(img,clamp(uv+off,.001,.999));',
    '}'
  ].join('\n');

  function loadImg(src) {
    return new Promise(function (res, rej) {
      var i = new Image();
      i.decoding = 'async';
      i.onload = function () { res(i); };
      i.onerror = rej;
      i.src = src;
    });
  }

  CLAART.initDepth = function (canvas, imgSrc, depthSrc) {
    var gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false });
    if (!gl) return Promise.resolve(null);

    function sh(type, src) {
      var o = gl.createShader(type); gl.shaderSource(o, src); gl.compileShader(o);
      if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
      return o;
    }
    var prog;
    try {
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
    } catch (err) { return Promise.resolve(null); }
    gl.useProgram(prog);

    var buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    var loc = gl.getAttribLocation(prog, 'p');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    var U = {};
    ['img', 'dep', 'res', 'ires', 'm', 's', 'z'].forEach(function (n) { U[n] = gl.getUniformLocation(prog, n); });

    function tex(unit, image) {
      var t = gl.createTexture();
      gl.activeTexture(gl.TEXTURE0 + unit);
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, image);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    }

    return Promise.all([loadImg(imgSrc), loadImg(depthSrc)]).then(function (imgs) {
      tex(0, imgs[0]); tex(1, imgs[1]);
      gl.uniform1i(U.img, 0); gl.uniform1i(U.dep, 1);
      gl.uniform2f(U.ires, imgs[0].naturalWidth, imgs[0].naturalHeight);

      var state = { mx: 0, my: 0, tx: 0, ty: 0, s: 0, z: 1.06, visible: true, raf: 0 };
      var coarse = window.matchMedia('(pointer: coarse)').matches;

      function resize() {
        var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
        var w = canvas.clientWidth, h = canvas.clientHeight;
        canvas.width = Math.max(1, Math.round(w * dpr));
        canvas.height = Math.max(1, Math.round(h * dpr));
        gl.viewport(0, 0, canvas.width, canvas.height);
        gl.uniform2f(U.res, canvas.width, canvas.height);
      }
      resize();
      window.addEventListener('resize', resize);

      if (!coarse) {
        window.addEventListener('pointermove', function (e) {
          state.tx = (e.clientX / window.innerWidth) * 2 - 1;
          state.ty = -((e.clientY / window.innerHeight) * 2 - 1);
        }, { passive: true });
      }

      var t0 = performance.now();
      function frame(now) {
        state.raf = 0;
        if (!state.visible || document.hidden) return;
        if (coarse) { // gentle drift on touch screens instead of pointer
          var t = (now - t0) / 1000;
          state.tx = Math.sin(t * 0.5) * 0.6; state.ty = Math.cos(t * 0.37) * 0.35;
        }
        state.mx += (state.tx - state.mx) * 0.06;
        state.my += (state.ty - state.my) * 0.06;
        gl.uniform2f(U.m, state.mx, state.my);
        gl.uniform1f(U.s, state.s);
        gl.uniform1f(U.z, state.z);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        state.raf = requestAnimationFrame(frame);
      }
      function play() { if (!state.raf) state.raf = requestAnimationFrame(frame); }

      new IntersectionObserver(function (entries) {
        state.visible = entries[0].isIntersecting;
        if (state.visible) play();
      }).observe(canvas);
      document.addEventListener('visibilitychange', play);

      play();
      canvas.classList.add('is-ready');
      return {
        setScroll: function (p) { state.s = p; state.z = 1.06 + p * 0.08; play(); }
      };
    }).catch(function () { return null; });
  };
})();
