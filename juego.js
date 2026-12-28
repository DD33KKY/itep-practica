/* GAME-1: capa de juego y repaso. Se carga despues de app.js. Misma clave de guardado (itep_iphone_v1) y v:1: todo lo nuevo vive en ST.g (campos con valor por defecto). */
(function () {
  "use strict";
  var I = window.ITEP, D = window.DATOS;
  if (!I || !D) return;
  var HK = I.HK, FIN = "2027-01-14", CAP = 40, XP_OK = 10, XP_BONO = 15, MAXMS = 900000;
  var SECN = { G: "Grammar", V: "Vocabulary", R: "Reading" };
  var TEMAS = ["T1", "T2", "T3", "T4", "T5", "T6", "VOC", "REA"];
  var seg = 0;
  function ST() { return I.ST(); }
  function secDe(t) { return /^T[1-6]$/.test(t) ? "G" : t === "VOC" ? "V" : t === "REA" ? "R" : null; }
  function sh(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function clon(x) { return JSON.parse(JSON.stringify(x)); }

  /* ---------- estado propio (ST.g), con tope de tamano ---------- */
  function G() {
    var s = ST(); if (!s.g || typeof s.g !== "object") s.g = {};
    var g = s.g, b = { xp: 0, ok: 0, n: 0, resc: 0, mejor: 0, ms: 0, dias: {}, mision: null, jefes: {}, guia: 0 };
    for (var k in b) if (!(k in g)) g[k] = b[k];
    return g;
  }
  function dia() {
    var g = G(), h = I.hoy();
    if (!g.dias[h]) {
      g.dias[h] = { p: 0, ok: 0, n: 0, xp: 0, xn: 0, ms: 0, resc: 0, sec: { G: [0, 0], V: [0, 0], R: [0, 0] } };
      var ks = Object.keys(g.dias).sort(); while (ks.length > 45) delete g.dias[ks.shift()];   // tope: 45 dias
    }
    return g.dias[h];
  }
  function mision() { var g = G(), h = I.hoy(); if (!g.mision || g.mision.f !== h) g.mision = { f: h, a: 0, b: 0, c: 0 }; return g.mision; }
  /* los errores guardados con el calendario viejo (1-3-7-14) no pueden vencer despues del 14-ene */
  function migrar() { if (I.hoy() > FIN) return; ST().errores.forEach(function (e) { if (e.vence > FIN) e.vence = FIN; }); }
  function activo(f) { var d = G().dias[f]; return !!(d && d.p > 0); }
  /* racha sin castigo: dia activo = al menos 1 partida de 5; un dia de gracia por racha; hoy pendiente no corta */
  function racha() {
    var d = I.hoy(), n = 0, gr = 1;
    if (!activo(d)) d = I.addDias(d, -1);
    for (var k = 0; k < 60; k++) {
      if (activo(d)) { n++; d = I.addDias(d, -1); }
      else if (gr > 0 && activo(I.addDias(d, -1))) { gr--; d = I.addDias(d, -1); }
      else break;
    }
    return n;
  }
  function nivel(xp) { var n = 1 + Math.floor(Math.sqrt(xp / 40)); return { n: n, base: 40 * (n - 1) * (n - 1), sig: 40 * n * n }; }
  function diasAlExamen() { var h = I.hoy().split("-"); return Math.round((Date.UTC(2027, 0, 15) - Date.UTC(+h[0], +h[1] - 1, +h[2])) / 864e5); }
  function minHoy() { return Math.round(dia().ms / 60000); }

  /* ---------- ganchos de app.js ---------- */
  HK.resp = function (q, okk, info, o) {
    var g = G(), d = dia(), m = mision(), s = secDe(q.tema), gx = o.gx || (o.gx = { xp: 0, resc: 0, nresc: 0 });
    if (s) { d.sec[s][1]++; if (okk) d.sec[s][0]++; }
    d.n++; g.n++; if (okk) { d.ok++; g.ok++; }
    if (q.repaso) gx.nresc++;
    if (okk) { seg++; if (seg >= 5) m.c = 1; } else seg = 0;
    if (okk && info.antiguo) { g.resc++; d.resc++; gx.resc++; }
    /* XP: solo aciertos a preguntas no vistas hoy (+bono por error antiguo); tope diario */
    if (okk && info.nuevaHoy && d.xn < CAP) { var x = XP_OK + (info.antiguo ? XP_BONO : 0); d.xn++; d.xp += x; g.xp += x; gx.xp += x; }
    I.guardar();
  };
  HK.fin = function (o, res) {
    var g = G(), d = dia(), m = mision(), ms = Math.min(Math.max(Date.now() - (o.t0 || Date.now()), 0), MAXMS), gx = o.gx || { nresc: 0 };
    d.ms += ms; g.ms += ms;
    if (res.n >= 5) d.p++;
    if (res.n >= 3 && (o.jt === "rescate" || o.jt === "repaso" || o.tipo === "repaso" || (o.jt === "mix" && gx.nresc > 0))) m.a = 1;
    if (res.n >= 5 && (o.jt === "debil" || o.jt === "jefe" || o.jt === "ruta")) m.b = 1;
    var r = racha(); if (r > g.mejor) g.mejor = r;
    I.guardar();
  };
  HK.resumen = function () {
    var s = ST(), g = G(), d = dia(), c = d.sec;
    return "RESUMEN d" + s.dia + " | racha " + racha() + " | xp " + g.xp + " | G " + c.G[0] + "/" + c.G[1] + " V " + c.V[0] + "/" + c.V[1] + " R " + c.R[0] + "/" + c.R[1] + " | rescates " + d.resc + " | min " + minHoy();
  };

  /* ---------- armado de partidas de 5 ---------- */
  function ordenDebil() {
    var s = ST().stats, c = TEMAS.filter(function (t) { return s[t] && s[t].n >= 3; }).sort(function (a, b) { return s[a].ok / s[a].n - s[b].ok / s[b].n; });
    return c.length ? c : ["T2", "T3", "T4", "T1", "T5", "T6"];
  }
  function debil(r) { var c = ordenDebil(); return c[(r || 0) % c.length]; }
  function rescateQs(k) {
    return I.erroresVencidos().filter(function (e) { return e.tipo !== "esc" && e.q && e.q.opciones && e.q.exp; })
      .sort(function (a, b) { return a.vence < b.vence ? -1 : a.vence > b.vence ? 1 : 0; }).slice(0, k)
      .map(function (e) { var q = clon(e.q); q.id = e.id; I.conTexto(q); q.repaso = true; q.tema = q.tema || e.tema; return q; })
      .filter(function (q, i, a) { return !q.palabra || a.findIndex(function (x) { return x.palabra === q.palabra; }) === i; });   // no dos preguntas de la misma palabra
  }
  function viejas(n) {
    var s = ST();
    var pal = {}; return sh(D.banco.filter(function (q) { return s.vistas[q.id] && !I.vistaHoy(q.id); })).filter(function (q) { if (q.palabra && pal[q.palabra]) return false; if (q.palabra) pal[q.palabra] = 1; return true; }).slice(0, n).map(clon);
  }
  function completa(base, n, t) {
    var ids = {}, pal = {}, out = base.slice(); base.forEach(function (q) { ids[q.id] = 1; if (q.palabra) pal[q.palabra] = 1; });
    for (var k = 0; k < 4 && out.length < n; k++) I.elegir(t, n - out.length + 1, null, true).forEach(function (q) { if (out.length < n && !ids[q.id] && !(q.palabra && pal[q.palabra])) { ids[q.id] = 1; if (q.palabra) pal[q.palabra] = 1; out.push(q); } });
    return out;
  }
  /* FIX-A29 (H1): cada partida lleva VOC y REA sin depender de stats (2 de 5; 1 de 5 en el rescate lleno de errores). El orden alterna con g.vr. Solo se AÑADE el campo g.vr. */
  function vrQs(k, base) {
    var g = G(), ids = {}, pal = {}, out = [], orden = (g.vr || 0) % 2 ? ["REA", "VOC"] : ["VOC", "REA"];
    base.forEach(function (q) { ids[q.id] = 1; if (q.palabra) pal[q.palabra] = 1; });
    var kinds = k >= 2 ? orden : [orden[0]];
    kinds.forEach(function (t) {
      I.elegir(t, 4, null, false).some(function (q) {
        if (ids[q.id] || (q.palabra && pal[q.palabra])) return false;
        ids[q.id] = 1; if (q.palabra) pal[q.palabra] = 1; out.push(q); return true;
      });
    });
    return out;
  }
  /* FIX-A29 (M2): moldes. Maximo 2 preguntas del mismo molde por partida y ningun molde en 3 partidas seguidas. Solo T2/T6 por regla; "cont" y "plural" por su frase. */
  var recientes = [];
  function molde(q) {
    var r = q.regla || "";
    if (r === "plural") return "plural|" + String(q.q).replace(/^One [^.]*\.\s*/, "");
    if (r === "cont") return "cont|" + q.q;
    return q.tema === "T2" || q.tema === "T6" ? r : null;
  }
  function moldes(l) { var c = {}; l.forEach(function (q) { var m = molde(q); if (m) c[m] = (c[m] || 0) + 1; }); return c; }
  function moldeOk(l) {
    var c = moldes(l), k;
    for (k in c) { if (c[k] > 2) return false; if (recientes.length >= 2 && recientes[0][k] && recientes[1][k]) return false; }
    return true;
  }
  function conVR(k, baseF) {
    var mejor = null;
    for (var t = 0; t < 60; t++) { var b = baseF(), l = b.concat(vrQs(k, b)); if (!mejor) mejor = l; if (moldeOk(l)) return l; }
    return mejor;
  }
  function mk(tipo, r) {
    var t = debil(r), nombre, jt = tipo, f, g = G();
    if (tipo === "rescate" && !rescateQs(1).length) tipo = jt = "repaso";
    if (tipo === "rescate") { nombre = "Repasar mis errores"; f = function () { return conVR(1, function () { return completa(rescateQs(4), 4, t); }); }; }
    else if (tipo === "mix") { nombre = "Repaso mixto"; jt = rescateQs(1).length ? "mix" : "debil"; f = function () { return conVR(2, function () { return completa(rescateQs(2), 3, t); }); }; }
    else if (tipo === "repaso") { nombre = "Repaso de lo ya visto"; f = function () { return conVR(2, function () { return completa(viejas(3), 3, t); }); }; }
    else { nombre = TEMAS.some(function (x) { var z = ST().stats[x]; return z && z.n >= 3; }) ? "Tu tema más flojo" : "Repaso mixto"; jt = "debil"; f = function () { return conVR(2, function () { return completa([], 3, t); }); }; }
    var lista = I.armar(f);
    recientes.unshift(moldes(lista)); recientes.length = Math.min(recientes.length, 2);
    g.vr = (g.vr || 0) + 1;
    return { lista: lista, nombre: nombre, jt: jt, tema: jt === "debil" ? t : undefined };
  }
  var PLANES = { 3: ["mix"], 10: ["rescate", "debil", "repaso"], 20: ["rescate", "debil", "repaso", "rescate", "debil", "repaso"] };

  function resultado(el, res, o, extra) {
    var gx = o.gx || { xp: 0, resc: 0 }, g = G(), r = racha();
    I.div("card", "<h2>" + res.ok + " de " + res.n + " aciertos</h2><p><b>+" + gx.xp + " puntos</b> · tienes " + g.xp + " puntos en total" + (gx.resc ? "<br>Repasaste " + gx.resc + " error(es) de otros días." : "") + "</p>" + (gx.xp === 0 && res.ok > 0 ? "<p class='mut'>Los puntos solo se ganan con aciertos en preguntas que no viste hoy.</p>" : "") + (res.n >= 5 ? "<p>✓ Hoy ya cuenta para tu racha: " + r + " día(s) seguido(s).</p>" : "") + (extra || ""), el);
    res.items.filter(function (x) { return !x.ok; }).forEach(function (x) { I.div("card", "<b>" + I.esc(x.q) + "</b><br>Elegiste " + x.letra + ") " + I.esc(x.texto) + "<br>Correcta: " + x.cLetra + ") " + I.esc(x.cTexto) + "<br><span class='mut'>Este error volverá más tarde para que lo repases.</span>", el); });
  }
  function sesion(min) { seg = 0; corre(PLANES[min], 0); }
  /* ORG-1: "Jugar ahora" elige sola la mejor partida de 5: errores por repasar > tema flojo (si el reto de hoy falta) > repaso de lo ya visto */
  function mejorTipo() { if (rescateQs(1).length) return "rescate"; return mision().b ? "repaso" : "debil"; }
  function jugarAhora() { seg = 0; I.diaHoy(); corre([mejorTipo()], 0); }
  function corre(plan, i) {
    I.diaHoy(); migrar(); var p = mk(plan[i], i);
    var o = { titulo: p.nombre + (plan.length > 1 ? " (partida " + (i + 1) + " de " + plan.length + ")" : ""), lista: p.lista, tipo: "juego-" + p.jt, jt: p.jt, tema: p.tema };
    o.alFin = function (el, res) {
      resultado(el, res, o);
      if (i + 1 < plan.length) I.btn("Siguiente partida (" + (i + 2) + " de " + plan.length + ")", "pri blk", function () { corre(plan, i + 1); }, el);
      else I.btn("Jugar otra partida de 5", "pri blk", jugarAhora, el);
      I.btn("Copiar resultados <small class='mut'>(1 vez al día; pégalo en el chat con tu tutor (Kiro))</small>", "blk", function () { I.copiarTexto(I.texto(), this); }, el);
      I.btn(i + 1 < plan.length ? "Terminar por hoy" : "Volver al inicio", "blk", I.home, el);
    };
    I.ir(function (e) { I.vCorrida(e, o); }, plan.length > 1 ? "Partida " + (i + 1) + " de " + plan.length : "Partida 1", i > 0);
  }
  function jefe(t) {
    seg = 0; I.diaHoy(); var lst = I.armar(function () { return I.elegir(t, 10, null, false); });
    var o = { titulo: "Examen del tema: " + I.TN[t], lista: lst, tipo: "juego-jefe", jt: "jefe", tema: t };
    o.alFin = function (el, res) {
      var g = G(), prev = g.jefes[t] || { mejor: 0 }, med = res.ok >= 10 ? "🥇 Oro" : res.ok >= 8 ? "🥈 Plata" : res.ok >= 6 ? "🥉 Bronce" : "";
      g.jefes[t] = { mejor: Math.max(prev.mejor, res.ok), f: I.hoy(), m: res.ok >= prev.mejor ? med : prev.m || "" }; I.guardar();
      resultado(el, res, o, "<p><b>" + (med || "Sin medalla esta vez") + "</b></p><p>" + (res.ok >= 8 ? "Vas bien en este tema. Puedes seguir con otro." : "Consejo: juega «Repasar mis errores» y vuelve a intentarlo cuando quieras. Nada se bloquea.") + "</p>");
      I.btn("Intentar este examen otra vez", "pri blk", function () { jefe(t); }, el);
      I.btn("Volver a los exámenes de tema", "blk", function () { I.home(); I.ir(vJefes, "Examen del tema"); }, el);
    };
    I.ir(function (e) { I.vCorrida(e, o); }, "Examen del tema", true);
  }

  /* ---------- pantallas ---------- */
  function barra(nombre, ok, n, nota) {
    if (!n) return "<p><b>" + nombre + "</b>: <span class='mut'>sin datos</span></p>";
    var p = Math.round(ok / n * 100);
    return "<p><b>" + nombre + "</b>: " + ok + "/" + n + " (" + p + " %)" + (nota ? " <span class='mut'>" + nota + "</span>" : "") + "</p><div class='prog'><i style='width:" + p + "%'></i></div>";
  }
  function dominio() {
    var s = ST().stats, a = [0, 0], dic = s.DIC || { ok: 0, n: 0 };
    ["T1", "T2", "T3", "T4", "T5", "T6"].forEach(function (t) { if (s[t]) { a[0] += s[t].ok; a[1] += s[t].n; } });
    var v = s.VOC || { ok: 0, n: 0 }, r = s.REA || { ok: 0, n: 0 };
    return barra("Grammar (gramática)", a[0], a[1]) + barra("Vocabulary (vocabulario)", v.ok, v.n) + barra("Reading (lectura)", r.ok, r.n) +
      barra("Listening (escuchar)", dic.ok, dic.n, "(solo el dictado de 10 frases)") + barra("Writing (escribir)", 0, 0) + barra("Speaking (hablar)", 0, 0);
  }
  function vDominio(el) {
    I.div("mut", "El examen iTEP tiene 6 partes. Cada barra dice cuántas preguntas has acertado en esa parte. «Sin datos» = todavía no la practicas aquí.", el);
    I.div("card", dominio(), el);
  }
  function vRetos(el) {
    var m = mision(), hayErr = ST().errores.some(function (e) { return e.tipo !== "esc"; });
    I.div("mut", "Cada día hay 3 retos fáciles. Se borran solos mañana y salen otros tres. Toca uno para jugarlo.", el);
    function reto(hecho, titulo, expl, fn) { return I.btn((hecho ? "✅ " : "⬜ ") + "<b>" + titulo + "</b><br><span class='mut'>" + expl + "</span>", "blk item", fn, el); }
    reto(m.a, hayErr ? "Repasar mis errores" : "Repaso de lo ya visto", "Juega una partida de 5 preguntas.", function () { seg = 0; corre(["rescate"], 0); });
    var rn = diaRuta(), hayL = hayLeccion(rn) && !rr().hechos[rn];
    reto(m.b, "Lección de hoy o tema más flojo", hayL ? "Termina la lección de hoy (unos 10 a 15 minutos). También cuenta una partida de 5 del tema donde más fallas." : "Juega una partida de 5 preguntas del tema donde más fallas. También cuenta terminar la lección de hoy.", function () { if (hayL) I.ir(function (x) { rutaFlujo(x, rn); }, "Lección de hoy"); else { seg = 0; corre(["debil"], 0); } });
    reto(m.c, "Acertar 5 seguidas", "5 respuestas buenas sin fallar ninguna entre medias. Se logra en cualquier partida.", jugarAhora);
  }
  /* ---------- guia de 3 pantallas (primera vez y boton "¿Cómo funciona?") ---------- */
  var GUIA = [
    { t: "1 de 3 · ¿Qué es esto?", h: "<p><b>Es un juego para repasar inglés.</b></p><p>Cada partida tiene <b>5 preguntas</b> y dura unos 3 minutos.</p><p>Tocas la respuesta. La app te dice si acertaste y te explica en español.</p><p>Arriba, en el inicio, está <b>la lección de hoy</b> (unos 10 a 15 minutos). Más abajo puedes jugar un ratito, varias veces al día. Así te acuerdas de todo.</p>" },
    { t: "2 de 3 · Puntos, racha y retos", h: "<p><b>Puntos:</b> ganas puntos cuando aciertas una pregunta que no habías visto hoy.</p><p><b>Racha:</b> son los días seguidos en que jugaste. Si un día no juegas, no pasa nada: se te perdona un día.</p><p><b>Retos del día:</b> son 3 cosas fáciles (repasar tus errores, hacer la lección de hoy o practicar tu tema más flojo, y acertar 5 seguidas). En el inicio ves, por ejemplo, «Hoy llevas 0 de 3 retos».</p>" },
    { t: "3 de 3 · Tus errores", h: "<p><b>Si fallas, no pasa nada.</b> Esa pregunta vuelve más tarde (al día siguiente y luego a los 2, 4 y 7 días) para que la repases. «Jugar ahora» las pone primero.</p><p><b>Una vez al día</b> toca «Copiar resultados» y pégalo en el chat con tu tutor (Kiro). Así él ve qué te cuesta.</p><p>Guarda también una copia de seguridad (texto) en Más → Respaldo, por si Safari borra los datos.</p>" }
  ];
  function cierraGuia() { G().guia = 1; I.guardar(); I.home(); }
  function vGuia(el, n) {
    n = n || 0; el.innerHTML = ""; window.scrollTo(0, 0);
    var p = GUIA[n];
    I.div("card guia", "<h2>" + p.t + "</h2>" + p.h, el);
    if (n < GUIA.length - 1) I.btn("Siguiente", "pri blk", function () { vGuia(el, n + 1); }, el);
    else I.btn("Entendido, empezar", "pri blk", cierraGuia, el);
    if (n > 0) I.btn("Anterior", "blk", function () { vGuia(el, n - 1); }, el);
    if (n < GUIA.length - 1) I.btn("Saltar la guía", "blk", cierraGuia, el);
  }
  function abrirGuia() { I.ir(function (e) { vGuia(e, 0); }, "¿Cómo funciona?"); }

  /* ---------- PATH-1 (tarea 2): camino diario por tema, segun los 23 dias del plan (docs\PLAN_DIARIO_1H.md, seccion 3) ----------
     Todo vive en ST.g.ruta (campo nuevo con valor por defecto; no cambia la clave itep_iphone_v1 ni borra nada).
     La fecha manda: dia 1 = 23-dic-2026 ... dia 23 = 14-ene-2027, dia 24 = examen (15-ene).
     shortcut: la app NO corre los temas segun el resultado (como hace la app del PC); si Carlos saca bajo usa "Hacer otra práctica de este tema" o "Pasar al día siguiente". */
  var D0 = Date.UTC(2026, 11, 23);
  var PD = { 1: ["T1", "A"], 2: ["T1", "B"], 3: ["T2", "A"], 4: ["T2", "B"], 5: ["T3", "A"], 6: ["T3", "B"], 9: ["T4", "A"], 10: ["T4", "B"], 11: ["T5", "A"], 12: ["T5", "B"], 13: ["T6", "A"], 14: ["T6", "B"] };
  var REGDIA = { 3: "art", 4: "mm", 13: "prep", 14: "wh" };   // T2 y T6 tienen 2 o mas reglas: cada dia trabaja una distinta
  var T16 = ["T1", "T2", "T3", "T4", "T5", "T6"];
  var MZ = {
    7: { n: "Repaso mezclado de los Temas 1 a 3", x: "Hoy no hay lección nueva. Repasas lo que ya viste de los Temas 1, 2 y 3.", t: ["T1", "T2", "T3"] },
    15: { n: "Repaso mezclado de los 6 temas", x: "Hoy no hay lección nueva. Repasas los 6 temas de gramática. Es el cierre de la base.", t: null },
    16: { n: "Repaso mezclado de los 6 temas", x: "Hoy no hay lección nueva. El tema extra «Extra B1» del plan largo se hace en el computador (PC). Aquí repasas los 6 temas.", t: null },
    19: { n: "Repaso de tus 3 temas más flojos", x: "Hoy no hay lección nueva. Repasas los 3 temas donde más fallas.", t: "flojos" },
    20: { n: "Repaso mezclado liviano", x: "Hoy no hay lección nueva. Es un día liviano (poco trabajo): repasas un poco de cada tema.", t: null },
    21: { n: "Repaso mezclado con práctica", x: "Hoy no hay lección nueva. Repasas un poco de cada tema.", t: null }
  };
  var ES = {
    8: { n: "Re-diagnóstico 1", x: "Un re-diagnóstico es una prueba corta para ver cuánto aprendiste de los Temas 1 a 3. Se hace en el computador (PC), no en esta app. Si hoy no puedes, aquí tienes un repaso corto.", rep: ["T1", "T2", "T3"] },
    17: { n: "Re-diagnóstico 2", x: "Es una prueba corta de todos los temas (2 preguntas por tema). Se hace en el computador (PC), no en esta app. Si hoy no puedes, aquí tienes un repaso corto.", rep: T16 },
    18: { n: "Simulacro corto", x: "Un simulacro es un examen de práctica de Grammar (gramática) y Reading (lectura) con cronómetro. Se hace en el computador (PC), no en esta app. Si hoy no puedes, aquí tienes un repaso corto.", rep: T16 },
    22: { n: "Día ligero (45 minutos)", x: "Hoy no estudies temas nuevos. Repasa con calma lo que ya viste.", rep: T16 },
    23: { n: "Día de descanso (30 minutos)", x: "Prueba tu cámara, tu micrófono, tus audífonos, tu internet y el documento del examen. Duerme temprano. No estudies temas nuevos.", rep: null },
    24: { n: "¡Hoy es el examen!", x: "No estudies temas nuevos. Respira y confía en lo que practicaste. La hora y el lugar los confirmas tú: no están verificados aquí.", rep: null }
  };
  var RES = {
    1: ["«to be» significa «ser» o «estar»: I am, you are, he / she / it is, we / you / they are (I am a student = Yo soy estudiante).", "Con una sola persona o cosa se usa «is»; con varias, «are» (The books are on the table = Los libros están en la mesa)."],
    2: ["Negativa (dice que no): se agrega «not» (He is not late = Él no llega tarde).", "Pregunta: el verbo va primero (Are you tired? = ¿Estás cansado?).", "Con «I» siempre «am». Mal: «She be happy»."],
    3: ["«a» antes de sonido de consonante (a car = un carro) y «an» antes de sonido de vocal (an hour = una hora). Se mira el sonido, no la letra.", "Plural: casi siempre +s (books = libros); +es después de s, x, ch, sh (boxes = cajas); consonante + y cambia a «ies» (baby → babies = bebé → bebés).", "Irregulares: man → men, child → children, foot → feet."],
    4: ["Incontable = no se cuenta de uno en uno: water, money, information. No tiene plural ni «a / an».", "«much» con incontables (How much water? = ¿Cuánta agua?) y «many» con contables (How many books? = ¿Cuántos libros?).", "«some» en frases que dicen que sí (I have some milk = Tengo algo de leche); «any» en negativas y preguntas (I don't have any money = No tengo nada de dinero)."],
    5: ["El presente simple dice costumbres o cosas que son verdad (I work in a bank = Yo trabajo en un banco).", "Con he / she / it el verbo lleva -s (She works = Ella trabaja): +es después de s, sh, ch, x, o (watches, goes); consonante + y cambia a «ies» (studies); have → has."],
    6: ["Negativa: «don't» o «doesn't» + verbo sin cambios (She doesn't like coffee = A ella no le gusta el café).", "Pregunta: «Do» o «Does» al principio (Does he work here? = ¿Él trabaja aquí?).", "Con he / she / it se usa «does» y el verbo NO lleva -s. Mal: «Does he works»."],
    9: ["El pasado simple dice algo que ya terminó. Palabras clave: yesterday (ayer), last week (la semana pasada), two days ago (hace dos días).", "Verbos regulares: +ed (walk → walked = caminar → caminé); si terminan en e, solo +d (live → lived); consonante + y cambia a «ied» (study → studied)."],
    10: ["Verbos irregulares: su pasado es otra palabra y se memoriza (go → went, have → had, eat → ate, buy → bought).", "Negativa y pregunta: «didn't» y «did» + verbo sin cambios (She didn't go = Ella no fue; Did you eat breakfast? = ¿Desayunaste?). Mal: «She didn't went»."],
    11: ["Un adjetivo dice cómo es algo y va antes del sustantivo (a big house = una casa grande). No cambia en plural.", "Un posesivo dice de quién es algo y va antes del sustantivo: my (mi), your (tu), his (su de él), her (su de ella), its, our (nuestro), their (su de ellos)."],
    12: ["«'s» después de un nombre dice «de esa persona» (This is Carlos's phone = Este es el teléfono de Carlos).", "Se repasan también los posesivos: «she» hace la acción; «her» dice de quién es algo (Her dog is small = Su perro es pequeño)."],
    13: ["at = horas y puntos exactos (at 7:30, at home); on = días, fechas y superficies (on Monday, on the table); in = meses, años, partes del día y lugares grandes (in July, in the morning, in Colombia).", "to = hacia (I go to school = Voy a la escuela); con «home» no se usa «to» (I go home = Voy a casa)."],
    14: ["Palabras de pregunta: What (qué), Who (quién), Where (dónde), When (cuándo), Why (por qué) y How (cómo).", "Ejemplos: Where do you live? = ¿Dónde vives?; Why are you late? = ¿Por qué llegas tarde? (la respuesta usa «because» = porque)."]
  };
  function nTema(t) { return I.TN[t].replace(": ", " · "); }
  function diaCal() { var h = I.hoy().split("-"); return Math.round((Date.UTC(+h[0], +h[1] - 1, +h[2]) - D0) / 864e5) + 1; }
  function rr() {
    var g = G(); if (!g.ruta || typeof g.ruta !== "object") g.ruta = {}; var r = g.ruta;
    if (!r.hechos || typeof r.hechos !== "object") r.hechos = {}; if (!r.en || typeof r.en !== "object") r.en = {};
    if (!r.ini) {
      /* FIX-A32 (M3): un guardado anterior a PATH-1 (con vistas, historial o dia>1) ya hizo los días 1 a 3 en el PC: la ruta empieza en el Día 4 (opcional hasta el día de hoy). */
      var s0 = ST(), viejo = (s0.dia > 1) || Object.keys(s0.vistas || {}).length > 0 || (s0.hist || []).length > 0;
      if (viejo && diaCal() > 4) { r.ini = 4; r.prev = 1; } else r.ini = Math.max(1, Math.min(24, diaCal()));
    }
    return r;
  }
  function diaRuta() { var r = rr(), n = Math.max(1, diaCal()); if (r.forz && r.forz.f === I.hoy()) n = r.forz.n; return Math.min(n, 25); }
  function tipoDia(n) { return PD[n] ? "tema" : MZ[n] ? "mezcla" : ES[n] ? (ES[n].rep ? "esp+" : "esp") : "fin"; }
  function hayLeccion(n) { var t = tipoDia(n); return t === "tema" || t === "mezcla" || t === "esp+"; }
  function perdido() {
    var r = rr(), h = Math.min(diaCal() - 1, 24);
    for (var k = r.ini; k <= h; k++) if (PD[k] && !r.hechos[k]) return k;
    return 0;
  }
  function seccionesTema(t) {
    var h = (D.lecc[t] && D.lecc[t].html) || "", out = [], gl = "";
    h.split("<h3>").filter(Boolean).forEach(function (c) {
      var i = c.indexOf("</h3>"), tit = c.slice(0, i), cuerpo = c.slice(i + 5);
      if (/^Glosario/.test(tit)) gl = "<h3>" + tit + "</h3>" + cuerpo; else out.push({ t: tit, h: "<h3>" + tit + "</h3>" + cuerpo });
    });
    return { core: out, gl: gl };
  }
  function pantallasTema(t, p) {
    var s = seccionesTema(t), mid = Math.ceil(s.core.length / 2), sel = p === "A" ? s.core.slice(0, mid) : s.core.slice(mid);
    if (!sel.length) sel = s.core;
    var pan = sel.map(function (x) { return (t === "T5" && p === "A") ? x.h.replace("1. Antes de empezar: adjetivos", "1. Hoy: posesivos. Antes, una idea corta sobre adjetivos") : x.h; });
    if (s.gl) { if (pan.length < 2) pan.push(s.gl); else pan[pan.length - 1] += s.gl; }
    while (pan.length > 3) { var u = pan.pop(); pan[pan.length - 1] += u; }
    return pan;
  }
  function temasMz(n) {
    var r = rr(), e = r.en[n] || (r.en[n] = {});
    if (!e.temas) {
      var z = MZ[n] || ES[n], t = MZ[n] ? z.t : z.rep;
      if (t === "flojos") { t = ordenDebil().filter(function (x) { return /^T[1-6]$/.test(x); }).slice(0, 3); ["T2", "T3", "T4"].forEach(function (x) { if (t.length < 3 && t.indexOf(x) < 0) t.push(x); }); }
      e.temas = t ? t.slice() : T16.slice();
    }
    return e.temas;
  }
  function qsRuta(n) {
    I.diaHoy(); var r = rr(), e = r.en[n] || (r.en[n] = {});
    if (e.q && e.q.length === 10) return e.q;
    var lst;
    if (PD[n]) { var t = PD[n][0], reg = REGDIA[n] || (window.Gen.REGLAS[t] ? window.Gen.REGLAS[t][0].id : null); lst = I.armar(function () { return I.elegir(t, 10, reg, true, undefined, true); }); }
    else {
      var ts = sh(temasMz(n)), base = Math.floor(10 / ts.length), ex = 10 - base * ts.length;
      lst = I.armar(function () { var l = [], tx = {}; ts.forEach(function (x, i) { l = l.concat(I.elegir(x, base + (i < ex ? 1 : 0), null, false, tx, true)); }); return l; });
    }
    e.q = lst; var ks = Object.keys(r.en); if (ks.length > 3) ks.sort(function (a, b) { return a - b; }).slice(0, ks.length - 3).forEach(function (k) { if (+k !== n) delete r.en[k]; });
    I.guardar(); return lst;
  }
  function barraPasos(paso, hecho, rep) {
    var d = document.createElement("div"); d.className = "pasos";
    d.innerHTML = (rep ? ["Repasar", "Practicar", "Resumen"] : ["Leer", "Practicar", "Resumen"]).map(function (x, i) { return "<span" + (i === paso ? " class='ahora'" : "") + ">" + (hecho || i < paso ? "✅" : "⬜") + " " + (i + 1) + ". " + x + "</span>"; }).join("");
    return d;
  }
  function rutaFlujo(el, n) {
    I.diaHoy(); migrar(); seg = 0; var r = rr(), e = r.en[n] || (r.en[n] = {}), tp = tipoDia(n), pant, titulo;
    if (tp === "tema") { pant = pantallasTema(PD[n][0], PD[n][1]); titulo = "Día " + n + " · " + nTema(PD[n][0]); }
    else {
      var ts = temasMz(n);
      pant = ["<h3>" + (ES[n] ? "Repaso corto (opcional)" : "Hoy: repaso mezclado") + "</h3><p>" + (MZ[n] ? MZ[n].x : ES[n].x) + "</p><p>Vas a practicar <b>10 preguntas</b> de estos temas:</p><ul>" + ts.map(function (x) { return "<li>" + I.esc(nTema(x)) + "</li>"; }).join("") + "</ul><p class='mut'>Si fallas una, la app te la vuelve a poner más adelante.</p>"];
      titulo = "Día " + n + " · repaso";
    }
    I.ocupado(true);
    function leer(i) {
      el.innerHTML = ""; window.scrollTo(0, 0); el.appendChild(barraPasos(0, false, tp !== "tema"));
      I.div("mut", titulo + " · pantalla " + (i + 1) + " de " + pant.length, el);
      I.div("card", pant[i], el);
      if (i + 1 < pant.length) I.btn("Siguiente", "pri blk", function () { leer(i + 1); }, el);
      else I.btn("Ir a practicar (10 preguntas)", "pri blk", function () { e.leido = 1; I.guardar(); practicar(); }, el);
      if (i > 0) I.btn("Anterior", "blk", function () { leer(i - 1); }, el);
    }
    function practicar() {
      var lst = qsRuta(n);
      var o = { titulo: "Lección de hoy · practicar", lista: lst, tipo: "juego-ruta", jt: "ruta", tema: undefined };
      o.alFin = function (el2, res) { resumen(el2, res, o, lst); };
      I.vCorrida(el, o);
    }
    function resumen(el2, res, o, lst) {
      var lis = tp === "tema" ? RES[n] : ["Repasaste: " + temasMz(n).map(nTema).join("; ") + "."];
      r.hechos[n] = { f: I.hoy(), ok: res.ok, n: res.n }; delete r.en[n]; I.guardar();
      el2.innerHTML = ""; window.scrollTo(0, 0); el2.appendChild(barraPasos(3, true, tp !== "tema"));
      I.div("card", "<h2>Hoy aprendiste...</h2><ul>" + lis.map(function (x) { return "<li>" + I.esc(x) + "</li>"; }).join("") + "</ul>", el2);
      resultado(el2, res, o, res.ok < res.n ? "" : "<p>¡Sin errores!</p>");
      I.btn("Jugar ahora <small class='mut'>(5 preguntas)</small>", "pri blk", jugarAhora, el2);
      I.btn("Volver al inicio", "blk", I.home, el2);
    }
    if (e.leido && e.q) practicar(); else leer(0);
  }
  function otraPractica(t) {
    I.diaHoy(); var lst = I.armar(function () { return I.elegir(t, 10, null, false, undefined, true); });
    I.ir(function (e) { I.vCorrida(e, { titulo: I.TN[t], lista: lst, tema: t, regla: null, tipo: "practica" }); }, I.TN[t]);
  }
  function pasarSiguiente() {
    var n = diaRuta();
    if (n >= 24) return;
    if (!confirm("¿Pasar al día siguiente? Hoy verás el Día " + (n + 1) + ". Mañana la app vuelve a seguir las fechas.")) return;
    rr().forz = { f: I.hoy(), n: n + 1 }; I.guardar(); I.home();
  }
  function tarjetaHoy(el) {
    var r = rr(), n = diaRuta(), tp = tipoDia(n), hecho = !!r.hechos[n], e = r.en[n] || {}, h = "", c;
    if (tp === "fin") { I.div("card resumen", "<b>El examen ya pasó.</b><br>El plan de 23 días terminó. Puedes seguir jugando.", el); return; }
    if (tp === "tema") h = "<b>Hoy: Día " + n + " de 23 · " + I.esc(nTema(PD[n][0])) + "</b><br><span class='mut'>Parte " + PD[n][1] + ": " + (PD[n][1] === "A" ? "es el primer día de este tema." : "es el segundo día de este tema; lees otras partes de la lección y practicas preguntas distintas.") + "</span>";
    else if (tp === "mezcla") h = "<b>Hoy: Día " + n + " de 23 · " + I.esc(MZ[n].n) + "</b><br><span class='mut'>" + I.esc(MZ[n].x) + "</span>";
    else h = "<b>Hoy: " + (n < 24 ? "Día " + n + " de 23 · " : "") + I.esc(ES[n].n) + "</b><br><span class='mut'>" + I.esc(ES[n].x) + "</span>";
    if (r.forz && r.forz.f === I.hoy()) h += "<br><span class='mut'>(Pasaste al día siguiente. Mañana la app vuelve a seguir las fechas.)</span>";
    c = I.div("card dia", h, el);
    if (tp === "tema" || tp === "mezcla") { var p = barraPasos(0, hecho, tp === "mezcla"); if (!hecho && (e.leido || e.q)) p.innerHTML = p.innerHTML.replace("⬜", "✅"); c.appendChild(p); }
    if (hayLeccion(n)) {
      if (hecho) I.div("mut", "✅ Lección de hoy hecha: " + r.hechos[n].ok + " de " + r.hechos[n].n + " aciertos. ¡Bien!", c);
      else I.btn(e.leido || e.q ? (tp === "tema" ? "Seguir la lección de hoy" : "Seguir el repaso de hoy") : (tp === "esp+" ? "Hacer un repaso corto de hoy" : tp === "mezcla" ? "Empezar el repaso de hoy" : "Empezar la lección de hoy"), "pri blk grande", function () { I.ir(function (x) { rutaFlujo(x, n); }, "Lección de hoy"); }, c);
      if (tp === "tema") { I.btn("Hacer otra práctica de este tema", "blk", function () { otraPractica(PD[n][0]); }, c); I.div("mut", "Son 10 preguntas más del tema. No cuenta como la lección de hoy.", c); }
      if (n < 23) I.btn("Pasar al día siguiente", "blk", pasarSiguiente, c);
    } else if (n < 23) I.btn("Pasar al día siguiente", "blk", pasarSiguiente, c);
    var k = perdido();
    if (k && k !== n) I.btn("Ponerme al día con el día que me faltó <small class='mut'>(Día " + k + " · " + I.esc(nTema(PD[k][0])) + ", parte " + PD[k][1] + ")</small>", "blk", function () { I.ir(function (x) { rutaFlujo(x, k); }, "Día " + k); }, c);
    if (k && k !== n && r.prev && k <= 5) {
      I.div("mut", "Opcional. Si ya hiciste este día en el computador, puedes saltarlo con «Pasar al día siguiente».", c);
      I.btn("Ya hice el Día " + k + " en el computador <small class='mut'>(no mostrar más)</small>", "blk", function () { r.hechos[k] = { f: I.hoy(), ok: 0, n: 0, pc: 1 }; I.guardar(); I.home(); }, c);
    }
  }
  function vInicio(el) {
    I.diaHoy(); migrar(); seg = 0;
    tarjetaHoy(el);
    var m = mision(), n = diasAlExamen(), ne = rescateQs(999).length;
    I.div("card resumen", "<b>Hoy llevas " + (m.a + m.b + m.c) + " de 3 retos</b><br>Racha: <b>" + racha() + "</b> día(s) seguido(s)<br>" + (ne ? "Tienes <b>" + ne + "</b> " + (ne === 1 ? "error" : "errores") + " para repasar hoy<br>" : "") + (n > 0 ? "Faltan <b>" + n + "</b> " + (n === 1 ? "día" : "días") + " para el examen" : n === 0 ? "<b>¡Hoy es el examen! Tú puedes.</b>" : "El examen ya pasó"), el);
    I.div("sub", "<b>Después, para jugar un rato:</b>", el);
    I.btn("<span class='gran'>Jugar ahora</span><small>5 preguntas · la app elige la mejor para ti</small>", "pri blk grande", jugarAhora, el);
    I.div("sub", "<b>O elige cuánto tiempo tienes:</b>", el);
    [3, 10, 20].forEach(function (mm) { I.btn("<b>Tengo " + mm + " minutos</b><br><small>" + PLANES[mm].length + " partida" + (PLANES[mm].length > 1 ? "s" : "") + " de 5 preguntas</small>", "blk medio", function () { sesion(mm); }, el); });
    I.btn("¿Cómo funciona?", "blk", abrirGuia, el);
    I.btn("Copiar resultados <small class='mut'>(1 vez al día; pégalo en el chat con tu tutor (Kiro))</small>", "blk", function () { I.copiarTexto(I.texto(), this); }, el);
    I.btn("Más <small class='mut'>(tarjetas, escribir, dictado, respaldo…)</small>", "blk", function () { I.ir(vMas, "Más"); }, el);
  }
  function vTemas(el) {
    I.div("mut", "Cada tema tiene una lección corta y después 10 preguntas.", el);
    TEMAS.forEach(function (t) { I.btn(I.esc(I.TN[t]), "blk", function () { I.ir(function (e) { I.vLeccion(e, t); }, I.TN[t]); }, el); });
  }
  /* FIX-A31 (M1): tarjetas de PALABRAS sacadas del contenido VOC ya integrado (regla C-VOC-T1: palabra inglesa + su traduccion). No se inventa ningun dato. */
  var tVistas = {};
  function parejas() {
    var o = {}, l = [];
    D.banco.forEach(function (q) { if (q.regla === "C-VOC-T1" && q.palabra && q.opciones && q.opciones_es && q.opciones[q.correcta] === q.palabra && q.opciones_es[q.correcta] && !o[q.palabra]) { o[q.palabra] = 1; l.push({ en: q.palabra, es: q.opciones_es[q.correcta] }); } });
    return l;
  }
  function vTarjetas(el) {
    var todas = parejas();
    if (todas.length < 10) { I.div("card", "Las palabras todavía se están cargando. Espera unos segundos y vuelve a tocar «Tarjetas de vocabulario».", el); return; }
    var libres = todas.filter(function (p) { return !tVistas[p.en]; });
    if (libres.length < 10) { tVistas = {}; libres = todas; }
    var lst = sh(libres).slice(0, 10).map(function (p) { p.dir = Math.random() < 0.5 ? "en" : "es"; tVistas[p.en] = 1; return p; });
    var i = 0, sabia = 0;
    function paso() {
      el.innerHTML = ""; var p = lst[i];
      I.div("mut", "Tarjeta " + (i + 1) + " de " + lst.length, el);
      I.div("prog", "<i style='width:" + Math.round(i / lst.length * 100) + "%'></i>", el);
      I.div("card flip", p.dir === "en" ? "¿Qué significa en español?<br><b>" + I.esc(p.en) + "</b>" : "¿Cómo se dice en inglés?<br><b>" + I.esc(p.es) + "</b>", el);
      var fb = I.div("", "", el);
      I.btn("Ver la respuesta", "pri blk", function () {
        this.remove(); fb.innerHTML = "<div class='card flip'><b>" + I.esc(p.dir === "en" ? p.es : p.en) + "</b><br><span class='mut'>" + I.esc(p.en) + " = " + I.esc(p.es) + "</span></div>";
        I.btn("Lo sabía", "blk", function () { sabia++; sig(); }, fb); I.btn("No lo sabía", "blk", sig, fb);
      }, fb);
    }
    function sig() { i++; if (i < lst.length) paso(); else fin(); }
    function fin() {
      el.innerHTML = ""; I.div("card", "<h2>Sabías " + sabia + " de " + lst.length + " palabras</h2><p class='mut'>Las tarjetas no guardan nada: son solo para practicar.</p>", el);
      I.btn("Otras 10 palabras", "pri blk", function () { vTarjetas(el); }, el);
      I.btn("Volver al inicio", "blk", I.home, el);
    }
    paso();
  }
  function item(el, titulo, expl, fn) { return I.btn("<b>" + titulo + "</b><br><span class='mut'>" + expl + "</span>", "blk item", fn, el); }
  function vMas(el) {
    I.div(null, "<h3>Jugar y repasar</h3>", el);
    item(el, "Repasar mis errores", rescateQs(1).length ? "Juegas una partida de 5 con preguntas que fallaste antes." : "Ahora no tienes errores por repasar: sin errores, juegas un repaso de lo ya visto.", function () { seg = 0; corre(["rescate"], 0); });
    item(el, "Mis 3 retos de hoy", "Ve qué retos ya hiciste hoy.", function () { I.ir(vRetos, "Mis 3 retos de hoy"); });
    item(el, "Examen del tema", "10 preguntas de un tema. Al final te da una medalla. No bloquea nada.", function () { I.ir(vJefes, "Examen del tema"); });
    I.div(null, "<h3>Practicar de otra forma</h3>", el);
    item(el, "Tarjetas de vocabulario", "10 palabras: ves una en inglés o en español, piensas cómo se dice en el otro idioma y miras la respuesta. Unos 5 minutos.", function () { I.ir(vTarjetas, "Tarjetas de vocabulario"); });
    item(el, "Escribir palabras", "Tú escribes la respuesta (plurales, pasados…). No hay opciones para elegir.", function () { I.ir(function (e) { I.vEscribir(e, "escribir"); }, "Escribir palabras"); });
    item(el, "Dictado", "Escuchas una frase en inglés y la escribes. Practica Listening (escuchar).", function () { I.ir(I.vDictado, "Dictado"); });
    item(el, "Practicar un tema", "Tema 1 al 6, vocabulario o lectura: lección corta y 10 preguntas.", function () { I.ir(vTemas, "Practicar un tema"); });
    item(el, "Plan clásico de 60 minutos", "El plan largo de antes: repaso, lección, escribir y test. No cuenta para racha, retos ni puntos.", function () { I.ir(I.vHome, "Plan clásico"); });
    I.div(null, "<h3>Mi avance</h3>", el);
    item(el, "Cómo voy por sección del examen", "Barras con tus aciertos en gramática, vocabulario, lectura y más.", function () { I.ir(vDominio, "Cómo voy"); });
    item(el, "Mis resultados", "Tus aciertos por tema y por regla, y el botón para copiar resultados.", function () { I.ir(I.vResultados, "Resultados"); });
    item(el, "Ver la lista de mis errores", "Solo la lista (no es un juego): qué preguntas fallaste y cuándo vuelven. Para jugarlas toca «Repasar mis errores».", function () { I.ir(I.vErrores, "Lista de mis errores"); });
    I.div(null, "<h3>Guardar y ajustes</h3>", el);
    item(el, "Respaldo: copia de seguridad (texto)", "Copia tu avance como texto y guárdalo en Notas. Hazlo a menudo, por si Safari borra los datos de la app.", function () { I.ir(I.vJson, "Respaldo"); });
    item(el, "Modo oscuro: " + (ST().conf.oscuro ? "encendido" : "apagado"), "Cambia los colores para leer de noche.", function () { ST().conf.oscuro = !ST().conf.oscuro; document.body.classList.toggle("osc", !!ST().conf.oscuro); I.guardar(); I.ir(vMas, "Más", true); });
    item(el, "¿Cómo funciona?", "Vuelve a ver la guía de 3 pantallas.", abrirGuia);
  }
  function vJefes(el) {
    I.div("mut", "Son 10 preguntas de un tema. Al final te da una medalla: bronce (6 aciertos), plata (8) u oro (10). No bloquea nada.", el);
    var j = G().jefes;
    TEMAS.forEach(function (t) { var x = j[t]; I.btn("<b>" + I.esc(I.TN[t]) + "</b><br><small class='mut'>" + (x ? (x.m || "sin medalla") + " · tu mejor: " + x.mejor + " de 10" : "todavía no lo has hecho") + "</small>", "blk item", function () { jefe(t); }, el); });
  }

  /* ---------- version nueva (service worker, PATH-1) ----------
     El sw nuevo se instala solo, toma el control y la pagina se recarga UNA vez. Si hay una partida o leccion en curso, no se recarga:
     se muestra el aviso con el boton Actualizar. Se busca version al abrir, al volver a primer plano y al recuperar internet. */
  function avisoVersion() {
    if (document.getElementById("ver-nueva")) return;
    var b = document.createElement("div"); b.id = "ver-nueva"; b.className = "aviso verbar";
    b.innerHTML = "Hay una versión nueva. Cuando termines esta partida, toca Actualizar. ";
    var bt = document.createElement("button"); bt.textContent = "Actualizar"; bt.className = "pri";
    bt.addEventListener("click", function () { location.reload(); });
    b.appendChild(bt); document.body.insertBefore(b, document.body.firstChild);
  }
  function vigilarSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    var tenia = !!navigator.serviceWorker.controller, recargado = false;
    navigator.serviceWorker.addEventListener("controllerchange", function () {
      if (!tenia) { tenia = true; return; }   // primera instalacion: no hay version vieja que cambiar
      if (recargado) return;
      if (I.ocupado()) { avisoVersion(); return; }
      recargado = true; location.reload();
    });
    navigator.serviceWorker.ready.then(function (reg) {
      function ver() { if (reg.waiting && navigator.serviceWorker.controller) { if (I.ocupado()) avisoVersion(); else reg.waiting.postMessage("SKIP"); } }
      function buscar() { try { reg.update().catch(function () { }); } catch (e) { } }
      ver(); buscar();
      reg.addEventListener("updatefound", function () { var w = reg.installing; if (w) w.addEventListener("statechange", function () { if (w.state === "installed") ver(); }); });
      document.addEventListener("visibilitychange", function () { if (document.visibilityState === "visible") buscar(); });
      window.addEventListener("online", buscar);
    });
  }
  /* contenido nuevo (contenido.js, lo emite build_app.py solo si existe): carga perezosa tras el arranque */
  function cargarContenido() {
    if (!D.contenido) return;
    setTimeout(function () {
      var s = document.createElement("script"); s.src = "contenido.js";
      s.onload = function () { if (window.CONTENIDO && window.CONTENIDO.banco) I.addBanco(window.CONTENIDO.banco); };
      document.head.appendChild(s);
    }, 600);
  }

  I.setHome(vInicio);
  I.game = { G: G, dia: dia, racha: racha, nivel: nivel, mk: mk, sesion: sesion, jefe: jefe, mision: mision, migrar: migrar, diasAlExamen: diasAlExamen, dominio: dominio, resumen: HK.resumen, avisoVersion: avisoVersion, jugarAhora: jugarAhora, vGuia: vGuia, vMas: vMas, GUIA: GUIA, vInicio: vInicio, rescateQs: rescateQs, ruta: { diaRuta: diaRuta, rr: rr, rutaFlujo: rutaFlujo, qsRuta: qsRuta, PD: PD, tipoDia: tipoDia, pantallasTema: pantallasTema, RES: RES } };
  migrar(); I.home(); if (!G().guia) abrirGuia(); vigilarSW(); cargarContenido();
})();
