/* Bluebird & BlueMath · la pizarra se escribe con lo que eliges */
(() => {
'use strict';

const ASIG = [
  { id: 'matematicas', n: 'Matemáticas', c: 'var(--v-rojo)', m: 'math' },
  { id: 'fisica', n: 'Física', c: 'var(--v-verde)', m: 'math' },
  { id: 'quimica', n: 'Química', c: 'var(--paloma)', m: 'math' },
  { id: 'dibujo', n: 'Dibujo técnico', c: 'var(--v-azul)', m: 'math' },
  { id: 'lengua', n: 'Lengua', c: 'var(--tinta-2)', m: 'math' },
  { id: 'latin', n: 'Latín', c: 'var(--v-negro)', m: 'math' },
  { id: 'ingles', n: 'Inglés', c: 'var(--v-rojo)', m: 'bird' },
  { id: 'frances', n: 'Francés', c: 'var(--v-azul)', m: 'bird' },
  { id: 'aleman', n: 'Alemán', c: 'var(--v-lima)', m: 'bird' },
];
const CURSOS = {
  ninos: 'Niños desde 3 años', primaria: 'Primaria', eso12: '1.º y 2.º de ESO', eso34: '3.º y 4.º de ESO',
  bach1: '1.º de Bachillerato', bach2: '2.º de Bachillerato', universidad: 'Universidad', adultos: 'Adultos',
};
const METAS = {
  al_dia: 'Llevarla al día', suspenso: 'Aprobar el suspenso', pau: 'Preparar la PAU', nota: 'Subir nota',
  titulo: 'Sacar el título (B1, B2, C1)', hablar: 'Soltarse a hablar', bilingue: 'Apoyo al cole bilingüe', trabajo: 'Para el trabajo',
};
const DEMO = [
  ['matematicas', 'bach2', 'pau'],
  ['ingles', 'eso34', 'titulo'],
  ['quimica', 'bach1', 'suspenso'],
  ['dibujo', 'bach2', 'nota'],
  ['frances', 'adultos', 'hablar'],
  ['fisica', 'eso34', 'al_dia'],
];
const METAS_DE = { math: ['al_dia', 'suspenso', 'pau', 'nota'], bird: ['al_dia', 'suspenso', 'pau', 'titulo', 'hablar'] };

const reducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
const $ = (s, r = document) => r.querySelector(s);
const form = $('#eleccion');
const filas = { asig: $('[data-grupo="asig"]'), curso: $('[data-grupo="curso"]'), meta: $('[data-grupo="meta"]') };
const vivo = $('#en-pizarra');
// nada viene elegido: lo que viaja en el mensaje es solo lo que el cliente toca
const estado = { asigs: [], asig: null, curso: null, metas: [], meta: null };
let demo = true, tocado = false;
const asigDe = (id) => ASIG.find((x) => x.id === id);

/* ---------- chips (se pintan una vez; elegir solo cambia su propio dato) ---------- */
function chip(grupo, id, texto, color) {
  const b = document.createElement('button');
  b.type = 'button'; b.className = 'chip' + (grupo === 'asig' ? ' chip--asig' : ''); b.dataset.id = id;
  if (grupo === 'curso') b.setAttribute('role', 'radio');
  if (color) b.style.setProperty('--c', color);
  b.textContent = texto;
  b.addEventListener('click', () => elegir(grupo, id));
  return b;
}
ASIG.forEach((x) => filas.asig.append(chip('asig', x.id, x.n, x.c)));
Object.keys(CURSOS).forEach((k) => filas.curso.append(chip('curso', k, CURSOS[k])));
['al_dia', 'suspenso', 'pau', 'nota', 'titulo', 'hablar'].forEach((k) => filas.meta.append(chip('meta', k, METAS[k])));
filas.asig.setAttribute('role', 'group'); filas.meta.setAttribute('role', 'group'); filas.curso.setAttribute('role', 'radiogroup');

function aplica() {
  const hay = (f) => !estado.asigs.length || estado.asigs.some(f);
  const bird = hay((id) => asigDe(id).m === 'bird'), uni = hay((id) => ['matematicas', 'dibujo'].includes(id));
  const marcas = new Set(estado.asigs.map((id) => asigDe(id).m));
  const metas = new Set(marcas.size ? [...marcas].flatMap((m) => METAS_DE[m]) : Object.keys(METAS));
  return { curso: (k) => (k === 'ninos' || k === 'primaria' ? bird : k === 'universidad' ? uni : true), meta: (k) => metas.has(k) };
}
function pintarChips() {
  const ap = aplica();
  filas.asig.querySelectorAll('.chip').forEach((b) => b.setAttribute('aria-pressed', estado.asigs.includes(b.dataset.id)));
  const cursos = [...filas.curso.children];
  cursos.forEach((b) => {
    const on = b.dataset.id === estado.curso; b.setAttribute('aria-checked', on);
    b.disabled = !ap.curso(b.dataset.id); b.tabIndex = on || (!estado.curso && b === cursos.find((x) => !x.disabled)) ? 0 : -1;
  });
  filas.meta.querySelectorAll('.chip').forEach((b) => { b.setAttribute('aria-pressed', estado.metas.includes(b.dataset.id)); b.disabled = !ap.meta(b.dataset.id); });
  document.dispatchEvent(new CustomEvent('eleccion'));
}
// si al cambiar de asignatura algo deja de valer, se quita y se avisa al lado con «Deshacer»
const avisoEl = $('#aviso-quitado'); let antes = null;
function revisar(previo) {
  const ap = aplica(), quitado = [];
  if (estado.curso && !ap.curso(estado.curso)) { quitado.push(CURSOS[estado.curso]); estado.curso = null; }
  estado.metas.filter((m) => !ap.meta(m)).forEach((m) => quitado.push(METAS[m]));
  estado.metas = estado.metas.filter((m) => ap.meta(m));
  if (!estado.metas.includes(estado.meta)) estado.meta = estado.metas[estado.metas.length - 1] || null;
  if (quitado.length) { antes = previo; avisoEl.querySelector('span').textContent = `Quitado: ${quitado.join(', ')}`; avisoEl.hidden = false; }
  else avisoEl.hidden = true;
}
$('#deshacer').addEventListener('click', () => {
  if (!antes) return; Object.assign(estado, antes); antes = null; avisoEl.hidden = true;
  pintarChips(); pizarra.mostrar(copia());
});
const alternar = (xs, id) => { const i = xs.indexOf(id); if (i === -1) xs.push(id); else xs.splice(i, 1); return i === -1; };
function elegir(grupo, id) {
  pararDemo(); tocado = true;
  if (grupo === 'asig') {
    const previo = { ...estado, asigs: [...estado.asigs], metas: [...estado.metas] };
    const puesta = alternar(estado.asigs, id);
    estado.asig = puesta ? id : estado.asigs[estado.asigs.length - 1] || null;
    revisar(previo);
  } else if (grupo === 'meta') {
    const puesta = alternar(estado.metas, id);
    estado.meta = puesta ? id : estado.metas[estado.metas.length - 1] || null;
  } else {
    estado.curso = id;
  }
  if (grupo !== 'asig') avisoEl.hidden = true;
  pintarChips();
  pizarra.mostrar(copia());
  const partes = [estado.asig && asigDe(estado.asig).n, estado.curso && CURSOS[estado.curso], estado.meta && METAS[estado.meta]].filter(Boolean);
  vivo.textContent = partes.length ? `En la pizarra: ${partes.join(', ')}.` : '';
}
const copia = () => ({ asig: estado.asig, asigs: [...estado.asigs], curso: estado.curso, meta: estado.meta, metas: [...estado.metas] });
// flechas dentro de curso (radiogroup)
form.addEventListener('keydown', (e) => {
  const b = e.target.closest('[role=radio]'); if (!b) return;
  const k = e.key; if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(k)) return;
  e.preventDefault();
  const hs = [...b.parentElement.children]; let i = hs.indexOf(b);
  i = (i + (k === 'ArrowRight' || k === 'ArrowDown' ? 1 : -1) + hs.length) % hs.length;
  hs[i].click(); hs[i].focus();
});

/* ---------- la pizarra (WebGL2) ---------- */
function crearPizarra(aula, nombre, modo = {}) {
  const cv = aula.querySelector('.tiza'); const foto = aula.querySelector('.pz__foto');
  const W = 1152, H = 768;
  // superficie verde dentro de la foto recortada de la pizarra (herramientas/ronda4/piezas_r4.py → pizarra-objeto.json)
  const SUP = { x: 2.862, y: 3.899, w: 94.329, h: 88.592 };
  const esquinas = () => [[SUP.x, SUP.y], [SUP.x + SUP.w, SUP.y], [SUP.x + SUP.w, SUP.y + SUP.h], [SUP.x, SUP.y + SUP.h]];
  const gl = cv.getContext('webgl2', { premultipliedAlpha: true, alpha: true, antialias: false });
  let meta = null; const tex = {}; const capas = []; let raf = 0;
  const VEL = 1750; // px de trazo por segundo

  // --- encaje proyectivo del lienzo en las cuatro esquinas de la pizarra de la foto
  function adj(m) { return [m[4]*m[8]-m[5]*m[7], m[2]*m[7]-m[1]*m[8], m[1]*m[5]-m[2]*m[4], m[5]*m[6]-m[3]*m[8], m[0]*m[8]-m[2]*m[6], m[2]*m[3]-m[0]*m[5], m[3]*m[7]-m[4]*m[6], m[1]*m[6]-m[0]*m[7], m[0]*m[4]-m[1]*m[3]]; }
  function mm(a, b) { const c = Array(9); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) { let s = 0; for (let k = 0; k < 3; k++) s += a[3*i+k]*b[3*k+j]; c[3*i+j] = s; } return c; }
  function mv(m, v) { return [m[0]*v[0]+m[1]*v[1]+m[2]*v[2], m[3]*v[0]+m[4]*v[1]+m[5]*v[2], m[6]*v[0]+m[7]*v[1]+m[8]*v[2]]; }
  function base(p) { const m = [p[0][0], p[1][0], p[2][0], p[0][1], p[1][1], p[2][1], 1, 1, 1]; const v = mv(adj(m), [p[3][0], p[3][1], 1]); return mm(m, [v[0], 0, 0, 0, v[1], 0, 0, 0, v[2]]); }
  function encajar() {
    const r = aula.getBoundingClientRect();
    const fo = foto.getBoundingClientRect();
    const dst = esquinas().map(([x, y]) => [fo.left - r.left + x / 100 * fo.width, fo.top - r.top + y / 100 * fo.height]);
    // orden de esquinas: arriba-izq, arriba-der, abajo-izq, abajo-der
    const src = [[0, 0], [W, 0], [0, H], [W, H]];
    const d = [dst[0], dst[1], dst[3], dst[2]];
    let t = mm(base(d), adj(base(src)));
    t = t.map((x) => x / t[8]);
    cv.style.transform = `matrix3d(${t[0]},${t[3]},0,${t[6]},${t[1]},${t[4]},0,${t[7]},0,0,1,0,${t[2]},${t[5]},0,${t[8]})`;
    // resolución del lienzo: la de la pizarra en pantalla, algo blanda como la foto
    const ancho = Math.hypot(d[1][0] - d[0][0], d[1][1] - d[0][1]);
    const s = Math.min(1, Math.max(.35, ancho * Math.min(devicePixelRatio || 1, 2) / W * .9));
    const bw = Math.round(W * s), bh = Math.round(H * s);
    if (cv.width !== bw) { cv.width = bw; cv.height = bh; }
    pedir();
  }

  // --- GL
  let prog, loc = {};
  if (gl) {
    const vs = `#version 300 es
      in vec2 aP; uniform vec4 uR; out vec2 vUv; out vec2 vG;
      void main(){ vUv=aP; vG=uR.xy+aP*uR.zw; vec2 c=vG/vec2(${W}.,${H}.)*2.-1.; gl_Position=vec4(c.x,-c.y,0.,1.); }`;
    const fs = `#version 300 es
      precision highp float; in vec2 vUv; in vec2 vG; uniform sampler2D uT; uniform float uP,uE,uO; out vec4 o;
      void main(){
        vec4 s=texture(uT,vUv); float t=s.r, a=s.g;
        float esc=clamp((uP*1.04-t)/.04,0.,1.);
        float fr=uE*(${W}.+520.)-260.;
        float ond=38.*sin(vG.y*.045+1.3)+22.*sin(vG.y*.12+vG.x*.01)+14.*sin(vG.y*.31);
        float e=clamp((fr-vG.x-vG.y*.35+ond)/150.,0.,1.);
        vec2 bd=min(vUv,1.-vUv); float borde=smoothstep(0.,.12,bd.x)*smoothstep(0.,.18,bd.y);
        float bo=texture(uT,vUv+vec2(.02*e,.003*e),3.5).g*borde;
        float al=(a*(1.-e)+bo*.08*e)*esc*uO;
        float luz=.93+.07*(1.-vG.y/${H}.)-.04*(vG.x/${W}.);
        o=vec4(vec3(.94,.95,.92)*luz*al,al);
      }`;
    const sh = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(x)); return x; };
    prog = gl.createProgram(); gl.attachShader(prog, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, fs)); gl.linkProgram(prog);
    gl.useProgram(prog);
    for (const n of ['uR', 'uT', 'uP', 'uE', 'uO']) loc[n] = gl.getUniformLocation(prog, n);
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);
    const ap = gl.getAttribLocation(prog, 'aP'); gl.enableVertexAttribArray(ap); gl.vertexAttribPointer(ap, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  } else { cv.hidden = true; }

  const cargarMeta = () => meta || (meta = fetch('img/tiza/tiza.json').then((r) => r.json()));
  function textura(id) {
    if (tex[id]) return tex[id];
    return (tex[id] = new Promise((ok) => {
      const im = new Image(); im.decoding = 'async';
      im.onload = () => {
        if (!gl) return ok(null);
        const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im);
        gl.generateMipmap(gl.TEXTURE_2D);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        ok(t);
      };
      im.onerror = () => ok(null);
      im.src = `img/tiza/${id}.webp`;
    }));
  }

  // dónde va cada renglón en la pizarra (px del lienzo frontal)
  // dónde va cada cosa en la pizarra (px del lienzo frontal 1152×768)
  function rect(id, m, sitio) {
    if (sitio === 'curso' || sitio.startsWith('meta')) {
      if (modo.cabecera) {
        // «Pide hueco»: curso y todos los objetivos, un renglón cada uno, bajo la cabecera de asignaturas
        const s = Math.min(.58, 640 / m.w, 62 / m.h);
        const i = sitio === 'curso' ? 0 : 1 + (+sitio.slice(4) || 0);
        return [40, baseRenglones + i * 84, m.w * s, m.h * s];
      }
      const s = Math.min(.66, 560 / m.w);
      return [40, sitio === 'curso' ? 286 : 430, m.w * s, m.h * s];
    }
    if (sitio === 'dibujo') {
      const s = Math.min(1, 470 / m.w, 340 / m.h);
      const w = m.w * s, h = m.h * s;
      return [1124 - w, Math.max(190, Math.min(m.y + 40, 540 - h)), w, h];
    }
    const s = Math.min(1, 560 / m.w);
    return [34, 30, m.w * s, m.h * s];
  }

  function pedir() { if (!raf && gl) raf = requestAnimationFrame(dibujar); }
  function dibujar(now) {
    raf = 0; let activo = false;
    gl.viewport(0, 0, cv.width, cv.height); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
    for (let i = capas.length - 1; i >= 0; i--) if (capas[i].muerta) capas.splice(i, 1);
    for (const c of capas) {
      if (c.anim) {
        const a = c.anim; const k = Math.min(1, (now - (a.t0 ?? (a.t0 = now))) / a.dur);
        c[a.prop] = a.desde + (a.hasta - a.desde) * (a.ease ? a.ease(k) : k);
        if (k >= 1) { c.anim = null; a.fin && a.fin(); } else activo = true;
      }
      if (!c.t) continue;
      gl.bindTexture(gl.TEXTURE_2D, c.t);
      gl.uniform4f(loc.uR, ...c.r); gl.uniform1f(loc.uP, c.p); gl.uniform1f(loc.uE, c.e); gl.uniform1f(loc.uO, c.o);
      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    if (activo) pedir();
  }
  const animar = (c, prop, hasta, dur, ease) => new Promise((fin) => {
    if (reducido || inmediato || dur <= 0) { c[prop] = hasta; pedir(); return fin(); }
    c.anim = { prop, desde: c[prop], hasta, dur, ease, fin }; pedir();
  });
  const salida = (k) => 1 - Math.pow(1 - k, 2.2);

  // capas vivas por sitio
  const sitios = { titulo: null, dibujo: null, curso: null, meta: null };
  let turno = 0;

  async function nueva(id, sitio) {
    const m = (await cargarMeta())[id]; if (!m) return null;
    const t = await textura(id);
    const c = { id, t, r: rect(id, m, sitio), p: 0, e: 0, o: 1, largo: m.largo, meta: m };
    capas.push(c); return c;
  }
  async function borrar(c) {
    if (!c) return;
    await animar(c, 'e', 1, 520, (k) => k);
    // queda el polvo; los fantasmas viejos se van apagando
    const fantasmas = capas.filter((x) => x.e >= 1 && x !== c);
    fantasmas.slice(0, Math.max(0, fantasmas.length - 3)).forEach((x) => (x.muerta = true));
    fantasmas.forEach((x) => (x.o *= .7));
    pedir();
  }
  async function escribir(c, mi) {
    if (!c || mi !== turno) return;
    const dur = Math.min(1500, Math.max(380, c.largo / VEL * 1000));
    await animar(c, 'p', 1, dur, salida);
  }

  let inmediato = false;
  let baseRenglones = 210, filasCab = 1;
  async function mostrar(st, opc = {}) {
    inmediato = !!opc.inmediato;
    const mi = ++turno;
    // si algo se estaba escribiendo, se termina de golpe
    capas.forEach((c) => { if (c.anim) { c[c.anim.prop] = c.anim.hasta; const f = c.anim.fin; c.anim = null; f && f(); } });
    const quiere = {};
    if (st.asig) { quiere.titulo = 'titulo_' + st.asig; if (!modo.cabecera) quiere.dibujo = 'dibujo_' + st.asig; }
    if (st.curso) quiere.curso = 'r_' + st.curso;
    if (modo.cabecera) (st.metas || []).slice(0, 5).forEach((m, i) => (quiere['meta' + i] = 'r_' + m));
    else if (st.meta) quiere.meta = 'r_' + st.meta;
    const otras = (st.asigs || []).filter((id) => id !== st.asig).slice(modo.cabecera ? -8 : -3);
    otras.forEach((id, i) => (quiere['extra' + i] = 'titulo_' + id));
    const firma = (o) => Object.keys(o).filter((k) => k.startsWith('extra')).sort().map((k) => (o[k] && o[k].id) || o[k]).join('|');
    const extrasCambian = firma(quiere) !== firma(sitios);
    const cambian = Object.keys(quiere).filter((k) => !sitios[k] || sitios[k].id !== quiere[k] || (k.startsWith('extra') && extrasCambian));
    let cab = null;
    if (modo.cabecera) {
      const M = await cargarMeta();
      const ids = (st.asigs || []).filter((id) => M['titulo_' + id]);
      const ANCHO = 1088, HUECO = 40;
      const largo = ids.reduce((t, id) => t + M['titulo_' + id].w * (104 / M['titulo_' + id].h) + HUECO, 0);
      const ALTO = largo > ANCHO ? 84 : 104, PASO = ALTO + 12;
      cab = {}; let x = 0, fila = 0;
      ids.forEach((id) => {
        const m = M['titulo_' + id]; let w = m.w * (ALTO / m.h), h = ALTO;
        if (w > ANCHO) { h *= ANCHO / w; w = ANCHO; }
        if (x > 0 && x + w > ANCHO) { fila++; x = 0; }
        cab[id] = [32 + x, 30 + fila * PASO + (ALTO - h) / 2, w, h]; x += w + HUECO;
      });
      const filas = ids.length ? fila + 1 : 1;
      baseRenglones = 30 + filas * PASO + 66;
      // lo que no quepa en la pizarra no se escribe (el mensaje sí lo lleva todo)
      Object.keys(quiere).filter((k) => k.startsWith('meta') && baseRenglones + (1 + +k.slice(4)) * 84 + 62 > 756).forEach((k) => delete quiere[k]);
      // si cambia el número de filas de la cabecera, los renglones bajan o suben: se reescriben
      if (filas !== filasCab) Object.keys(quiere).filter((k) => (k === 'curso' || k.startsWith('meta')) && !cambian.includes(k)).forEach((k) => cambian.push(k));
      filasCab = filas;
    }
    // en la cabecera de «Pide hueco» todas las asignaturas comparten fila: si cambia la fila, se reescribe entera
    if (modo.cabecera && cambian.some((k) => k === 'titulo' || k.startsWith('extra'))) Object.keys(quiere).filter((k) => (k === 'titulo' || k.startsWith('extra')) && !cambian.includes(k)).forEach((k) => cambian.push(k));
    const sobran = Object.keys(sitios).filter((k) => sitios[k] && (!(k in quiere) || cambian.includes(k)));
    // lo que sigue igual pero quedó a medio escribir (p. ej. se interrumpió la demostración) se termina de escribir
    const pendientes = Object.keys(quiere).filter((k) => !cambian.includes(k) && sitios[k] && sitios[k].p < 1);
    if (!cambian.length && !sobran.length && !pendientes.length) return;
    const nuevas = {};
    await Promise.all(cambian.map(async (k) => { nuevas[k] = await nueva(quiere[k], k.startsWith('extra') ? 'extra' : k); }));
    if (mi !== turno) { Object.values(nuevas).forEach((c) => c && (c.muerta = true)); return; }
    // las otras asignaturas, en pequeño y en fila, debajo de todo
    // si no caben en una fila, se encogen todas por igual
    if (cab) ['titulo', ...Object.keys(quiere).filter((k) => k.startsWith('extra'))].forEach((k) => { const c = nuevas[k] || sitios[k]; if (c) { const r = cab[c.id.replace('titulo_', '')]; if (r) c.r = r; } });
    const ks = modo.cabecera ? [] : Object.keys(quiere).filter((k) => k.startsWith('extra')).sort().filter((k) => nuevas[k] || sitios[k]);
    const anchos = ks.map((k) => { const c = nuevas[k] || sitios[k]; return c.r[2] * (86 / c.r[3]); });
    const total = anchos.reduce((a, b) => a + b, 0) + 34 * Math.max(0, ks.length - 1);
    const f = Math.min(1, 1080 / Math.max(total, 1));
    let x = 40;
    ks.forEach((k, i) => { const c = nuevas[k] || sitios[k]; const w = anchos[i] * f, h = 86 * f; c.r = [x, 548 + (86 - h) / 2, w, h]; x += w + 40 * f; });
    const viejas = sobran.map((k) => sitios[k]);
    sobran.forEach((k) => delete sitios[k]);
    cambian.forEach((k) => (sitios[k] = nuevas[k]));
    await Promise.all(viejas.map(borrar));
    const orden = modo.cabecera
      ? ['titulo', ...Object.keys(sitios).filter((k) => k.startsWith('extra')).sort((x, y) => sitios[x].r[1] - sitios[y].r[1] || sitios[x].r[0] - sitios[y].r[0]), 'curso', 'meta0', 'meta1', 'meta2', 'meta3', 'meta4']
      : ['titulo', 'dibujo', 'curso', 'meta', 'extra0', 'extra1', 'extra2'];
    for (const k of orden) if (cambian.includes(k) || pendientes.includes(k)) await escribir(sitios[k], mi);
    inmediato = false;
    return mi === turno;
  }

  // pizarra usada: polvo de una clase anterior
  async function polvo() {
    for (const [id, x, y] of [['r_nota', 560, 610]]) {
      const c = await nueva(id, 'polvo'); if (!c) continue;
      c.r[0] = x; c.r[1] = y; c.p = 1; c.e = 1; c.o = .9;
    }
    pedir();
  }

  addEventListener('resize', encajar);
  if (foto.complete) encajar(); foto.addEventListener('load', encajar);
  document.fonts && document.fonts.ready.then(encajar);
  // para la prueba de estrés: qué hay escrito en cada sitio (id:progreso)
  window['__' + nombre] = () => Object.fromEntries(Object.entries(sitios).filter(([, c]) => c).map(([k, c]) => [k, `${c.id}:${c.p.toFixed(2)}:${c.e.toFixed(2)}`]));
  return { mostrar, polvo, encajar };
}
const pizarra = crearPizarra($('.pz--hueco'), 'pizarra', { cabecera: true });
const portada = crearPizarra($('.pz--portada'), 'portada');

