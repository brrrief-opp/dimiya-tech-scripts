/* CTA ribbons (15 Dec): copy of v2-ribbons.js for the closing CTA; re-reads data-frame live so the 3D editor can move it.
   v2 service-page hero figure: the homepage hero ribbon bundle (same geometry, motion and lighting as
   visuals.js #hero-gl), recoloured with a service palette and drawn inside the hero panel only.
   Usage: <canvas class="ms-ribbons" data-palette="#hex,#hex,#hex,#hex,#hex"></canvas> inside a sized box. */
(function () {
  /* 14 Dec: every canvas.ms-ribbons gets its own figure; the palette is a uniform, so changing data-palette
     later morphs the colours smoothly (used by the homepage solutions panel) */
  document.querySelectorAll('canvas.cta-rib').forEach(init);
  window.DMYCtaRibbons = init;
  function init(cv) {
  var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  var gl = null; try { gl = cv.getContext('webgl', { antialias: true, alpha: true, premultipliedAlpha: true }); } catch (e) {}
  if (!gl) { cv.remove(); return; }
  var parse = function (str) { return (str || '#C9F2E1,#5FD3A8,#12B886,#4FC9C4,#6CB8FF').split(',').map(function (h) {
    h = h.trim().replace('#', ''); return [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255]; }); };
  var palSrc = cv.dataset.palette, pal = parse(palSrc), palT = pal.map(function (c) { return c.slice(); });
  var v3 = function (c) { return 'vec3(' + c.map(function (x) { return x.toFixed(4); }).join(',') + ')'; };
  var VS = [
    'precision highp float;',
    'attribute vec3 aA; uniform float uT, uN, uAsp, uSc, uOX, uOY, uCam, uF, uS, uCurve, uTw, uAmp, uGap, uStag, uW, uPitch, uRoll; uniform vec2 uTilt;',
    'varying vec3 vN; varying vec3 vP; varying vec3 vT; varying float vI, vU, vY;',
    'vec3 spine(float y){ return vec3(-0.22*y + uCurve*0.34*sin(2.3*y+0.25), y, uCurve*0.25*cos(1.7*y+0.4)); }',
    'float twist(float y,float i){ float b=(-1.05*y + 0.65*sin(1.7*y+0.5))*uTw; float br=uAmp*0.15*sin(uT - y*1.1 - i*0.07)*(0.55+0.45*cos(y*1.3)) + uS*(0.9*y + 0.06*i); return b+br; }',
    'float gap(float y,float i){ return (0.021 + 0.017*y*y)*uGap + uAmp*0.0035*sin(uT - i*0.28 - y*1.1) + uS*0.03; }',
    'vec3 P(float u,float y,float i){ vec3 c=spine(y); float th=twist(y,i); vec3 W=vec3(cos(th),0.,sin(th)); vec3 S=vec3(-sin(th),0.,cos(th));',
    '  float w=uW*0.17*(0.85+0.15*sin(y*2.1+1.2)); float k=i-(uN-1.)*.5; float s=k*gap(y,i); float st=uStag*k*(0.030+0.012*sin(y*1.7+0.8)); return c + W*(u*w + st) + S*(s + 0.26*u*u*w); }',
    'vec3 view(vec3 p){ p*=uSc; float cy=cos(uTilt.x), sy=sin(uTilt.x); p.xz=mat2(cy,-sy,sy,cy)*p.xz; float cx=cos(uPitch), sx=sin(uPitch); p.yz=mat2(cx,-sx,sx,cx)*p.yz; float cz=cos(uRoll), sz=sin(uRoll); p.xy=mat2(cz,-sz,sz,cz)*p.xy; return p+vec3(uOX,uOY,-uCam); }',
    'void main(){ float u=aA.x, y=aA.y, i=aA.z; if(i>uN-0.5){ gl_Position=vec4(3.,3.,3.,1.); return; } vec3 p=P(u,y,i); vec3 pu=P(u+0.01,y,i), py=P(u,y+0.004,i);',
    '  vec3 vp=view(p), vu=view(pu), vy=view(py); vT=normalize(vy-vp); vN=normalize(cross(vu-vp, vy-vp)); vP=vp; vI=i; vU=u; vY=y;',
    '  gl_Position=vec4(vp.x*uF/uAsp, vp.y*uF, (-vp.z-0.1)/20.*(-vp.z), -vp.z); }'].join('\n');
  var FS = [
    'precision highp float;',
    'uniform float uN, uGl; uniform vec3 uPa, uPb, uPc, uPd, uPe; varying vec3 vN; varying vec3 vP; varying vec3 vT; varying float vI, vU, vY;',
    'vec3 pal(float t){ vec3 a=uPa, b=uPb, c=uPc, d=uPd, e=uPe;',
    '  if(t<.22) return mix(a,b,t/.22); if(t<.45) return mix(b,c,(t-.22)/.23); if(t<.7) return mix(c,d,(t-.45)/.25); return mix(d,e,(t-.7)/.3); }',
    'void main(){ vec3 N=normalize(vN); vec3 V=normalize(-vP); if(dot(N,V)<0.) N=-N;',
    '  float t=clamp(vI/(uN-1.)*0.86 + 0.14*clamp(0.5-vY*0.4,0.,1.), 0., 1.); vec3 col=pal(t);',
    '  vec3 L1=normalize(vec3(-0.55,0.75,0.65)), L2=normalize(vec3(0.75,-0.1,0.6));',
    '  float d1=clamp((dot(N,L1)+0.4)/1.4,0.,1.), d2=clamp((dot(N,L2)+0.5)/1.5,0.,1.);',
    '  vec3 T=normalize(vT); vec3 H1=normalize(L1+V), H2=normalize(L2+V);',
    '  float a1=dot(T,H1), a2=dot(T,H2); float an=pow(sqrt(max(0.,1.-a1*a1)),90.)*0.28 + pow(sqrt(max(0.,1.-a2*a2)),120.)*0.12;',
    '  float sp=pow(max(dot(N,H1),0.),48.)*0.16; float e=smoothstep(.78,1.,abs(vU)); sp*=1.+2.5*e; an*=1.+1.2*e;',
    '  float fr=pow(1.-max(dot(N,V),0.),2.5);',
    '  float ao=mix(1.0,0.62,smoothstep(-0.95,0.35,vU)*(1.-step(uN-1.5,vI))); ao*=0.86+0.14*d1;',
    '  vec3 c=col*(0.42+0.62*d1+0.18*d2)*ao;',
    '  c+=col*pow(max(dot(-N,L1),0.),1.5)*0.22;',
    '  c=mix(c, mix(col,vec3(.94,1.,.97),.45), fr*0.22);',
    '  c+=mix(vec3(.97,1.,.99),col,.35)*(an+sp)*0.85*uGl; c+=col*e*0.05;',
    '  gl_FragColor=vec4(min(c,1.15),1.); }'].join('\n');
  function sh(t, s) { var x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.warn(gl.getShaderInfoLog(x)); return x; }
  var pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { cv.remove(); return; }
  var mob = innerWidth < 820, SEG = mob ? 150 : 220, RIB = 18, verts = [], idx = [], n = 0;
  for (var r = 0; r < RIB; r++) {
    var base = n;
    for (var v = 0; v <= SEG; v++) { var y = 3.8 * v / SEG - 1.9; for (var s = 0; s <= 12; s++) { verts.push(2 * s / 12 - 1, y, r); n++; } }
    for (v = 0; v < SEG; v++) for (s = 0; s < 12; s++) { var h = base + 13 * v + s, d = h + 13; idx.push(h, d, h + 1, h + 1, d, d + 1); }
  }
  var ext = gl.getExtension('OES_element_index_uint');
  var vb = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(verts), gl.STATIC_DRAW);
  var ib = gl.createBuffer(); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, ext ? new Uint32Array(idx) : new Uint16Array(idx), gl.STATIC_DRAW);
  var IT = ext ? gl.UNSIGNED_INT : gl.UNSIGNED_SHORT, CNT = idx.length, aA = gl.getAttribLocation(pr, 'aA'), U = {};
  ['uT', 'uN', 'uAsp', 'uSc', 'uOX', 'uOY', 'uCam', 'uF', 'uTilt', 'uS', 'uCurve', 'uTw', 'uAmp', 'uGap', 'uStag', 'uW', 'uPitch', 'uRoll', 'uGl', 'uPa', 'uPb', 'uPc', 'uPd', 'uPe'].forEach(function (k) { U[k] = gl.getUniformLocation(pr, k); });
  /* homepage look, framed for a tall panel */
  var K = { yaw: -14, pitch: -1, roll: -15, twist: .47, curve: .89, width: 1.18, gap: 1.09, stagger: .96, gloss: .84, speed: 1.6, amp: 1.16, scale: 1, x: 0, y: 0, f: 2.6 };
  try { var q = JSON.parse(cv.dataset.frame || '{}'); for (var k in q) K[k] = q[k]; } catch (e) {}
  var W = 0, H = 0, DPR = 1;
  function size() { DPR = Math.min(devicePixelRatio || 1, mob ? 1.25 : 1.5); W = cv.clientWidth; H = cv.clientHeight; cv.width = Math.round(W * DPR); cv.height = Math.round(H * DPR); }
  size(); addEventListener('resize', size); if ('ResizeObserver' in window) new ResizeObserver(size).observe(cv);
  var mx = 0, my = 0, sx = 0, sy = 0; addEventListener('pointermove', function (e) { mx = e.clientX / innerWidth - .5; my = e.clientY / innerHeight - .5; });
  var vis = true; if ('IntersectionObserver' in window) new IntersectionObserver(function (e) { vis = e[0].isIntersecting; }).observe(cv);
  var last = performance.now(), ph = 0, deg = Math.PI / 180;
  var frSrc = cv.dataset.frame;
  function frame(now) {
    requestAnimationFrame(frame);
    if (cv.dataset.frame !== frSrc) { frSrc = cv.dataset.frame; try { var q2 = JSON.parse(frSrc || '{}'); for (var k2 in q2) K[k2] = q2[k2]; } catch (e) {} }
    if (!vis || document.hidden) { last = now; return; }
    var dt = Math.min(.1, (now - last) / 1000); last = now; ph += dt * K.speed * 6.28318 / 8;
    sx += .04 * (mx - sx); sy += .04 * (my - sy);
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST); gl.useProgram(pr);
    gl.bindBuffer(gl.ARRAY_BUFFER, vb); gl.enableVertexAttribArray(aA); gl.vertexAttribPointer(aA, 3, gl.FLOAT, false, 0, 0); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, ib);
    var E = cv._live ? Object.assign({}, K, cv._live) : K; /* scroll effects write cv._live (advisor.js) */
    gl.uniform1f(U.uT, reduce ? 0 : ph); gl.uniform1f(U.uN, RIB); gl.uniform1f(U.uAsp, W / H); gl.uniform1f(U.uF, E.f);
    gl.uniform1f(U.uSc, E.scale); gl.uniform1f(U.uOX, E.x); gl.uniform1f(U.uOY, E.y); gl.uniform1f(U.uCam, 4.2);
    gl.uniform1f(U.uCurve, E.curve); gl.uniform1f(U.uTw, E.twist); gl.uniform1f(U.uAmp, E.amp); gl.uniform1f(U.uGap, E.gap); gl.uniform1f(U.uStag, E.stagger);
    gl.uniform1f(U.uW, E.width); gl.uniform1f(U.uPitch, E.pitch * deg); gl.uniform1f(U.uRoll, E.roll * deg); gl.uniform1f(U.uGl, E.gloss);
    gl.uniform1f(U.uS, E.s || 0); gl.uniform2f(U.uTilt, E.yaw * deg + (reduce ? 0 : .12 * sx), 0);
    if (cv.dataset.palette !== palSrc) { palSrc = cv.dataset.palette; palT = parse(palSrc); }
    var kk = reduce ? 1 : Math.min(1, dt * 3.2); for (var pi = 0; pi < 5; pi++) for (var ci = 0; ci < 3; ci++) pal[pi][ci] += (palT[pi][ci] - pal[pi][ci]) * kk;
    gl.uniform3fv(U.uPa, pal[0]); gl.uniform3fv(U.uPb, pal[1]); gl.uniform3fv(U.uPc, pal[2]); gl.uniform3fv(U.uPd, pal[3]); gl.uniform3fv(U.uPe, pal[4]);
    gl.drawElements(gl.TRIANGLES, CNT, IT, 0);
  }
  requestAnimationFrame(frame);
  }
})();
