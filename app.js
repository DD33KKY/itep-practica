/* App iPhone iTEP: practica repetible, preguntas que cambian. Clave de guardado propia: itep_iphone_v1. No usa diario_v1 ni itep_cuaderno_v1. */
(function () {
  "use strict";
  var D = window.DATOS, G = window.Gen, KEY = "itep_iphone_v1";
  var INT = [1, 2, 4, 7], FIN = "2027-01-14";   // GAME-1: repaso ajustado al examen (15-ene-2027); nada vence despues del 14-ene
  var TN = { T1: "Tema 1: to be", T2: "Tema 2: artículos y plurales", T3: "Tema 3: presente simple", T4: "Tema 4: pasado simple", T5: "Tema 5: posesivos y 's", T6: "Tema 6: preposiciones y wh", VOC: "Vocabulario", REA: "Lectura" };
  var RN = { mm: "much / many / some / any", plural: "plurales", art: "a / an / the / (nada)", cont: "incontables", be: "am / is / are", ps: "presente simple", pas: "pasado simple", pos: "posesivos", prep: "in / on / at / to", wh: "What / Who / Where / When", voc: "palabras nuevas", rea: "leer y entender" };
  var BLQ = [{ k: "repaso", m: 5, n: "Repaso de errores" }, { k: "tema", m: 25, n: "Lección y práctica del tema de hoy" }, { k: "escribir", m: 10, n: "Escribir o hablar (consigna de hoy)" }, { k: "cierre", m: 20, n: "Test de cierre (preguntas nuevas)" }];
  var $ = function (s) { return document.querySelector(s); };
  function p2(n) { return n < 10 ? "0" + n : "" + n; }
  function fechaDe(d) { return d.getFullYear() + "-" + p2(d.getMonth() + 1) + "-" + p2(d.getDate()); }
  function hoy() { return fechaDe(new Date()); }
  function addDias(f, n) { var d = new Date(f + "T12:00:00"); d.setDate(d.getDate() + n); return fechaDe(d); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function venceEn(n) { var d = addDias(hoy(), n); return (hoy() <= FIN && d > FIN) ? FIN : d; }
  var contCargado = false;   // true cuando contenido.js (VOC/REA nuevos) ya se mezclo en el banco
  function TSEL() { return ["T1", "T2", "T3", "T4", "T5", "T6"].concat(contCargado ? ["VOC", "REA"] : []); }
  function conTexto(q) { if (q && !q.texto && q.id) { var b = D.banco.filter(function (x) { return x.id === q.id; })[0]; if (b && b.texto) { q.texto = b.texto; q.texto_es = b.texto_es; } if (b && b.palabra && !q.palabra) q.palabra = b.palabra; } return q; }
  function newRng() { var a = new Uint32Array(1); try { crypto.getRandomValues(a); } catch (e) { a[0] = (Math.random() * 4294967295) >>> 0; } return G.mul(a[0] ^ (Date.now() & 0xffffffff)); }
  var R = newRng();
  function shuf(a) { return G.shuf(R, a); }
  var LET = "ABCD";

  /* ---------- estado ---------- */
  var memOnly = false;
  function nuevo() { return { v: 1, dia: 1, plan: null, vistas: {}, hoyF: "", hoyIds: [], stats: {}, reglas: {}, errores: [], dominadas: 0, hist: [], conf: { oscuro: false }, sets: {} }; }
  function cargar() {
    try { var r = localStorage.getItem(KEY); if (r) { var s = JSON.parse(r); if (s && s.v === 1) { var b = nuevo(); for (var k in b) if (!(k in s)) s[k] = b[k]; return s; } } } catch (e) { memOnly = true; }
    return nuevo();
  }
  var ST = cargar();
  function guardar() { try { var j = JSON.stringify(ST); if (j.length > 1500000) { ST.hist = ST.hist.slice(-30); j = JSON.stringify(ST); } localStorage.setItem(KEY, j); } catch (e) { memOnly = true; } }   // tope de tamano del estado
  function diaHoy() {
    var h = hoy();
    if (ST.hoyF !== h) { ST.hoyF = h; ST.hoyIds = []; ST.sets = {}; }
    if (!ST.plan || ST.plan.fecha !== h) { if (ST.plan) ST.dia++; ST.plan = { fecha: h, hechos: {}, foco: calcFoco() }; }
    guardar();
  }
  function acc(o) { return o && o.n ? o.ok / o.n : null; }
  function calcFoco() {
    var tema = null, mejor = 2;
    var a2 = acc(ST.stats.T2);
    if (a2 === null || (ST.stats.T2.n < 5) || a2 < 0.6) tema = "T2";
    else { TSEL().forEach(function (t) { var a = acc(ST.stats[t]); if (a !== null && ST.stats[t].n >= 5 && a < mejor) { mejor = a; tema = t; } }); if (mejor >= 0.6 || !tema) tema = TSEL()[(ST.dia + 1) % TSEL().length]; }
    var regs = { T1: ["be"], T2: ["mm", "plural", "art", "cont"], T3: ["ps"], T4: ["pas"], T5: ["pos"], T6: ["prep", "wh"], VOC: ["voc"], REA: ["rea"] }[tema], reg = regs[0], peor = 2;
    if (tema === "T2") { var am = acc(ST.reglas.mm); if (am === null || ST.reglas.mm.n < 3 || am < 0.8) reg = "mm"; else { regs.forEach(function (r) { var a = acc(ST.reglas[r]); if (a === null) a = -1; if (a < peor) { peor = a; reg = r; } }); } }
    else { regs.forEach(function (r) { var a = acc(ST.reglas[r]); if (a === null) a = -1; if (a < peor) { peor = a; reg = r; } }); }
    return { tema: tema, regla: reg };
  }
  function foco() { return ST.plan.foco; }
  function marcar(k) { ST.plan.hechos[k] = true; guardar(); }

  /* ---------- construccion de sets ---------- */
  function norm(s) { return s.toLowerCase().replace(/[’‘]/g, "'").replace(/\s+/g, " ").replace(/[.!?]+$/, "").trim(); }
  function clavePreg(q) { return q.id; }
  function textoClave(q) { return norm(q.q) + "|" + q.opciones[q.correcta]; }
  var BANKTXT = {}; D.banco.forEach(function (b) { BANKTXT[norm(b.q)] = 1; });
  function vistaHoy(id) { return ST.hoyIds.indexOf(id) >= 0; }
  function copiar(q) { var c = JSON.parse(JSON.stringify(q)); return c; }
  /* FIX-A32 (M2): FUERA = preguntas del banco que son de otro tema (futuro, presente perfecto, was/were en T6). Solo se saltan en la lección diaria (sinFuera=true); el banco y las claves no cambian. */
  var FUERA = {"B-T4-004":1,"B-T4-008":1,"B-T4-009":1,"B-T4-010":1,"B-T4-019":1,"B-T4-027":1,"B-T4-029":1,"B-T4-034":1,"B-T5-015":1,"B-T5-023":1,"B-T5-039":1,"B-T5-040":1,"B-T6-001":1};
  function elegir(tema, n, regla, soloNuevas, yaTextos, sinFuera) {
    var out = [], usados = {}, txt = yaTextos || {};
    var banco = D.banco.filter(function (q) { return q.tema === tema && !vistaHoy(q.id) && !(sinFuera && FUERA[q.id]); });
    var nuevas = shuf(banco.filter(function (q) { return !ST.vistas[q.id]; })), viejas = soloNuevas ? [] : shuf(banco.filter(function (q) { return ST.vistas[q.id]; }));
    var pool = nuevas.concat(viejas), genOk = !!G.REGLAS[tema];
    var nGen = genOk ? (regla ? Math.min(6, n) : Math.ceil(n / 2)) : 0;
    var nBank = Math.min(pool.length, n - nGen); nGen = n - nBank;
    var i, q, fr = 0;
    // si hay regla de foco, esas preguntas generadas van primero
    for (i = 0; i < 500 && out.length < nGen; i++) {
      q = G.make(tema, regla && out.length < Math.min(6, n) ? regla : null, R);
      if (!q || usados[q.id] || BANKTXT[norm(q.q)] || vistaHoy(q.id) || txt[textoClave(q)] || (soloNuevas && ST.vistas[q.id])) continue;
      usados[q.id] = 1; txt[textoClave(q)] = 1; out.push(q);
    }
    for (i = 0; i < pool.length && out.length < n; i++) { q = copiar(pool[i]); if (txt[textoClave(q)] || (q.palabra && txt["P|" + q.palabra])) continue; txt[textoClave(q)] = 1; if (q.palabra) txt["P|" + q.palabra] = 1; out.push(q); }
    // si el banco y el generador no alcanzan (VOC / REA): repetir las ya vistas hoy, avisando
    // reciclaje (PUB-1): si ya no quedan nuevas, repetir primero las falladas y luego las vistas hace más tiempo (banco + generadas)
    if (out.length < n) {
      var cand = {}, lista = [], fall = {};
      ST.errores.forEach(function (e) { fall[e.id] = 1; });
      D.banco.forEach(function (x) { if (x.tema === tema && !usados[x.id] && !(sinFuera && FUERA[x.id])) cand[x.id] = x; });
      if (genOk) for (i = 0; i < 3000; i++) { q = G.make(tema, null, R); if (q && !usados[q.id] && !cand[q.id] && !BANKTXT[norm(q.q)]) cand[q.id] = q; }
      Object.keys(cand).forEach(function (k) { if (!txt[textoClave(cand[k])]) lista.push(cand[k]); });
      lista = shuf(lista).sort(function (a, b) { var fa = fall[a.id] ? 0 : 1, fb = fall[b.id] ? 0 : 1; if (fa !== fb) return fa - fb; return (ST.vistas[a.id] || 0) - (ST.vistas[b.id] || 0); });
      for (i = 0; i < lista.length && out.length < n; i++) { q = copiar(lista[i]); if (q.palabra && txt["P|" + q.palabra]) continue; if (q.palabra) txt["P|" + q.palabra] = 1; q.repetida = true; txt[textoClave(q)] = 1; usados[q.id] = 1; out.push(q); }
    }
    return out;
  }
  function colocar(q, destino) {
    var idx = [0, 1, 2, 3].filter(function (i) { return i !== q.correcta; }); idx = shuf(idx);
    var orden = []; var k = 0;
    for (var p = 0; p < 4; p++) orden.push(p === destino ? q.correcta : idx[k++]);
    var c = copiar(q); c.opciones = orden.map(function (i) { return q.opciones[i]; }); c.exp = orden.map(function (i) { return q.exp[i]; }); c.opciones_es = orden.map(function (i) { return q.opciones_es[i]; }); c.correcta = destino;
    return c;
  }
  function mediciones(lst) {
    var L = [0, 0, 0, 0], mas = 0;
    lst.forEach(function (q) { L[q.correcta]++; var c = q.opciones[q.correcta].length, mx = 0; q.opciones.forEach(function (o, i) { if (i !== q.correcta && o.length >= mx) mx = o.length; }); if (c > mx) mas++; });
    return { letras: L, masLarga: mas };
  }
  function finalizar(lst) {
    var n = lst.length, maxL = Math.ceil(n * 0.4), minL = Math.floor(n / 5), maxLong = Math.ceil(n * 0.3), mejor = null;   // 10 preguntas: cada letra correcta de 2 a 4 veces
    for (var t = 0; t < 60; t++) {
      var dest = []; for (var i = 0; i < n; i++) dest.push(i % 4);
      var cnt = [0, 0, 0, 0]; dest.forEach(function (d) { cnt[d]++; });
      for (var mv = 0; mv < 3; mv++) {   // mueve 0 a 3 respuestas de una letra a otra (sin salir de 2 a 4) para que el reparto no sea siempre igual
        var de = Math.floor(R() * 4), a = Math.floor(R() * 4);
        if (de === a || cnt[de] <= minL || cnt[a] >= maxL) continue;
        var pos = dest.indexOf(de); dest[pos] = a; cnt[de]--; cnt[a]++;
      }
      dest = shuf(dest);
      var r = shuf(lst).map(function (q, i) { return colocar(q, dest[i]); });
      var m = mediciones(r);
      if (m.letras.every(function (x) { return x <= maxL; }) && m.masLarga <= maxLong) { r.cumple = true; return r; }
      if (!mejor) mejor = r;
    }
    mejor.cumple = false; return mejor;
  }
  /* arma una serie y repite la seleccion (no solo el orden) hasta cumplir: letra <= 4 de 10 y correcta mas larga <= 3 de 10 */
  function armar(f) { var mejor = null; for (var t = 0; t < 150; t++) { var r = finalizar(f()); if (r.cumple) return r; if (!mejor) mejor = r; } return mejor; }
  G.mediciones = mediciones;

  /* ---------- vistas ---------- */
  var vista = null, pila = [];
  function ir(f, titulo, sinPila) { if (vista && !sinPila) pila.push(vista); vista = { f: f, t: titulo }; pintar(); }
  function atras() { var v = pila.pop(); if (v) { vista = v; pintar(); } else home(); }
  var corriendo = false;   // PATH-1: true mientras hay una partida o leccion en curso (no recargar la pagina)
  function pintar() { corriendo = false; $("#titulo").textContent = vista.t; $("#atras").hidden = vista.f === homeF; $("#app").innerHTML = ""; window.scrollTo(0, 0); vista.f($("#app")); }
  var homeF = vHome;
  function home() { pila = []; vista = { f: homeF, t: "iTEP diario" }; pintar(); }
  function btn(txt, cls, fn, el) { var b = document.createElement("button"); b.className = cls || ""; b.innerHTML = txt; b.addEventListener("click", fn); if (el) el.appendChild(b); return b; }
  function div(cls, html, el) { var d = document.createElement("div"); d.className = cls || ""; if (html != null) d.innerHTML = html; if (el) el.appendChild(d); return d; }

  function erroresVencidos() { var h = hoy(); return ST.errores.filter(function (e) { return e.vence <= h; }); }
  function vHome(el) {
    diaHoy(); var f = foco(), venc = erroresVencidos().length;
    div("card", "<b>Día " + ST.dia + "</b> · " + esc(hoy()) + "<br>Tema de hoy: <b>" + esc(TN[f.tema]) + "</b><br>Una sola regla hoy: <b>" + esc(RN[f.regla] || f.regla) + "</b>" + (memOnly ? '<p class="aviso">No se pudo guardar en este navegador. Tu avance se perderá al cerrar. Usa Exportar.</p>' : ""), el);
    div(null, "<h2>Plan de 60 minutos</h2>", el);
    BLQ.forEach(function (b) {
      var c = div("card", "", el), hecho = !!ST.plan.hechos[b.k];
      var lab = document.createElement("label"); lab.className = "chk"; var cb = document.createElement("input"); cb.type = "checkbox"; cb.checked = hecho;
      cb.addEventListener("change", function () { ST.plan.hechos[b.k] = cb.checked; guardar(); });
      lab.appendChild(cb); var sp = document.createElement("span"); sp.innerHTML = "<b>" + b.m + " min</b> · " + esc(b.n); lab.appendChild(sp); c.appendChild(lab);
      var go = { repaso: function () { ir(vRepaso, "Repaso de errores"); }, tema: function () { ir(function (e) { vLeccion(e, f.tema); }, TN[f.tema]); }, escribir: function () { ir(vConsigna, "Escribir o hablar"); }, cierre: function () { ir(vCierre, "Test de cierre"); } }[b.k];
      btn(b.k === "repaso" ? "Ir (" + venc + " por repasar)" : "Ir", "pri", go, c);
    });
    div(null, "<h2>Practicar lo que quieras</h2>", el);
    var g = div("grid", "", el);
    ["T1", "T2", "T3", "T4", "T5", "T6"].forEach(function (t) { var a = acc(ST.stats[t]); btn(esc(TN[t].replace(/^Tema (\d): /, "T$1 ")) + (a === null ? "" : "<br><small>" + Math.round(a * 100) + " %</small>"), "", function () { ir(function (e) { vLeccion(e, t); }, TN[t]); }, g); });
    btn("Vocabulario", "", function () { ir(function (e) { vLeccion(e, "VOC"); }, "Vocabulario"); }, g);
    btn("Lectura", "", function () { ir(function (e) { vLeccion(e, "REA"); }, "Lectura"); }, g);
    btn("✍️ Escribir palabras", "", function () { ir(function (e) { vEscribir(e, "escribir"); }, "Escribir palabras"); }, g);
    btn("🃏 Tarjetas", "", function () { ir(function (e) { vEscribir(e, "tarjetas"); }, "Tarjetas"); }, g);
    btn("🎧 Dictado", "", function () { ir(vDictado, "Dictado"); }, g);
    btn("📈 Resultados", "", function () { ir(vResultados, "Resultados"); }, g);
    btn("Otro día diferente", "pri blk", function () { ST.dia++; ST.plan = { fecha: hoy(), hechos: {}, foco: calcFoco() }; if (ST.plan.foco.tema === (f.tema) && ST.plan.foco.regla === f.regla) { var rs = (G.REGLAS[f.tema] || []).map(function (x) { return x.id; }); if (rs.length) ST.plan.foco.regla = rs[(rs.indexOf(f.regla) + 1) % rs.length]; } guardar(); home(); }, el);
    div("mut", "«Otro día diferente» empieza un día nuevo: preguntas y orden de opciones nuevos. Si fallas un tema, se sigue repitiendo con ejercicios distintos.", el);
    btn("☾ Modo oscuro: " + (ST.conf.oscuro ? "encendido" : "apagado"), "blk", function () { ST.conf.oscuro = !ST.conf.oscuro; aplicarTema(); guardar(); home(); }, el);
  }
  function aplicarTema() { document.body.classList.toggle("osc", !!ST.conf.oscuro); }

  function vLeccion(el, t) {
    var l = D.lecc[t];
    if (l) div("card", l.html, el); else div("card", "<p>Este grupo es de práctica: lee cada pregunta con calma. Toda frase en inglés tiene traducción.</p>", el);
    var n = ST.sets[t] || 0, f = foco();
    div("mut", n ? "Hoy ya hiciste " + n + " serie(s) de este tema." : "Aún no practicas este tema hoy.", el);
    if (t === "VOC" || t === "REA") { var q0 = nuevasHoy(t); div(q0 < 10 ? "aviso" : "mut", "Quedan " + q0 + " preguntas nuevas hoy en este grupo." + (q0 < 10 ? " Esta serie tendrá " + (10 - q0) + " pregunta(s) que ya viste: repasamos las más antiguas." : ""), el); }
    btn(n ? "Practicar otra vez (10 nuevas)" : "Practicar (10 preguntas)", "pri blk", function () { practicar(t, f.tema === t ? f.regla : null); }, el);
    if (t === "T2") btn("Escribir las palabras difíciles (baby, children, money…)", "blk", function () { ir(function (e) { vEscribir(e, "escribir", true); }, "Escribir palabras"); }, el);
  }
  /* Vocabulario y Lectura no tienen plantillas: se agotan. Cuenta las preguntas del banco de ese grupo que aún no salieron hoy. */
  function nuevasHoy(t) { return D.banco.filter(function (q) { return q.tema === t && !vistaHoy(q.id); }).length; }
  function practicar(t, regla) {
    var lst = armar(function () { return elegir(t, 10, regla && t !== "VOC" && t !== "REA" ? regla : null, false); });
    ir(function (e) { vCorrida(e, { titulo: TN[t], lista: lst, tema: t, regla: regla, tipo: "practica" }); }, TN[t]);
  }
  function vCierre(el) {
    var f = foco(), partes = [[f.tema, 6]], resto = shuf(TSEL().filter(function (t) { return t !== f.tema; }));
    for (var i = 0; i < 9; i++) { var t = resto[i % resto.length]; var p = partes.filter(function (x) { return x[0] === t; })[0]; if (p) p[1]++; else partes.push([t, 1]); }
    var lst = armar(function () { var l = [], tx = {}; partes.forEach(function (p) { l = l.concat(elegir(p[0], p[1], null, true, tx)); }); return l; });
    ir(function (e) { vCorrida(e, { titulo: "Test de cierre", lista: lst, tipo: "cierre" }); }, "Test de cierre");
  }
  function vRepaso(el) {
    var v = erroresVencidos().filter(function (e) { return e.tipo !== "esc"; }), ve = erroresVencidos().filter(function (e) { return e.tipo === "esc"; });
    if (!v.length && !ve.length) { marcar("repaso"); div("card", "<b>No tienes errores por repasar hoy.</b><br>Los errores vuelven a los 1, 2, 4 y 7 días (nada pasa del 14-ene).", el); btn("Ver todos mis errores (" + ST.errores.length + ")", "blk", function () { ir(vErrores, "Lista de mis errores"); }, el); return; }
    div("card", v.length + " pregunta(s) y " + ve.length + " palabra(s) por repasar. Si aciertas, el repaso se aleja (1, 2, 4, 7 días). Si fallas, vuelve mañana.", el);
    if (v.length) btn("Repasar preguntas (" + Math.min(12, v.length) + ")", "pri blk", function () {
      var lst = finalizar(shuf(v).slice(0, 12).map(function (e) { var q = copiar(e.q); q.id = e.id; conTexto(q); q.repaso = true; return q; }));
      ir(function (x) { vCorrida(x, { titulo: "Repaso de errores", lista: lst, tipo: "repaso" }); }, "Repaso de errores");
    }, el);
    if (ve.length) btn("Repasar palabras escritas (" + ve.length + ")", "blk", function () { ir(function (x) { vEscribir(x, "repaso"); }, "Repaso de palabras"); }, el);
    btn("Ver todos mis errores (" + ST.errores.length + ")", "blk", function () { ir(vErrores, "Lista de mis errores"); }, el);
  }
  /* FIX-A31 (M2): lista de errores en lenguaje llano (sin codigos ni fechas ISO). Solo cambia lo que se muestra; el guardado no cambia. */
  var MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  function cuando(v) {
    var h = hoy(); if (!v || v <= h) return "toca repasarlo hoy";
    var n = Math.round((new Date(v + "T12:00:00") - new Date(h + "T12:00:00")) / 864e5);
    if (n === 1) return "vuelve mañana"; if (n <= 6) return "vuelve en " + n + " días";
    var p = v.split("-"); return "vuelve el " + (+p[2]) + " de " + MESES[+p[1] - 1];
  }
  function nombreTema(t, esc0) { var n = t === "VOC" ? "Vocabulario" : t === "REA" ? "Lectura" : /^T[1-6]$/.test(t || "") ? "Gramática · " + TN[t].replace(": ", " · ") : (t || "Pregunta"); return (esc0 ? "Escribir palabras · " : "") + n; }
  function vErrores(el) {
    if (!ST.errores.length) { div("card", "Aún no tienes errores guardados.", el); return; }
    div("mut", "Esta es solo la lista. Para jugarlos toca «Repasar mis errores» en Más o «Jugar ahora». Si aciertas un error 4 veces seguidas, deja de volver.", el);
    ST.errores.slice().reverse().forEach(function (e) {
      var q = e.q || {}, ops = q.opciones_es || [], li = e.elegidaLetra ? "ABCD".indexOf(e.elegidaLetra) : -1;
      var elegEs = li >= 0 && ops[li] ? " (" + esc(ops[li]) + ")" : "", corrEs = ops[q.correcta] ? " (" + esc(ops[q.correcta]) + ")" : "";
      var elegi = e.elegidaTxt === "(importado)" ? "Viene de tu app anterior" : "Elegiste: " + esc(e.elegidaLetra ? e.elegidaLetra + ") " : "") + esc(e.elegidaTxt || "") + elegEs + (e.dudo ? " ?" : "");
      div("card", "<span class='pill'>" + esc(nombreTema(e.tema, e.tipo === "esc")) + "</span> <span class='pill'>" + esc(cuando(e.vence)) + "</span><br>" + esc(q.q || e.pregunta || e.id) + (q.q_es ? "<br><span class='mut'>" + esc(q.q_es) + "</span>" : "") + "<br><span class='mut'>" + elegi + " · Correcta: " + esc(e.correctaTxt || "") + corrEs + "</span>", el);
    });
  }

  /* ---------- correr preguntas ---------- */
  function resaltar(s) { return esc(s).replace(/___/g, '<span class="hueco">&nbsp;&nbsp;</span>'); }
  function vCorrida(el, o) {
    var lst = o.lista, i = 0, ok = 0, items = [], dudo = false; o.t0 = Date.now(); corriendo = true;
    if (!lst.length) { div("card", "No hay preguntas disponibles.", el); return; }
    function pregunta() {
      el.innerHTML = ""; dudo = false; var q = lst[i], resp = null;
      div("mut", (o.titulo) + " · " + (i + 1) + " de " + lst.length, el);
      div("prog", "<i style='width:" + Math.round(i / lst.length * 100) + "%'></i>", el);
      if (q.repetida) div("aviso", "Ya viste todas; repasamos las más antiguas.", el);
      if (q.texto) div("card lect", "<b>Lee el texto</b><br>" + esc(q.texto), el);
      div("q", resaltar(q.q), el); if (q.q_es) div("mut", esc(q.q_es), el);
      var cont = div("", "", el), ops = [];
      q.opciones.forEach(function (op, j) {
        var b = btn("<b>" + LET[j] + "</b><span>" + esc(op) + "</span>", "op", function () { responder(j); }, cont); ops.push(b);
      });
      var dd = btn("¿Dudas? Marca «?» antes de elegir", "blk", function () { dudo = !dd.classList.contains("pri"); dd.classList.toggle("pri", dudo); dd.textContent = dudo ? "Marcado: dudé (?)" : "¿Dudas? Marca «?» antes de elegir"; }, el);
      var fb = div("", "", el);
      function responder(j) {
        if (resp !== null) return; resp = j; var okk = j === q.correcta; if (okk) ok++;
        ops.forEach(function (b, k) { b.disabled = true; b.style.opacity = 1; if (k === q.correcta) b.classList.add("ok"); else if (k === j) b.classList.add("mal"); });
        dd.disabled = true;
        var h = "<p class='exp " + (okk ? "ok" : "mal") + "'><b>" + (okk ? "¡Bien!" : "Incorrecta.") + "</b></p>";
        var orden = okk ? [q.correcta] : [j, q.correcta];
        orden.forEach(function (k) { h += "<p class='exp'><b>" + LET[k] + ") " + esc(q.opciones[k]) + "</b> = " + esc(q.opciones_es[k]) + "<br>" + esc(q.exp[k]) + "</p>"; });
        var otros = [0, 1, 2, 3].filter(function (k) { return orden.indexOf(k) < 0; });
        h += "<details class='exp'><summary>Ver las otras opciones</summary>" + otros.map(function (k) { return "<p><b>" + LET[k] + ") " + esc(q.opciones[k]) + "</b> = " + esc(q.opciones_es[k]) + "<br>" + esc(q.exp[k]) + "</p>"; }).join("") + "</details>";
        if (q.texto_es) h += "<details class='exp' open><summary>Texto en espa\u00f1ol</summary><p>" + esc(q.texto_es) + "</p></details>";
        fb.innerHTML = h;
        var frase = q.q.indexOf("___") >= 0 ? q.q.replace("___", q.opciones[q.correcta] === "(nada)" ? "" : q.opciones[q.correcta]) : q.q;
        if ("speechSynthesis" in window) btn("🔊 Oír la frase (opcional)", "blk", function () { try { var u = new SpeechSynthesisUtterance(frase.replace(/\s+/g, " ")); u.lang = "en-US"; window.speechSynthesis.cancel(); window.speechSynthesis.speak(u); } catch (e) { } }, fb);
        registrar(q, j, okk, dudo, o, items);
        btn(i + 1 < lst.length ? "Siguiente" : "Ver resultado", "pri blk", function () { i++; if (i < lst.length) pregunta(); else fin(); }, fb);
      }
    }
    function fin() {
      el.innerHTML = ""; corriendo = false; var med = mediciones(lst);
      if (o.tipo === "practica") { ST.sets[o.tema] = (ST.sets[o.tema] || 0) + 1; if (foco().tema === o.tema) marcar("tema"); }
      if (o.tipo === "cierre") marcar("cierre"); if (o.tipo === "repaso") marcar("repaso");
      ST.hist.push({ f: hoy(), dia: ST.dia, tipo: o.tipo, tema: o.tema || "mezcla", n: lst.length, ok: ok, items: items }); if (ST.hist.length > 80) ST.hist = ST.hist.slice(-80);
      guardar();
      if (HK.fin) { try { HK.fin(o, { ok: ok, n: lst.length, items: items }); } catch (e) { } }
      if (o.alFin) { o.alFin(el, { ok: ok, n: lst.length, items: items }); return; }
      div("card", "<h2>" + ok + " de " + lst.length + " (" + Math.round(ok / lst.length * 100) + " %)</h2>" + (ok / lst.length < 0.6 ? "<p>Este tema se seguirá repitiendo con ejercicios distintos. Es normal: vas a mejorar.</p>" : "<p>Buen trabajo.</p>"), el);
      var rr = lst.filter(function (x) { return x.repetida; }).length; if (rr) div("aviso", "Ya viste todas; repasamos las más antiguas (" + rr + " de esta serie).", el);
      var fallos = items.filter(function (x) { return !x.ok; });
      fallos.forEach(function (x) { div("card", "<b>" + esc(x.q) + "</b><br>Elegiste " + x.letra + ") " + esc(x.texto) + (x.dudo ? " ?" : "") + "<br>Correcta: " + x.cLetra + ") " + esc(x.cTexto), el); });
      if (o.tipo === "practica") btn("Practicar otra vez (10 nuevas)", "pri blk", function () { lst = armar(function () { return elegir(o.tema, 10, o.regla, false); }); i = 0; ok = 0; items = []; pregunta(); }, el);
      btn("Copiar resultados <small class='mut'>(pégalo en el chat con tu tutor (Kiro))</small>", "blk", function () { copiarTexto(textoResultados(), this); }, el);
      btn("Volver al inicio", "blk", home, el);
    }
    pregunta();
  }
  var HK = {};   // ganchos que usa juego.js
  function registrar(q, j, okk, dudo, o, items) {
    if (ST.hoyF !== hoy()) diaHoy();
    var ex0 = ST.errores.filter(function (e) { return e.id === q.id; })[0], info = { nuevaHoy: !vistaHoy(q.id), antiguo: !!(q.repaso && ex0 && ex0.fecha < hoy()) };
    registrar0(q, j, okk, dudo, o, items);
    if (HK.resp) { try { HK.resp(q, okk, info, o); } catch (e) { } }
  }
  function registrar0(q, j, okk, dudo, o, items) {
    var t = q.tema; ST.vistas[q.id] = Date.now(); if (ST.hoyIds.indexOf(q.id) < 0) ST.hoyIds.push(q.id);
    if (!ST.stats[t]) ST.stats[t] = { n: 0, ok: 0 }; ST.stats[t].n++; if (okk) ST.stats[t].ok++;
    if (q.regla) { if (!ST.reglas[q.regla]) ST.reglas[q.regla] = { n: 0, ok: 0 }; ST.reglas[q.regla].n++; if (okk) ST.reglas[q.regla].ok++; }
    items.push({ id: q.id, tema: t, regla: q.regla || "", ok: okk, letra: LET[j], texto: q.opciones[j], cLetra: LET[q.correcta], cTexto: q.opciones[q.correcta], dudo: dudo, q: q.q });
    var ex = ST.errores.filter(function (e) { return e.id === q.id; })[0];
    if (q.repaso && ex) { if (okk) { ex.etapa++; if (ex.etapa >= 4) { ST.errores.splice(ST.errores.indexOf(ex), 1); ST.dominadas++; } else ex.vence = venceEn(INT[ex.etapa]); } else { ex.etapa = 0; ex.vence = venceEn(1); ex.elegidaLetra = LET[j]; ex.elegidaTxt = q.opciones[j]; ex.dudo = dudo; } guardar(); return; }
    if (!okk) {
      var snap = { q: q.q, q_es: q.q_es, opciones: q.opciones, correcta: q.correcta, exp: q.exp, opciones_es: q.opciones_es, tema: t, regla: q.regla || "", gen: !!q.gen, texto: q.texto, texto_es: q.texto_es, palabra: q.palabra };
      var e = { id: q.id, tema: t, q: snap, elegidaLetra: LET[j], elegidaTxt: q.opciones[j], correctaTxt: q.opciones[q.correcta], dudo: dudo, etapa: 0, vence: venceEn(1), fecha: hoy(), veces: (ex ? ex.veces + 1 : 1) };
      if (ex) ST.errores[ST.errores.indexOf(ex)] = e; else ST.errores.push(e);
    }
    guardar();
  }

  /* ---------- escribir y tarjetas (produccion sin opciones) ---------- */
  function itemsEscribir() {
    var L = G.LEX, it = [], dif = D.dificiles;
    L.PLU.forEach(function (w) { it.push({ k: "pl|" + w[0], tema: "T2", q: "Escribe el plural de «" + w[0] + "» (" + w[2].replace(/s$/, "") + ").", acc: [w[1]], resp: w[1], exp: "Plural de " + w[0] + ": " + w[1] + ". " + ({ y: "Consonante + y: ies.", vy: "Vocal + y: solo -s.", es: "Termina en silbido u o: -es.", f: "f / fe cambia a -ves.", irr: "Es irregular: se memoriza." }[w[3]]), dif: dif.indexOf(w[0]) >= 0 || (w[0] === "child" && dif.indexOf("children") >= 0) }); });
    L.V4.forEach(function (w) { it.push({ k: "pa|" + w[0], tema: "T4", q: "Escribe el pasado de «" + w[0] + "» (" + w[2] + ").", acc: [w[1]], resp: w[1], exp: "Pasado de " + w[0] + ": " + w[1] + (w[3] ? ". Es irregular: se memoriza." : ". Es regular: termina en -ed.") }); });
    L.AAN.forEach(function (w) { var c = w[1] === "v" ? "an" : "a"; it.push({ k: "aan|" + w[0], tema: "T2", q: "Escribe «a» o «an»: ___ " + w[0] + " (" + w[2] + ").", acc: [c], resp: c, exp: "«" + w[0] + "» empieza con sonido de " + (w[1] === "v" ? "vocal: an." : "consonante: a."), dif: w[0] === "hour" }); });
    L.UNC.forEach(function (w) { it.push({ k: "much|" + w[0], tema: "T2", q: "Escribe «much» o «many»: How ___ " + w[0] + " do you have? (" + w[1] + ")", acc: ["much"], resp: "much", exp: "«" + w[0] + "» no se cuenta: much.", dif: w[0] === "money" || w[0] === "information" }); });
    L.COUNT.forEach(function (w) { it.push({ k: "many|" + w[0], tema: "T2", q: "Escribe «much» o «many»: How ___ " + w[0] + " do you have? (" + w[1] + ")", acc: ["many"], resp: "many", exp: "«" + w[0] + "» se cuenta: many." }); });
    L.UINC.forEach(function (w) { it.push({ k: "some|" + w[0], tema: "T2", q: "Escribe la palabra que falta (a, an, some o many): I need ___ " + w[0] + ". (" + w[1] + ")", acc: ["some"], resp: "some", exp: "«" + w[0] + "» es incontable: se usa «some» (nunca «a», «an» ni plural).", dif: w[0] === "information" }); });
    return it;
  }
  function vEscribir(el, modo, soloDificiles) {
    var lst;
    if (modo === "repaso") {
      lst = erroresVencidos().filter(function (e) { return e.tipo === "esc"; }).map(function (e) { return e.it; });
    } else {
      var todo = itemsEscribir().filter(function (x) { return ST.hoyIds.indexOf("E|" + x.k) < 0; });
      var dif = shuf(todo.filter(function (x) { return x.dif; })), res = shuf(todo.filter(function (x) { return !x.dif; }));
      lst = soloDificiles ? dif.slice(0, 10) : dif.slice(0, 3).concat(res.slice(0, 7));
      if (soloDificiles && lst.length < 10) lst = lst.concat(res.slice(0, 10 - lst.length));
      lst = shuf(lst);
    }
    if (!lst.length) { div("card", "No hay palabras por hoy. Vuelve mañana.", el); return; }
    var i = 0, ok = 0, items = [];
    function paso() {
      el.innerHTML = ""; var it = lst[i], dudo = false;
      div("mut", (modo === "tarjetas" ? "Tarjeta " : "Escribir ") + (i + 1) + " de " + lst.length, el);
      div("prog", "<i style='width:" + Math.round(i / lst.length * 100) + "%'></i>", el);
      div(modo === "tarjetas" ? "card flip" : "q", resaltar(it.q), el);
      var fb = div("", "", el), inp = null;
      function cerrar(okk, texto) {
        ST.hoyIds.push("E|" + it.k); if (okk) ok++;
        if (!ST.stats[it.tema]) ST.stats[it.tema] = { n: 0, ok: 0 }; ST.stats[it.tema].n++; if (okk) ST.stats[it.tema].ok++;
        items.push({ id: "E|" + it.k, tema: it.tema, ok: okk, texto: texto, cTexto: it.resp, dudo: dudo, q: it.q });
        var ex = ST.errores.filter(function (e) { return e.id === "E|" + it.k; })[0];
        if (okk && ex && modo === "repaso") { ex.etapa++; if (ex.etapa >= 4) { ST.errores.splice(ST.errores.indexOf(ex), 1); ST.dominadas++; } else ex.vence = venceEn(INT[ex.etapa]); }
        if (!okk) { var e = { id: "E|" + it.k, tipo: "esc", tema: it.tema, it: it, q: { q: it.q }, elegidaTxt: texto, elegidaLetra: "", correctaTxt: it.resp, dudo: dudo, etapa: 0, vence: venceEn(1), fecha: hoy(), veces: (ex ? ex.veces + 1 : 1) }; if (ex) ST.errores[ST.errores.indexOf(ex)] = e; else ST.errores.push(e); }
        guardar();
        fb.innerHTML = "<p class='exp " + (okk ? "ok" : "mal") + "'><b>" + (okk ? "¡Bien!" : "Respuesta: " + esc(it.resp)) + "</b><br>" + esc(it.exp) + "</p>";
        btn(i + 1 < lst.length ? "Siguiente" : "Ver resultado", "pri blk", function () { i++; if (i < lst.length) paso(); else fin(); }, fb);
      }
      if (modo === "tarjetas") {
        btn("Ver la respuesta", "pri blk", function () { this.remove(); fb.innerHTML = "<div class='card flip'><b>" + esc(it.resp) + "</b></div><p class='mut'>" + esc(it.exp) + "</p>"; btn("Lo sabía", "blk", function () { fb.innerHTML = ""; cerrarT(true); }, fb); btn("No lo sabía", "blk", function () { fb.innerHTML = ""; cerrarT(false); }, fb); }, fb);
        function cerrarT(okk) { cerrar(okk, okk ? it.resp : "(no lo sabía)"); }
      } else {
        inp = document.createElement("input"); inp.type = "text"; inp.autocapitalize = "none"; inp.autocomplete = "off"; inp.setAttribute("autocorrect", "off"); inp.spellcheck = false; inp.placeholder = "Escribe aquí"; el.insertBefore(inp, fb);
        var dd = btn("¿Dudas? Marca «?»", "blk", function () { dudo = !dudo; dd.classList.toggle("pri", dudo); dd.textContent = dudo ? "Marcado: dudé (?)" : "¿Dudas? Marca «?»"; }, el); el.insertBefore(dd, fb);
        var go = btn("Comprobar", "pri blk", function () { var v = norm(inp.value); if (!v) return; go.disabled = true; inp.disabled = true; dd.disabled = true; cerrar(it.acc.indexOf(v) >= 0, inp.value); }, el); el.insertBefore(go, fb);
        inp.addEventListener("keydown", function (ev) { if (ev.key === "Enter") go.click(); });
      }
    }
    function fin() {
      el.innerHTML = ""; if (modo === "repaso") marcar("repaso"); marcar("escribir_pal");
      ST.hist.push({ f: hoy(), dia: ST.dia, tipo: modo, tema: "T2/T4", n: lst.length, ok: ok, items: items }); guardar();
      div("card", "<h2>" + ok + " de " + lst.length + "</h2><p>Las palabras falladas vuelven mañana, a los 2, 4 y 7 días.</p>", el);
      items.filter(function (x) { return !x.ok; }).forEach(function (x) { div("card", esc(x.q) + "<br>Escribiste: " + esc(x.texto) + (x.dudo ? " ?" : "") + " · Correcta: <b>" + esc(x.cTexto) + "</b>", el); });
      btn("Otra serie de palabras", "pri blk", function () { vEscribir(el, modo === "repaso" ? "escribir" : modo, soloDificiles); }, el);
      btn("Copiar resultados <small class='mut'>(pégalo en el chat con tu tutor (Kiro))</small>", "blk", function () { copiarTexto(textoResultados(), this); }, el);
      btn("Volver al inicio", "blk", home, el);
    }
    paso();
  }

  /* ---------- dictado (audio que ya existia) ---------- */
  function vDictado(el) {
    div("card", "Escucha la frase y escríbela. El audio ya está en la app (no se generó nada nuevo). Después verás la traducción.", el);
    D.dictado.forEach(function (d) {
      var c = div("card", "", el), au = document.createElement("audio"); au.src = "audio/" + d[0] + ".mp3"; au.preload = "none"; au.controls = true; au.style.width = "100%"; c.appendChild(au);
      var inp = document.createElement("input"); inp.type = "text"; inp.autocapitalize = "none"; inp.spellcheck = false; inp.placeholder = "Escribe lo que oyes"; c.appendChild(inp);
      var fb = div("", "", c);
      var b = btn("Comprobar", "pri blk", function () {
        var okk = norm(inp.value) === norm(d[1]); b.disabled = true; inp.disabled = true;
        ST.vistas["DIC|" + d[0]] = 1; if (!ST.stats.DIC) ST.stats.DIC = { n: 0, ok: 0 }; ST.stats.DIC.n++; if (okk) ST.stats.DIC.ok++;
        fb.innerHTML = "<p class='exp " + (okk ? "ok" : "mal") + "'>" + (okk ? "¡Bien!" : "Era:") + " <b>" + esc(d[1]) + "</b><br>= " + esc(d[2]) + "</p>"; guardar();
      }, c);
    });
    div("mut", "No probado en iPhone real: si el audio no suena, revisa el volumen y el botón de silencio.", el);
  }
  function vConsigna(el) {
    var p = D.prompts[(ST.dia - 1) % D.prompts.length];
    div("card", "<b>Consigna de hoy</b><p><i>" + esc(p[0]) + "</i></p><p class='mut'>= " + esc(p[1]) + "</p><p>Escríbelo en papel o en Notas, o dilo en voz alta (10 min). Si dudas de una frase, repasa la lección del tema.</p>", el);
    btn("Ya lo hice", "pri blk", function () { marcar("escribir"); home(); }, el);
  }

  /* ---------- resultados, copiar, importar, exportar ---------- */
  function textoResultados() {
    var h = hoy(), L = ["iTEP iPhone · resultados " + h + " (día " + ST.dia + ")"];
    if (HK.resumen) { try { L.unshift(HK.resumen()); } catch (e) { } }
    var hs = ST.hist.filter(function (x) { return x.f === h; }), tot = 0, okk = 0;
    hs.forEach(function (x) { tot += x.n; okk += x.ok; L.push("- " + x.tipo + " " + x.tema + ": " + x.ok + "/" + x.n); });
    L.push("Total hoy: " + okk + "/" + tot);
    L.push("Errores de hoy (id | pregunta | elegiste | correcta | ?=dudé):");
    var dud = [];
    hs.forEach(function (x) { x.items.forEach(function (it) { if (!it.ok) L.push("  " + it.id + " | " + it.q + " | " + (it.letra ? it.letra + ") " : "") + it.texto + " | " + (it.cLetra ? it.cLetra + ") " : "") + it.cTexto + (it.dudo ? " | ?" : "")); else if (it.dudo) dud.push(it.id); }); });
    if (dud.length) L.push("Acertadas con duda (?): " + dud.join(", "));
    L.push("Por tema (acumulado): " + Object.keys(ST.stats).map(function (t) { return t + " " + ST.stats[t].ok + "/" + ST.stats[t].n; }).join(", "));
    return L.join("\n");
  }
  function copiarTexto(t, boton) {
    function ok() { if (boton) { var o = boton.textContent; boton.textContent = "Copiado ✓"; setTimeout(function () { boton.textContent = o; }, 1500); } }
    function viejo() { var ta = document.createElement("textarea"); ta.value = t; document.body.appendChild(ta); ta.select(); try { document.execCommand("copy"); ok(); } catch (e) { } ta.remove(); }
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok, viejo); else viejo();
  }
  function vResultados(el) {
    var h = "<h2>Por tema</h2>";
    ["T1", "T2", "T3", "T4", "T5", "T6", "VOC", "REA"].forEach(function (t) { var s = ST.stats[t]; if (s) h += "<p><b>" + esc(TN[t]) + "</b>: " + s.ok + "/" + s.n + " (" + Math.round(s.ok / s.n * 100) + " %)</p><div class='prog'><i style='width:" + Math.round(s.ok / s.n * 100) + "%'></i></div>"; });
    h += "<h2>Por regla</h2>"; Object.keys(ST.reglas).forEach(function (r) { var s = ST.reglas[r]; h += "<p>" + esc(RN[r] || r) + ": " + s.ok + "/" + s.n + "</p>"; });
    h += "<p>Errores por repasar: " + ST.errores.length + " · dominados: " + ST.dominadas + "</p>";
    div("card", h, el);
    btn("Copiar resultados <small class='mut'>(pégalo en el chat con tu tutor (Kiro))</small>", "pri blk", function () { copiarTexto(textoResultados(), this); }, el);
    btn("Ver la lista de mis errores", "blk", function () { ir(vErrores, "Lista de mis errores"); }, el);
    btn("Copia de seguridad (texto)", "blk", function () { ir(vJson, "Copia de seguridad"); }, el);
  }
  var CONOCIDOS = ["A-T1-017", "A-T1-010"];
  function importarIds(ids) {
    var n = 0; ids.forEach(function (id) {
      if (ST.errores.some(function (e) { return e.id === id; })) return;
      var q = D.banco.filter(function (x) { return x.id === id; })[0]; if (!q) return;
      ST.errores.push({ id: id, tema: q.tema, q: { q: q.q, q_es: q.q_es, opciones: q.opciones, correcta: q.correcta, exp: q.exp, opciones_es: q.opciones_es, tema: q.tema, regla: "", gen: false, texto: q.texto, texto_es: q.texto_es, palabra: q.palabra }, elegidaLetra: "", elegidaTxt: "(importado)", correctaTxt: q.opciones[q.correcta], dudo: false, etapa: 0, vence: hoy(), fecha: hoy(), veces: 1 }); n++;
    }); guardar(); return n;
  }
  function vJson(el) {
    div("card", "<b>Exportar</b><p class='mut'>Copia este texto y guárdalo (por ejemplo en Notas). Es tu copia de seguridad si Safari borra los datos.</p>", el);
    var ta = document.createElement("textarea"); ta.value = JSON.stringify(ST); ta.readOnly = true; el.appendChild(ta);
    btn("Copiar la copia de seguridad", "blk", function () { copiarTexto(ta.value, this); }, el);
    div("card", "<b>Importar</b><p class='mut'>Pega aquí la copia de seguridad de esta app, o el texto de «Copiar resultados» de la app diaria (se buscan las preguntas falladas y se agregan a tus errores).</p>", el);
    var t2 = document.createElement("textarea"); t2.placeholder = "Pega aquí"; el.appendChild(t2);
    var msg = div("mut", "", el);
    btn("Importar", "pri blk", function () {
      var v = t2.value.trim(); if (!v) return;
      try { var j = JSON.parse(v); if (j && j.v === 1 && j.errores && j.stats) {
        if (!confirm("Esto reemplaza el avance de esta app. ¿Seguir?")) { msg.textContent = "No se importó nada (cancelaste)."; return; }
        var antes = {}; ST.errores.forEach(function (e) { antes[e.id] = 1; });
        var nuevos = 0, ya = 0; j.errores.forEach(function (e) { if (antes[e.id]) ya++; else nuevos++; });
        ST = j; var b = nuevo(); for (var k in b) if (!(k in ST)) ST[k] = b[k]; guardar();
        msg.textContent = "Importado: " + nuevos + " errores nuevos, " + ya + " ya estaban. Avance reemplazado."; return; } } catch (e) { }
      var ids = v.match(/\b[ABC]-(?:T[1-6]|VOC|REA)-\d{3}\b/g) || []; ids = ids.filter(function (x, i) { return ids.indexOf(x) === i; });
      msg.textContent = ids.length ? "Se encontraron " + ids.length + " preguntas falladas; se agregaron " + importarIds(ids) + " a tus errores (las que ya estaban o no existen se omiten)." : "No se encontró una copia de seguridad válida ni preguntas falladas.";
    }, el);
    div("mut", "«Traer errores conocidos» añade a tus errores 2 preguntas que fallaste en la app anterior (Día 1), para que las repases aquí. Las del Día 3 se traen pegando el texto de la app diaria.", el);
    btn("Traer errores conocidos (Día 1 y Día 3)", "blk", function () { msg.textContent = "Se agregaron " + importarIds(CONOCIDOS) + " errores conocidos (los que ya estaban no se repiten)."; }, el);
    btn("Borrar mi avance de esta app", "blk", function () { if (confirm("¿Borrar todo el avance de esta app? No se puede deshacer.")) { ST = nuevo(); guardar(); location.reload(); } }, el);
  }

  /* ---------- arranque ---------- */
  $("#atras").addEventListener("click", atras);
  aplicarTema();
  window.ITEP = { FUERA: FUERA, ocupado: function (v) { if (v !== undefined) corriendo = !!v; return corriendo; }, HK: HK, setHome: function (f) { homeF = f; }, diaHoy: diaHoy, guardar: guardar, armar: armar, ir: ir, div: div, btn: btn, esc: esc, hoy: hoy, addDias: addDias, TN: TN, vCorrida: vCorrida, vHome: vHome, vResultados: vResultados, vJson: vJson, vDictado: vDictado, vEscribir: vEscribir, vErrores: vErrores, vLeccion: vLeccion, erroresVencidos: erroresVencidos, copiarTexto: copiarTexto, vistaHoy: vistaHoy, nuevo: nuevo, conTexto: conTexto, addBanco: function (l) { var ids = {}; D.banco.forEach(function (b) { ids[b.id] = 1; }); var n = 0; l.forEach(function (q) { if (!ids[q.id]) { D.banco.push(q); BANKTXT[norm(q.q)] = 1; ids[q.id] = 1; n++; } }); if (n) contCargado = true; return n; }, ST: function () { return ST; }, elegir: elegir, finalizar: finalizar, mediciones: mediciones, home: home, texto: function () { return textoResultados(); }, importarIds: importarIds, KEY: KEY };
  home();
  if ("serviceWorker" in navigator && /^https?:$/.test(location.protocol)) navigator.serviceWorker.register("sw.js", { updateViaCache: "none" }).catch(function () { });
})();