/* ---------- portada: la pizarra va enseñando casos (nunca toca la elección ni el mensaje) ---------- */
let iDemo = 0, tDemo = 0, visible = true;
function pararDemo() { /* la demostración vive en la portada; elegir abajo no la toca */ }
async function siguienteDemo(primera) {
  clearTimeout(tDemo);
  if (!visible || document.hidden) { tDemo = setTimeout(siguienteDemo, 1200); return; }
  const [a, c, m] = DEMO[iDemo++ % DEMO.length];
  await portada.mostrar({ asig: a, asigs: [a], curso: c, meta: m }, { inmediato: primera === true });
  if (!reducido) tDemo = setTimeout(siguienteDemo, 2600);
}
new IntersectionObserver(([e]) => (visible = e.isIntersecting), { threshold: .35 }).observe($('.pz--portada'));

/* ---------- el mensaje: solo lo que el cliente ha tocado; editable ---------- */
const mas = { para: null, formato: null, cuando: null };
const texto = $('#texto'), grande = $('#eleccion-grande'), nombre = $('#nombre'), enviar = $('#enviar-correo');
let editado = false;
const y = (ult) => (/^(i|hi)/i.test(ult) && !/^(hie|hia|hio)/i.test(ult) ? ' e ' : ' y ');
const lista = (xs) => xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + y(xs[xs.length - 1]) + xs[xs.length - 1];
const EN = { primaria: 'en Primaria', eso12: 'en 1.º o 2.º de ESO', eso34: 'en 3.º o 4.º de ESO', bach1: 'en 1.º de Bachillerato', bach2: 'en 2.º de Bachillerato', universidad: 'en la universidad' };
const META_TXT = { al_dia: 'llevarla al día', suspenso: 'aprobar un suspenso', pau: 'preparar la PAU', nota: 'subir nota',
  titulo: 'sacar un título oficial (B1, B2 o C1)', hablar: 'soltarse a hablar', bilingue: 'tener apoyo con el cole bilingüe', trabajo: 'usarlo en el trabajo' };
