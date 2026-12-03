// Lector de DNI: todo ocurre en este dispositivo. No envía ni guarda imágenes.
(function (g) {
  const fold = s => String(s || '').toUpperCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Z0-9]+/g, ' ').trim();
  const PROV = 'ALAVA/ARABA,ALBACETE,ALICANTE/ALACANT,ALMERIA,AVILA,BADAJOZ,ILLES BALEARS/BALEARES,BARCELONA,BURGOS,CACERES,CADIZ,CASTELLON/CASTELLO,CIUDAD REAL,CORDOBA,A CORUÑA/LA CORUÑA,CUENCA,GIRONA/GERONA,GRANADA,GUADALAJARA,GIPUZKOA/GUIPUZCOA,HUELVA,HUESCA,JAEN,LEON,LLEIDA/LERIDA,LA RIOJA,LUGO,MADRID,MALAGA,MURCIA,NAVARRA,OURENSE/ORENSE,ASTURIAS,PALENCIA,LAS PALMAS,PONTEVEDRA,SALAMANCA,SANTA CRUZ DE TENERIFE,CANTABRIA,SEGOVIA,SEVILLA,SORIA,TARRAGONA,TERUEL,TOLEDO,VALENCIA,VALLADOLID,BIZKAIA/VIZCAYA,ZAMORA,ZARAGOZA,CEUTA,MELILLA'.split(',').map(x => x.split('/').map(fold));
  const NOMP = 'ÁLAVA,ALBACETE,ALICANTE,ALMERÍA,ÁVILA,BADAJOZ,ILLES BALEARS,BARCELONA,BURGOS,CÁCERES,CÁDIZ,CASTELLÓN,CIUDAD REAL,CÓRDOBA,A CORUÑA,CUENCA,GIRONA,GRANADA,GUADALAJARA,GIPUZKOA,HUELVA,HUESCA,JAÉN,LEÓN,LLEIDA,LA RIOJA,LUGO,MADRID,MÁLAGA,MURCIA,NAVARRA,OURENSE,ASTURIAS,PALENCIA,LAS PALMAS,PONTEVEDRA,SALAMANCA,SANTA CRUZ DE TENERIFE,CANTABRIA,SEGOVIA,SEVILLA,SORIA,TARRAGONA,TERUEL,TOLEDO,VALENCIA,VALLADOLID,BIZKAIA,ZAMORA,ZARAGOZA,CEUTA,MELILLA'.split(',');
  function control(s) { let t = 0; for (let i = 0; i < s.length; i++) { const c = s[i], v = c === '<' ? 0 : /\d/.test(c) ? +c : c.charCodeAt(0) - 55; t += v * [7, 3, 1][i % 3]; } return String(t % 10); }
  function letraOk(d) { return /^\d{8}[A-Z]$/.test(d) && 'TRWAGMYFPDXBNJZSQVHLCKE'[+d.slice(0, 8) % 23] === d[8]; }
  function fechaOk(a, m, d) { const x = new Date(Date.UTC(a, m - 1, d)); return x.getUTCFullYear() === a && x.getUTCMonth() === m - 1 && x.getUTCDate() === d; }
  const iso = (a, m, d) => a + '-' + String(m).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  const num = s => s.replace(/[OQD]/g, '0').replace(/[IL]/g, '1').replace(/Z/g, '2').replace(/S/g, '5').replace(/B/g, '8').replace(/G/g, '6');
  const let_ = s => s.replace(/0/g, 'O').replace(/1/g, 'I').replace(/2/g, 'Z').replace(/5/g, 'S').replace(/8/g, 'B');
  // Distancia de edición
  function dist(a, b) { const p = [...Array(b.length + 1).keys()]; for (let i = 1; i <= a.length; i++) { let q = p[0]; p[0] = i; for (let j = 1; j <= b.length; j++) { const t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, q + (a[i - 1] === b[j - 1] ? 0 : 1)); q = t; } } return p[b.length]; }
  // Líneas <<<<: cada dato se da por bueno solo si cuadra su número de control
  function mrz(texto) {
    const ls = texto.toUpperCase().split('\n').map(x => x.replace(/[^A-Z0-9<]/g, '')).filter(x => x.length >= 10), r = {}, hoy = new Date().getFullYear();
    for (const l of ls) {
      for (let i = 0; i + 19 <= l.length && !r.dni; i++) {
        const z = l.slice(i, i + 19), so = let_(z.slice(0, 3)) + num(z.slice(3, 9)), d = num(z.slice(10, 18)) + let_(z[18]);
        if (/^[A-Z]{3}\d{6}$/.test(so) && control(so) === num(z[9]) && letraOk(d) && i <= 8) { r.soporte = so; r.dni = d; }
      }
      const m = /^.{0,2}?([0-9OQDILZSBG]{7})([MFX<])([0-9OQDILZSBG]{7})([E3][S5]P)/.exec(l);
      if (m && !r.nacimiento) {
        const n = num(m[1]), c = num(m[3]);
        if (control(n.slice(0, 6)) === n[6] && control(c.slice(0, 6)) === c[6]) {
          const yy = +n.slice(0, 2), an = (yy > hoy % 100 ? 1900 : 2000) + yy, ac = 2000 + +c.slice(0, 2);
          if (fechaOk(an, +n.slice(2, 4), +n.slice(4, 6)) && (c.startsWith('999999') || fechaOk(ac, +c.slice(2, 4), +c.slice(4, 6)))) {
            r.nacimiento = iso(an, +n.slice(2, 4), +n.slice(4, 6)); r.caducidad = c.startsWith('999999') ? 'Permanente' : iso(ac, +c.slice(2, 4), +c.slice(4, 6));
            r.sexo = m[2] === '<' ? 'X' : m[2]; r.nacionalidad = 'ESP';
          }
        }
      }
    }
    for (const l of ls) { // línea del nombre
      if (l.length < 18 || /^.{0,2}[I1L]DESP/.test(l) || (l.match(/\d/g) || []).length > 3) continue;
      const mm = /^([A-Z<]{2,}?)<<([A-Z][A-Z<]*)$/.exec(let_(l)); if (!mm) continue;
      const n = mm[2].replace(/<<.*$/, '').replace(/<[KCLS<]*$/, '').replace(/([KCL])\1{2,}.*$/, '');
      if (n.length > 1 && !/(.)\1\1/.test(mm[1] + n)) r.nombreMrz = mm[1].replace(/</g, ' ').trim() + '<<' + n.replace(/</g, ' ').trim();
    }
    return r;
  }
  // Pasaportes (2 líneas) y carnés/TIE con 3 líneas <<<<. Solo si cuadran los números de control.
  const ISO1 = { D: 'DEU' }, pais3 = t => { const x = let_(t).replace(/</g, ''); return ISO1[x] || x; };
  function fechaMrz(n, futura) { if (!/^\d{6}$/.test(n)) return ''; const hy = new Date().getFullYear() % 100, yy = +n.slice(0, 2), a = futura ? 2000 + yy : (yy > hy ? 1900 : 2000) + yy; return fechaOk(a, +n.slice(2, 4), +n.slice(4)) ? iso(a, +n.slice(2, 4), +n.slice(4)) : ''; }
  function nomMrz(t) { const m = /^([A-Z<]+?)<<([A-Z][A-Z<]*)/.exec(let_(t)); if (!m) return null; const lim = x => x.replace(/<[KCLS<]*$/, '').replace(/</g, ' ').trim(), n = lim(m[2].replace(/<<.*$/, '')), a = lim(m[1]); return n && a && !/(.)\1\1/.test(a + n) ? { a, n } : null; }
  function mrzG(texto) {
    const ls = texto.toUpperCase().split('\n').map(x => x.replace(/[^A-Z0-9<]/g, '')).filter(x => x.length >= 15), o = {};
    for (const l of ls) { // pasaporte, 2.ª línea
      for (let i = 0; i <= 2; i++) { const z = l.slice(i), nu = z.slice(0, 9), c = num(z[9] || ''), na = z.slice(10, 13), f = num(z.slice(13, 19)), cf = num(z[19] || ''), sx = z[20], ca = num(z.slice(21, 27)), cc = num(z[27] || '');
        if (z.length >= 28 && /^[A-Z0-9<]{9}$/.test(nu) && /[0-9]/.test(nu) && control(nu) === c && /^[MFX<]$/.test(sx) && control(f) === cf && control(ca) === cc && fechaMrz(f) && fechaMrz(ca, 1)) return fin({ tipo: 'PAS', numero: nu.replace(/</g, ''), nacionalidad: pais3(na), nacimiento: fechaMrz(f), caducidad: fechaMrz(ca, 1), sexo: sx === '<' ? 'X' : sx }, ls, x => /^P[A-Z<]/.test(x) && /<</.test(x) ? x.slice(5) : ''); } }
    let l2 = null; for (const l of ls) { const m = /^.{0,2}?([0-9OQDILZSBG]{7})([MFX<])([0-9OQDILZSBG]{7})([A-Z0-9<]{3})/.exec(l); if (m) { const f = num(m[1]), c = num(m[3]); if (control(f.slice(0, 6)) === f[6] && control(c.slice(0, 6)) === c[6] && fechaMrz(f.slice(0, 6)) && fechaMrz(c.slice(0, 6), 1)) l2 = { f, c, sx: m[2], na: pais3(m[4]) }; } }
    if (!l2) return null;
    for (const l of ls) { const m = /^.{0,1}?([IAC1][A-Z<])([A-Z0-9<]{3})([A-Z0-9<]{9})([0-9OILSBZ])([A-Z0-9<]{0,15})/.exec(l); if (!m) continue; const nu = m[3]; if (!/\d/.test(nu) || control(nu) !== num(m[4])) continue;
      const pa = pais3(m[2]), op = (m[5] || '').replace(/</g, ''); if (pa === 'ESP') { const ni = /^([XYZ])(.{7})(.)/.exec(op); if (!ni) continue; const d = ni[1] + num(ni[2]) + let_(ni[3]); if (!letraOk('XYZ'.indexOf(d[0]) + d.slice(1))) continue; return fin({ tipo: 'NIE', numero: d, soporte: nu.replace(/</g, ''), ...dat(l2) }, ls, n3); }
      return fin({ tipo: 'OTRO', numero: nu.replace(/</g, ''), ...dat(l2) }, ls, n3); }
    return null;
  }
  const dat = l => ({ nacionalidad: l.na, nacimiento: fechaMrz(l.f.slice(0, 6)), caducidad: fechaMrz(l.c.slice(0, 6), 1), sexo: l.sx === '<' ? 'X' : l.sx });
  const n3 = x => /<</.test(x) && !/\d.*\d.*\d/.test(x) && !/^P</.test(x) ? x : '';
  function fin(o, ls, saca) { for (const l of ls) { const n = nomMrz(saca(l)); if (n) { o.apellidos = n.a; o.nombre = n.n; } } return o; }
  const ETI = ['DOCUMENTO', 'IDENTIDAD', 'NACIONAL', 'REINO', 'APELLIDOS', 'COGNOMS', 'NOMBRE', 'NACIONALIDAD', 'NACIMIENTO', 'EMISION', 'VALIDEZ', 'SOPORTE', 'SOPORT', 'DOMICILIO', 'LUGAR', 'EQUIPO', 'SPECIMEN'];
  const esEti = t => fold(t).split(' ').some(w => w.length >= 5 && ETI.some(e => dist(w, e) <= (e.length > 6 ? 2 : 1))) || /HIJ[OA]/.test(fold(t)) || /^IDESP/.test(fold(t));
  const tiene = (t, e) => fold(t).split(' ').some(w => w.length >= 4 && dist(w, e) <= 2);
  const limpia = s => s.toUpperCase().replace(/[^A-ZÁÉÍÓÚÜÀÈÒÏÑÇ' \-·]/g, ' ').replace(/\s+/g, ' ').trim();
  const nombreLimpio = t => limpia(t.replace(/[a-zà-ÿ]/g, ' ')).replace(/^([A-Z] )+(?=[A-ZÁÉÍÓÚÑ]{2})/, '').replace(/( [A-Z])+$/, '').replace(/^[-' ]+|[-' ]+$/g, '');
  const EN = { ap: ['APELLIDOS', 'APELLIDO', 'COGNOMS'], no: ['NOMBRE'], dom: ['DOMICILIO', 'DOMICILI'], lug: ['LUGAR', 'LLOC'], hij: ['HIJO', 'HIJA', 'FILL'] };
  const esRot = (x, l) => EN[l].some(e => fold(x.t).split(' ').some(w => e.length <= 5 ? w === e || (l === 'hij' && /^HIJ[OA]/.test(w)) : (Math.abs(w.length - e.length) <= 2 && dist(w, e) <= 2))) || (l === 'dom' && /D[O0]M[I1L]C[I1L]L/.test(fold(x.t).replace(/ /g, ''))) || (l === 'lug' && /LUGAR ?DE/.test(fold(x.t)));
  const rotulo = x => Object.keys(EN).some(l => esRot(x, l)) || esEti(x.t) || /^(SEXO|SEX|EMISI|VALID|NUM)/.test(fold(x.t));
  // Textos debajo de un rótulo, alineados con él por la izquierda
  function bajo(it, l, max) {
    const ro = it.filter(x => esRot(x, l)).sort((a, b) => a.y - b.y)[0]; if (!ro) return null;
    const c = it.filter(x => x !== ro && x.y > ro.y + ro.h * .3 && Math.abs(x.x - ro.x) < .07 && x.w > x.h).sort((a, b) => a.y - b.y), r = []; let y = ro.y;
    for (const x of c) { if (rotulo(x) || /<</.test(x.t) || r.length >= max) break; if (x.y - y > x.h * 2.6) break; const me = it.filter(z => z !== x && Math.abs(z.y - x.y) < x.h * .5 && z.x > x.x + x.w * .5 && z.x - (x.x + x.w) < x.h * 1.6 && z.w > z.h && !rotulo(z)).sort((a, b) => a.x - b.x); r.push([x, ...me].map(z => z.t).join(' ')); y = x.y; }
    return r;
  }
  const lt = t => t.toUpperCase().replace(/[|_~«»*“”"\[\]{};!¡]/g, ' ').replace(/\s+/g, ' ').replace(/^[^A-Z0-9ÀÁÈÉÍÏÒÓÚÜÑÇ]+|[^A-Z0-9ÀÁÈÉÍÏÒÓÚÜÑÇ)ºª]+$/g, '').trim();
  function delante(it) {
    it = it.slice().sort((a, b) => a.y - b.y); const todo = it.map(x => x.t).join('\n'), o = { _l: it.map(x => nombreLimpio(x.t)).filter(x => x.length > 1) };
    for (const d of todo.replace(/[ .]/g, '').matchAll(/(\d{8})([A-Z])/g)) if (letraOk(d[1] + d[2])) o.dni = d[1] + d[2];
    const s = /\b([A-Z]{3}\d{6})\b/.exec(todo.replace(/ /g, '')); if (s) o.soporte = s[1];
    const f = [...todo.matchAll(/(\d{2})[ .\-]*(\d{2})[ .\-]*((?:19|20)\d{2})/g)].filter(x => fechaOk(+x[3], +x[2], +x[1])).map(x => iso(+x[3], +x[2], +x[1])).sort();
    if (f.length >= 2) { o.nacimiento = f[0]; o.caducidad = f[f.length - 1]; }
    const es = it.find(x => /(^|\s)ESP\b/.test(x.t)); if (es) { o.nacionalidad = 'ESP'; const sx = /(?:^|\s)([MF])\s+ESP/.exec(es.t) || (it.find(x => /^[MF]$/.test(x.t.trim()) && Math.abs(x.y - es.y) < es.h) || { t: '' }).t.match(/([MF])/); if (sx) o.sexo = sx[1]; }
    const ok = q => q.length > 1 && !/\d/.test(q); let ap = bajo(it, 'ap', 2), no = bajo(it, 'no', 1);
    ap = ap && ap.map(nombreLimpio).filter(ok); no = no && no.map(nombreLimpio).filter(ok);
    if (ap && ap.length) { o.apellido1 = ap[0]; if (ap[1]) o.apellido2 = ap[1]; } if (no && no.length) o.nombre = no[0];
    if (!(o.apellido1 && o.nombre) && es) { const c = it.filter(x => x.y < es.y - es.h && !rotulo(x) && !/\d/.test(x.t) && x.w > x.h * 1.2 && ok(nombreLimpio(x.t)) && !/DOCUMENTO|REINO|ESPAÑA|NACIONAL/i.test(x.t)).slice(-3); if (c.length === 3 && c[2].y - c[0].y < es.h * 6) { o.apellido1 = nombreLimpio(c[0].t); o.apellido2 = nombreLimpio(c[1].t); o.nombre = nombreLimpio(c[2].t); } }
    return o;
  }
  const variantes = m => m.split('/').flatMap(v => { v = v.trim(); const x = /^(.*), (.*)$/.exec(v); return x ? [x[2] + ' ' + x[1], v] : [v]; });
  function lugar(tm, tp) { // municipio + provincia contra la lista oficial; admite una letra mal
    const P = fold(tp), M = fold(tm); if (P.length < 4 || M.length < 3) return null;
    const cp = []; PROV.forEach((p, i) => p.forEach(n => { const d = dist(P, n); if (d <= (n.length > 6 ? 1 : 0)) cp.push([d, i, n]); })); if (!cp.length) return null; cp.sort((a, b) => a[0] - b[0]);
    const ip = cp[0][1], cm = []; ((g.MUNICIPIOS || {})[String(ip + 1).padStart(2, '0')] || []).forEach(m => variantes(m).forEach(v => { const d = dist(M, fold(v)); if (d <= (M.length > 6 ? 1 : 0)) cm.push([d, v.toUpperCase()]); }));
    cm.sort((a, b) => a[0] - b[0]); if (!cm.length || (cm[1] && cm[1][0] === cm[0][0] && cm[0][0] > 0)) return null;
    return { m: cm[0][1], p: NOMP[ip] };
  }
  function prov(t) { const P = fold(t).replace(/^\(|\)$/g, ''); let m = null; if (P.length < 4) return -1; PROV.forEach((p, i) => p.forEach(n => { const d = dist(P, n); if (d <= (n.length > 6 ? 1 : 0) && (!m || d < m[0])) m = [d, i]; })); return m ? m[1] : -1; }
  // Separa calle / municipio / provincia: primero localiza la provincia y lo que haya debajo se descarta
  function sitio(lin) {
    let a = lin.map(lt).filter(x => x.length > 1); if (!a.length) return null;
    // «OVIEDO ASTURIAS» en una sola línea → dos
    a = a.flatMap(x => { const w = x.split(' '); for (let k = 1; k < w.length; k++) { const l = lugar(w.slice(0, k).join(' '), w.slice(k).join(' ')); if (l) return [w.slice(0, k).join(' '), w.slice(k).join(' ')]; } return [x]; });
    // mejor opción: municipio oficial seguido de su provincia (la más baja)
    for (let i = a.length - 1; i > 0; i--) { const l = lugar(a[i - 1], a[i]); if (l) return { p: l.p, m: l.m, ok: 1, resto: a.slice(0, i - 1) }; }
    // si no, la primera provincia que tenga algo encima (repeticiones de la provincia no cuentan como municipio)
    for (let i = 1; i < a.length; i++) { const ip = prov(a[i]); if (ip >= 0) { const m = prov(a[i - 1]) === ip ? '' : a[i - 1]; return { p: NOMP[ip], m, ok: 0, resto: a.slice(0, i - 1) }; } }
    // sin provincia reconocible: no se adivina si hay menos de 3 líneas
    return a.length >= 3 ? { p: a[a.length - 1], m: a[a.length - 2], ok: 0, resto: a.slice(0, -2) } : null;
  }
  function detras(it) {
    it = it.slice().sort((a, b) => a.y - b.y); const o = {};
    for (const x of it) { const q = /(\d{5}[A-Z0-9]{3,4})$/.exec(x.t.toUpperCase().replace(/[^A-Z0-9]/g, '')); if (x.v && q && /[A-Z]/.test(q[1])) o.equipo = q[1]; }
    const h = it.filter(x => !x.v && !/<</.test(x.t) && !/IDESP/.test(x.t));
    let dom = bajo(h, 'dom', 5), lug = bajo(h, 'lug', 3), hij = bajo(h, 'hij', 2);
    if (!dom || dom.length < 2) { // sin rótulo: bloque de 3-4 líneas alineadas que acaba en una provincia
      for (let i = 0; i < h.length && (!dom || dom.length < 2); i++) { if (rotulo(h[i])) continue; const b = [h[i]]; for (const x of h) if (x.y > b[b.length - 1].y && Math.abs(x.x - h[i].x) < .04 && x.y - b[b.length - 1].y < x.h * 2 && !rotulo(x)) b.push(x); if (b.length >= 3 && lugar(lt(b[b.length - 2].t), lt(b[b.length - 1].t))) dom = b.map(x => x.t); }
    }
    if (dom && dom.length >= 2) {
      const q = sitio(dom); if (q) { o.provincia = q.p; if (q.m) o.municipio = q.m; if (q.ok) o._lugOk = 1;
        const di = q.resto.join(' ').replace(/\bP[O0]([0-9OLS])\b/g, (_, k) => 'P0' + num(k)).replace(/\b1Z\b/g, 'IZ'); if (di) o.direccion = di; }
    }
    if (lug && lug.length) { const q = sitio(lug), a = lug.map(lt).filter(x => x.length > 1); if (q && q.m) o.lugarNacimiento = [q.m, q.p].join(', '); else if (a.length) o.lugarNacimiento = a.slice(0, 2).join(', '); }
    if (hij && hij.length) { const p = lt(hij.join(' ')).replace(/ ?\/ ?/g, ' / '); if (p.length > 2) o.padres = p; }
    return o;
  }
  // Nombre: manda la línea <<<< (letras); de delante se cogen tildes, ñ y dónde se parten los apellidos
  function nombres(nm, votosL) {
    if (!nm) return null; const [ap, no] = nm.split('<<'), tk = ap.split(' '); const L = Object.entries(votosL);
    const mejor = b => { const c = L.filter(([x]) => fold(x) === b).sort((p, q) => tildes(q[0]) - tildes(p[0]) || q[1] - p[1]); return (c.find(x => x[1] >= 2) || c[0] || [''])[0]; };
    const r = {}; let cortes = [];
    for (let i = 1; i < tk.length; i++) { const a = tk.slice(0, i).join(' '), b = tk.slice(i).join(' '); cortes.push([a, b, (mejor(a) ? 1 : 0) + (mejor(b) ? 1 : 0)]); }
    cortes.sort((x, y) => y[2] - x[2]);
    const c = cortes[0] || [ap, '', 1], seguro = tk.length <= 2 || c[2] === 2;
    r.apellido1 = mejor(c[0]) || c[0]; r.apellido2 = c[1] ? mejor(c[1]) || c[1] : ''; r.nombre = mejor(no) || no;
    r._e = { apellido1: mejor(c[0]) && seguro ? 'azul' : 'amarillo', apellido2: mejor(c[1]) && seguro ? 'azul' : 'amarillo', nombre: mejor(no) ? 'azul' : 'amarillo' };
    return r;
  }
  const tildes = t => t.normalize('NFD').replace(/[^̀-ͯ]/g, '').length;
  // Votación: un dato se acepta al repetirse igual 2 veces y superar al doble de cualquier otra lectura
  const MIN = 2;
  class Votos {
    constructor() { this.v = {}; }
    suma(o) { if (o._c) for (const k in o._c) { this.c = this.c || {}; (this.c[k] = this.c[k] || {})[o._c[k]] = 1; } if (o._lugOk) this.ok = (this.ok || 0) + 1; if (o._l) { this.l = this.l || {}; new Set(o._l).forEach(x => this.l[x] = (this.l[x] || 0) + 1); } for (const k in o) if (o[k] && k[0] !== '_') { const m = this.v[k] = this.v[k] || {}; m[o[k]] = (m[o[k]] || 0) + 1; } }
    fijo(k) {
      if (this.c && this.c[k] && Object.keys(this.c[k]).length === 1) return Object.keys(this.c[k])[0];
      if (/^(apellido|nombre$|direccion|lugar)/.test(k)) {
        const gr = {}; for (const [t, n] of Object.entries(this.v[k] || {})) { const c = fold(t); (gr[c] = gr[c] || []).push([t, n]); }
        const l = Object.values(gr).map(x => [x, x.reduce((a, b) => a + b[1], 0)]).sort((a, b) => b[1] - a[1]);
        if (!l.length || l[0][1] < MIN || (l[1] && l[0][1] < 1.5 * l[1][1])) return '';
        const ti = t => t.normalize('NFD').replace(/[^\u0300-\u036f]/g, '').length;
        const con = l[0][0].filter(x => x[1] >= Math.max(1, l[0][1] / 3)); return (con.length ? con : l[0][0]).sort((a, b) => (con.length ? ti(b[0]) - ti(a[0]) : 0) || b[1] - a[1])[0][0];
      }
      const e = Object.entries(this.v[k] || {}).sort((a, b) => b[1] - a[1]); return e.length && e[0][1] >= MIN && (!e[1] || e[0][1] >= 1.5 * e[1][1]) ? e[0][0] : '';
    }
    todo() { const r = {}; for (const k in this.v) { const f = this.fijo(k); if (f) r[k] = f; } r._l = this.l || {}; r._n = this.v.nombreMrz || {}; r._ok = this.ok || 0; return r; }
  }
  // Junta las dos caras: verde = comprobado por dos vías; amarillo = leído varias veces, confirmar; rojo = no cuadra
  function junta(D, A) {
    const r = {}, pon = (k, v, e) => r[k] = { v: v || '', e: v ? e : 'falta' };
    for (const k of ['dni', 'soporte', 'nacimiento', 'caducidad', 'sexo', 'nacionalidad']) {
      if (D[k] && A[k]) D[k] === A[k] ? pon(k, A[k], 'verde') : (r[k] = { v: '', e: 'rojo' });
      else pon(k, A[k] || D[k], A[k] ? 'verde' : 'amarillo');
    }
    const K3 = ['apellido1', 'apellido2', 'nombre'], nn = nombres(A.nombreMrz, D._l || {}), tienD = D.apellido1 && D.nombre;
    const igual = tienD && Object.keys(A._n || {}).some(n => fold(n).replace(/ /g, '') === fold([D.apellido1, D.apellido2, D.nombre].filter(Boolean).join('')).replace(/ /g, ''));
    if (igual) K3.forEach(k => pon(k, D[k], 'azul'));                                   // las dos caras dicen lo mismo
    else if (nn && tienD) { const d = dist(fold([D.apellido1, D.apellido2, D.nombre].join(' ')), fold(A.nombreMrz)); K3.forEach(k => d <= 3 ? pon(k, D[k] || nn[k], 'amarillo') : pon(k, nn[k], 'amarillo')); }
    else K3.forEach(k => nn ? pon(k, nn[k], nn._e[k]) : pon(k, D[k], 'amarillo'));
    for (const k of ['municipio', 'provincia']) pon(k, A[k], A._ok > 1 ? 'verde' : 'amarillo');
    for (const k of ['direccion', 'lugarNacimiento', 'padres', 'equipo']) pon(k, A[k], 'amarillo');
    return r;
  }
  g.Lector = { sitio, mrzG, mrz, delante, detras, Votos, junta, fold, control, letraOk };
  // ---- motor: PP-OCR (detección + lectura) con onnxruntime, en este dispositivo ----
  const HF = new URL('lector/', document.currentScript.src).href, ORT = HF;
  let DET, REC, DIC;
  async function trae(u, prog) {
    let c = null; try { c = await caches.open('dni-modelos-3'); const r = await c.match(u); if (r) { const x = await r.arrayBuffer(); prog(x.byteLength); return x; } } catch (e) { }
    const n = await fetch(u); if (!n.ok) throw Error('descarga ' + n.status); let x;
    if (n.body && n.body.getReader) { const rd = n.body.getReader(), ps = []; let t = 0; for (;;) { const { done, value } = await rd.read(); if (done) break; ps.push(value); t += value.length; prog(value.length); } const j = new Uint8Array(t); let q = 0; ps.forEach(p => { j.set(p, q); q += p.length; }); x = j.buffer; } else { x = await n.arrayBuffer(); prog(x.byteLength); }
    try { await c.put(u, new Response(x.slice(0))); } catch (e) { } return x;
  }
  try { caches.delete('dni-modelos-2'); } catch (e) { }
  g.Lector.preparar = async function (av) {
    if (!g.ort) throw Error('no se pudo descargar el programa; revisa la conexión');
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (/Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1), seguro = apple || g.sessionStorage.getItem('seguro');
    ort.env.wasm.wasmPaths = ORT; ort.env.wasm.proxy = true; ort.env.wasm.numThreads = self.crossOriginIsolated && !seguro ? Math.min(4, navigator.hardwareConcurrency || 2) : 1;
    let t = 0; const pr = n => { t += n; av('Cargando ' + Math.min(99, Math.round(t / 21540371 * 100)) + ' %'); };
    const [a, b, w1, w2, d] = await Promise.all([trae(HF + 'det.onnx', pr), trae(HF + 'rec.onnx', pr), trae(HF + 'motor1.wasm', pr), trae(HF + 'motor2.wasm', pr), trae(HF + 'dict.txt', pr).then(x => new TextDecoder().decode(x))]);
    const wb = new Uint8Array(w1.byteLength + w2.byteLength); wb.set(new Uint8Array(w1)); wb.set(new Uint8Array(w2), w1.byteLength); ort.env.wasm.wasmBinary = wb.buffer;
    av('Arrancando el lector…'); const op = { executionProviders: ['wasm'], graphOptimizationLevel: 'all' };
    const vigila = ort.env.wasm.numThreads > 1 && setTimeout(() => { g.sessionStorage.setItem('seguro', 1); location.reload(); }, 25000);
    DET = await ort.InferenceSession.create(a, op); REC = await ort.InferenceSession.create(b, op); clearTimeout(vigila);
    DIC = ['', ...d.replace(/\r/g, '').replace(/\n$/, '').split('\n'), ' ']; g.Lector.hilos = ort.env.wasm.numThreads;
  };
  const lienzo = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  function tensor(c, me, de) { const w = c.width, h = c.height, d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data, n = w * h, f = new Float32Array(3 * n); for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) f[k * n + i] = (d[i * 4 + 2 - k] / 255 - me[k]) / de[k]; return f; }
  async function cajas(foto, lado) {
    const s = lado / Math.max(foto.width, foto.height), w = Math.round(foto.width * s / 32) * 32, h = Math.round(foto.height * s / 32) * 32, c = lienzo(w, h); const x2 = c.getContext('2d', { willReadFrequently: true }); x2.imageSmoothingQuality = 'high'; x2.drawImage(foto, 0, 0, w, h);
    const out = await DET.run({ [DET.inputNames[0]]: new ort.Tensor('float32', tensor(c, [.485, .456, .406], [.229, .224, .225]), [1, 3, h, w]) }), p = out[DET.outputNames[0]].data, vis = new Uint8Array(w * h), r = [], st = new Int32Array(w * h);
    for (let i = 0; i < w * h; i++) { if (vis[i] || p[i] < .3) continue; let n = 0, q = 0, sx = 0, sy = 0, sp = 0; const pts = []; st[q++] = i; vis[i] = 1; while (q) { const j = st[--q], X = j % w, Y = j / w | 0; pts.push(X, Y); n++; sx += X; sy += Y; sp += p[j]; if (X > 0 && !vis[j - 1] && p[j - 1] >= .3) { vis[j - 1] = 1; st[q++] = j - 1; } if (X < w - 1 && !vis[j + 1] && p[j + 1] >= .3) { vis[j + 1] = 1; st[q++] = j + 1; } if (Y > 0 && !vis[j - w] && p[j - w] >= .3) { vis[j - w] = 1; st[q++] = j - w; } if (Y < h - 1 && !vis[j + w] && p[j + w] >= .3) { vis[j + w] = 1; st[q++] = j + w; } }
      if (n < 12 || sp / n < .5) continue; const mx = sx / n, my = sy / n; let a = 0, b = 0, d = 0; for (let k = 0; k < pts.length; k += 2) { const u = pts[k] - mx, v = pts[k + 1] - my; a += u * u; b += u * v; d += v * v; }
      let an = .5 * Math.atan2(2 * b, a - d); if (Math.abs(a - d) < .3 * (a + d)) an = 0; const co = Math.cos(an), si = Math.sin(an); let u0 = 1e9, u1 = -1e9, v0 = 1e9, v1 = -1e9; for (let k = 0; k < pts.length; k += 2) { const X = pts[k] - mx, Y = pts[k + 1] - my, u = X * co + Y * si, v = -X * si + Y * co; if (u < u0) u0 = u; if (u > u1) u1 = u; if (v < v0) v0 = v; if (v > v1) v1 = v; }
      const L = u1 - u0 + 1, H = v1 - v0 + 1, e = L * H * 1.6 / (2 * (L + H)), uc = (u0 + u1) / 2, vc = (v0 + v1) / 2, kx = foto.width / w, ky = foto.height / h;
      r.push({ cx: (mx + uc * co - vc * si) * kx, cy: (my + uc * si + vc * co) * ky, L: (L + 2 * e) * kx, H: (H + 2 * e) * ky, an }); }
    return r;
  }
  function tira(foto, b, giro) { const w = Math.max(16, Math.min(1400, Math.round(b.L / b.H * 48))), c = lienzo(w, 48), x = c.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.translate(w / 2, 24); x.scale(w / b.L, 48 / b.H); x.rotate(-b.an + (giro ? Math.PI : 0)); x.translate(-b.cx, -b.cy); x.drawImage(foto, 0, 0); return c; }
  async function leeTiras(cs) {
    const W = Math.max(64, Math.ceil(Math.max(...cs.map(c => c.width)) / 32) * 32), n = 48 * W, f = new Float32Array(cs.length * 3 * n);
    cs.forEach((c, i) => { const t = tensor(c, [.5, .5, .5], [.5, .5, .5]); for (let k = 0; k < 3; k++) for (let y = 0; y < 48; y++) f.set(t.subarray(k * 48 * c.width + y * c.width, k * 48 * c.width + (y + 1) * c.width), i * 3 * n + k * n + y * W); });
    const o = (await REC.run({ [REC.inputNames[0]]: new ort.Tensor('float32', f, [cs.length, 3, 48, W]) }))[REC.outputNames[0]], [B, T, C] = o.dims;
    return cs.map((_, b) => { let t = '', ul = 0, sc = 0, m = 0; for (let i = 0; i < T; i++) { let k = 0, v = -1; const q = (b * T + i) * C; for (let j = 0; j < C; j++) if (o.data[q + j] > v) { v = o.data[q + j]; k = j; } if (k && k !== ul) { t += DIC[k] || ''; sc += v; m++; } ul = k; } return { t: t.trim(), s: m ? sc / m : 0 }; });
  }
  async function leeTodas(foto, bs) {
    const tr = []; bs.forEach(b => { const ve = Math.abs(b.an) > .9; tr.push({ b, ve, c: tira(foto, b, 0) }); if (ve && b.L / b.H > 2) tr.push({ b, ve, g: 1, c: tira(foto, b, 1) }); });
    tr.sort((p, q) => p.c.width - q.c.width); const gr = []; for (const t of tr) { const u = gr[gr.length - 1]; if (u && u.length < 6 && t.c.width < u[0].c.width * 1.5 + 40) u.push(t); else gr.push([t]); }
    for (const gq of gr) { const r = await leeTiras(gq.map(t => t.c)); gq.forEach((t, i) => Object.assign(t, r[i])); }
    const m = new Map(); tr.forEach(t => { const u = m.get(t.b); if (!u || t.s > u.s) m.set(t.b, t); });
    return [...m.values()].filter(t => t.s > .6 && t.t).map(t => t.ve ? { t: t.t, s: t.s, v: 1, x: t.b.cx / foto.width, y: t.b.cy / foto.height, w: t.b.H / foto.width, h: t.b.L / foto.height } : { t: t.t, s: t.s, x: (t.b.cx - t.b.L / 2) / foto.width, y: t.b.cy / foto.height, w: t.b.L / foto.width, h: t.b.H / foto.height });
  }
  g.Lector.fotograma = function (src, c) { const m = .05, f = Math.min(1, 1500 / c.w), o = lienzo(Math.round(c.w * (1 + 2 * m) * f), Math.round(c.h * (1 + 2 * m) * f)), x = o.getContext('2d', { willReadFrequently: true }); x.imageSmoothingQuality = 'high'; x.drawImage(src, c.x - c.w * m, c.y - c.h * m, c.w * (1 + 2 * m), c.h * (1 + 2 * m), 0, 0, o.width, o.height); return o; };
  g.Lector.nitidez = function (src, b) { const c = lienzo(480, 302), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(src, b.x, b.y, b.w, b.h, 0, 0, 480, 302); const d = x.getImageData(0, 0, 480, 302).data; let t = 0, n = 0; for (let y = 1; y < 301; y++) for (let X = 1; X < 479; X++) { const i = (y * 480 + X) * 4 + 1, l = 4 * d[i] - d[i - 4] - d[i + 4] - d[i - 1920] - d[i + 1920]; t += l * l; n++; } return t / n; };
  g.Lector.lee = async function (src, caja, cara, ya) { // cara 'auto': la reconoce sola; ya: líneas <<<< ya leídas, no se repiten
    const t0 = performance.now(), foto = g.Lector.fotograma(src, caja), bs = (await cajas(foto, 896)).filter(b => !(ya && b.cy > foto.height * .62 && b.L > foto.width * .6) && !(b.cy > foto.height * .9 && b.L > foto.width * .3 && b.H < foto.height * .05)), t1 = performance.now(), it = await leeTodas(foto, bs); foto.width = 0;
    const crudo = it.filter(x => !x.v && /</.test(x.t) || /^[A-Z0-9 ]{24,}$/.test(x.t)).sort((a, b) => a.y - b.y).map(x => x.t.replace(/ /g, '').replace(/[«‹≤]/g, '<')).join('\n'), otro = mrzG(crudo), txt = it.slice().sort((a, b) => a.y - b.y).map(x => x.t), mz = mrz(txt.filter(x => /</.test(x) || /IDESP/.test(x) || /\dESP/.test(x)).map(x => x.replace(/ /g, '').replace(/[«‹≤]/g, '<')).join('\n'));
    const esD = !!(mz.dni || mz.nacimiento || it.some(x => esRot(x, 'dom'))), cr = cara === 'auto' ? (esD || it.some(x => esRot(x, 'lug') || esRot(x, 'hij')) ? 'detras' : 'delante') : cara, o = cr === 'delante' ? (esD ? { _otra: 1 } : delante(it)) : Object.assign(detras(it), mz);
    if (otro) o._otro = otro; o._cara = cr; o._n = it.length; if (cr === 'delante') { if (o.dni) o._c = { dni: o.dni }; } else { o._c = {}; ['dni', 'soporte', 'nacimiento', 'caducidad', 'sexo', 'nacionalidad'].forEach(k => mz[k] && (o._c[k] = mz[k])); }
    o._t = txt.join('\n'); o._ms = [Math.round(t1 - t0), Math.round(performance.now() - t1), it.length]; return o;
  };
})(window);
