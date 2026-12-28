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
    if (res.n >= 5 && (o.jt === "debil" || o.jt === "jefe")) m.b = 1;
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
    reto(m.b, "Practicar tu tema más flojo", "Una partida de 5 preguntas del tema donde más fallas.", function () { seg = 0; corre(["debil"], 0); });
    reto(m.c, "Acertar 5 seguidas", "5 respuestas buenas sin fallar ninguna entre medias. Se logra en cualquier partida.", jugarAhora);
  }
  /* ---------- guia de 3 pantallas (primera vez y boton "¿Cómo funciona?") ---------- */
  var GUIA = [
    { t: "1 de 3 · ¿Qué es esto?", h: "<p><b>Es un juego para repasar inglés.</b></p><p>Cada partida tiene <b>5 preguntas</b> y dura unos 3 minutos.</p><p>Tocas la respuesta. La app te dice si acertaste y te explica en español.</p><p>Juega un ratito, varias veces al día. Así te acuerdas de todo.</p>" },
    { t: "2 de 3 · Puntos, racha y retos", h: "<p><b>Puntos:</b> ganas puntos cuando aciertas una pregunta que no habías visto hoy.</p><p><b>Racha:</b> son los días seguidos en que jugaste. Si un día no juegas, no pasa nada: se te perdona un día.</p><p><b>Retos del día:</b> son 3 cosas fáciles (repasar tus errores, practicar tu tema más flojo y acertar 5 seguidas). En el inicio ves, por ejemplo, «Hoy llevas 0 de 3 retos».</p>" },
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

  function vInicio(el) {
    I.diaHoy(); migrar(); seg = 0;
    var m = mision(), n = diasAlExamen(), ne = rescateQs(999).length;
    I.div("card resumen", "<b>Hoy llevas " + (m.a + m.b + m.c) + " de 3 retos</b><br>Racha: <b>" + racha() + "</b> día(s) seguido(s)<br>" + (ne ? "Tienes <b>" + ne + "</b> " + (ne === 1 ? "error" : "errores") + " para repasar hoy<br>" : "") + (n > 0 ? "Faltan <b>" + n + "</b> días para el examen" : n === 0 ? "<b>¡Hoy es el examen! Tú puedes.</b>" : "El examen ya pasó"), el);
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
  I.game = { G: G, dia: dia, racha: racha, nivel: nivel, mk: mk, sesion: sesion, jefe: jefe, mision: mision, migrar: migrar, diasAlExamen: diasAlExamen, dominio: dominio, resumen: HK.resumen, avisoVersion: avisoVersion, jugarAhora: jugarAhora, vGuia: vGuia, vMas: vMas, GUIA: GUIA, vInicio: vInicio, rescateQs: rescateQs };
  migrar(); I.home(); if (!G().guia) abrirGuia(); vigilarSW(); cargarContenido();
})();