function redactar() {
  const f = [];
  const n = nombre.value.trim().replace(/\s+/g, ' ');
  f.push(n ? `Hola, soy ${n}.` : 'Hola.');
  const as = estado.asigs.map((id) => asigDe(id).n);
  const c = estado.curso, p = mas.para;
  const pequeno = c === 'ninos' || c === 'primaria';
  let para = '';
  if (p === 'hijo') para = c === 'adultos' ? ' para un adulto de la familia' : ' para mi hijo o hija';
  if (p === 'mi') para = pequeno ? ' para un niño o niña' : ' para mí';
  f.push(`Quería información sobre ${as.length ? 'clases de ' + lista(as) : 'vuestras clases'}${para}.`);
  if (c === 'ninos') f.push('Es para Infantil, desde los 3 años.');
  else if (c === 'adultos') f.push(p === 'hijo' ? '' : 'Es para adultos.');
  else if (c) f.push(p === 'hijo' ? `Está ${EN[c]}.` : p === 'mi' && !pequeno ? `Estoy ${EN[c]}.` : `Es para ${EN[c].replace(/^en (la )?/, '')}.`);
  if (estado.metas.length) f.push(`El objetivo es ${lista(estado.metas.map((m) => META_TXT[m]))}.`);
  if (mas.formato) f.push({ grupo: 'Mejor en grupo pequeño.', particular: 'Mejor en clase particular.', consejo: '¿Nos aconsejáis grupo o particular?' }[mas.formato]);
  if (mas.cuando) f.push({ tarde: 'Por la tarde nos viene mejor.', manana: 'Por la mañana nos viene mejor.', igual: 'De horario nos adaptamos.' }[mas.cuando]);
  f.push('¿Tenéis hueco? Gracias.');
  return f.filter(Boolean).join(' ').replace(/\s{2,}/g, ' ');
}
function correo() {
  const marcas = new Set(estado.asigs.map((id) => asigDe(id).m));
  const a = marcas.size ? [...marcas].map((m) => (m === 'math' ? 'academia@bluemath.es' : 'academia@bluebird.es')) : ['academia@bluemath.es', 'academia@bluebird.es'];
  const as = estado.asigs.map((id) => asigDe(id).n);
  const asunto = [as.length ? 'Clases de ' + lista(as) : 'Información de clases', estado.curso && CURSOS[estado.curso]].filter(Boolean).join(' · ');
  return { a, asunto };
}
const esc = (t) => t.replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
function crecer() { texto.style.height = 'auto'; texto.style.height = Math.max(texto.scrollHeight + 2, 96) + 'px'; }
function actualizar() {
  if (!editado) { texto.value = redactar(); base = texto.value; }
  crecer();
  const c = correo();
  enviar.href = `mailto:${c.a.join(',')}?subject=${encodeURIComponent(c.asunto)}&body=${encodeURIComponent(texto.value.trim() || redactar())}`;
  barra();
}
// si el cliente ha escrito, se respeta: solo se cambia la parte que generamos nosotros si sigue intacta
let base = '';
function cambio() {
  const nueva = redactar();
  if (!editado) { base = nueva; actualizar(); return; }
  if (base && texto.value.includes(base)) { texto.value = texto.value.replace(base, nueva); base = nueva; }
  actualizar();
}
document.addEventListener('eleccion', cambio);
texto.addEventListener('input', () => { editado = !!texto.value.trim(); actualizar(); });
nombre.addEventListener('input', cambio);
document.querySelectorAll('[data-mas]').forEach((fila) => {
  fila.setAttribute('role', 'radiogroup');
  const hs = [...fila.querySelectorAll('.chip')];
  hs.forEach((x, i) => { x.setAttribute('aria-checked', 'false'); x.tabIndex = i ? -1 : 0; });
  fila.addEventListener('click', (e) => {
    const b = e.target.closest('.chip'); if (!b) return;
    const k = fila.dataset.mas; mas[k] = mas[k] === b.dataset.v ? null : b.dataset.v;
    hs.forEach((x) => { const on = x.dataset.v === mas[k]; x.setAttribute('aria-checked', on); x.tabIndex = on || (!mas[k] && x === hs[0]) ? 0 : -1; });
    cambio();
  });
});
$('#mas').addEventListener('keydown', (e) => {
  const b = e.target.closest('.chip'); if (!b) return;
  if (!['ArrowRight', 'ArrowLeft', 'ArrowDown', 'ArrowUp'].includes(e.key)) return;
  e.preventDefault();
  const hs = [...b.parentElement.children]; let i = hs.indexOf(b);
  i = (i + (e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : -1) + hs.length) % hs.length;
  hs[i].click(); hs[i].focus();
});
$('#copiar').addEventListener('click', async () => {
  const ok = $('#copiado');
  try { await navigator.clipboard.writeText(texto.value); }
  catch { texto.select(); document.execCommand('copy'); }
  $('#copiar').classList.add('hecho'); ok.textContent = 'Copiado';
  setTimeout(() => { $('#copiar').classList.remove('hecho'); ok.textContent = ''; }, 1800);
});

/* ---------- barra de móvil: lo elegido y enviar, mientras el mensaje no está a la vista ---------- */
const barraEl = $('#barra'), visibles = new Set();
function barra() {
  const resumen = [...estado.asigs.map((id) => asigDe(id).n), estado.curso && CURSOS[estado.curso]].filter(Boolean).join(' · ');
  $('#barra-resumen').textContent = resumen;
  barraEl.hidden = !(tocado && resumen && visibles.size === 0);
}
const vigia = new IntersectionObserver((es) => { es.forEach((e) => (e.isIntersecting ? visibles.add(e.target) : visibles.delete(e.target))); barra(); });
[$('.carta'), $('.portada'), $('.pie')].forEach((el) => el && vigia.observe(el));

/* ---------- abierto ahora (horario de Google, hora de Madrid) ---------- */
(() => {
  try {
    const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date()).map((x) => [x.type, x.value]));
    const FESTIVOS = new Set(['2026-03-21', '2026-04-02', '2026-04-03', '2026-05-01', '2026-05-02', '2026-06-24', '2026-08-15', '2026-10-12', '2026-11-02', '2026-12-07', '2026-12-08', '2026-12-25', '2027-01-01', '2027-01-06', '2027-03-19', '2027-03-25', '2027-03-26', '2027-05-01', '2027-08-16', '2027-10-12', '2027-11-01', '2027-12-06', '2027-12-08', '2027-12-25']);
    const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
    const abre = (f) => f.getUTCDay() >= 1 && f.getUTCDay() <= 5 && !FESTIVOS.has(f.toISOString().slice(0, 10));
    const f = new Date(Date.UTC(+p.year, +p.month - 1, +p.day)), hoy = abre(f);
    const m = +p.hour * 60 + +p.minute;
    const abierto = hoy && ((m >= 540 && m < 840) || (m >= 960 && m < 1260));
    let t;
    if (abierto) t = `Abierto · hasta las ${m < 840 ? '14:00' : '21:00'}`;
    else if (hoy && m < 540) t = 'Cerrado · abre hoy a las 9:00';
    else if (hoy && m < 960) t = 'Cerrado · abre hoy a las 16:00';
    else { let k = 0; do { f.setUTCDate(f.getUTCDate() + 1); k++; } while (!abre(f) && k < 30); t = `Cerrado · abre ${k === 1 ? 'mañana' : 'el ' + DIAS[f.getUTCDay()]} a las 9:00`; }
    document.querySelectorAll('[data-abierto]').forEach((el) => { el.querySelector('span').textContent = t; el.classList.toggle('si', abierto); el.hidden = false; });
    // pie: la semana que viene por delante, con hoy destacado y los festivos
    const ul = document.getElementById('semana');
    if (ul) {
      const D = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];
      const hoyF = new Date(Date.UTC(+p.year, +p.month - 1, +p.day));
      [1, 2, 3, 4, 5, 6, 0].forEach((dia) => {
        const d = new Date(hoyF); d.setUTCDate(hoyF.getUTCDate() + ((dia - hoyF.getUTCDay() + 7) % 7));
        const iso = d.toISOString().slice(0, 10), lab = dia >= 1 && dia <= 5;
        const li = document.createElement('li'); if (iso === hoyF.toISOString().slice(0, 10)) li.className = 'hoy';
        const a = document.createElement('span'); a.textContent = D[dia];
        const b = document.createElement('span'); b.textContent = !lab ? 'Cerrado' : FESTIVOS.has(iso) ? 'Festivo · cerrado' : '9:00–14:00 · 16:00–21:00';
        li.append(a, b); ul.append(li);
      });
    }
  } catch { /* sin Intl: no se muestra */ }
})();

pintarChips();
pizarra.polvo();
siguienteDemo(true);
})();

/* indicador de desplazamiento: se va en cuanto se baja un poco (y deja de ser enfocable) */
;(() => { const d = document.querySelector('.desliza'); if (!d) return; const ver = () => d.classList.toggle('fuera', scrollY > 40); addEventListener('scroll', ver, { passive: true }); ver(); })();
