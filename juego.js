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
    var g = s.g, b = { xp: 0, ok: 0, n: 0, resc: 0, mejor: 0, ms: 0, dias: {}, mision: null, jefes: {} };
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
    if (tipo === "rescate") { nombre = "Rescate de errores"; f = function () { return conVR(1, function () { return completa(rescateQs(4), 4, t); }); }; }
    else if (tipo === "mix") { nombre = "Mezcla"; jt = rescateQs(1).length ? "mix" : "debil"; f = function () { return conVR(2, function () { return completa(rescateQs(2), 3, t); }); }; }
    else if (tipo === "repaso") { nombre = "Repaso"; f = function () { return conVR(2, function () { return completa(viejas(3), 3, t); }); }; }
    else { nombre = "Tema flojo"; jt = "debil"; f = function () { return conVR(2, function () { return completa([], 3, t); }); }; }
    var lista = I.armar(f);
    recientes.unshift(moldes(lista)); recientes.length = Math.min(recientes.length, 2);
    g.vr = (g.vr || 0) + 1;
    return { lista: lista, nombre: nombre, jt: jt, tema: jt === "debil" ? t : undefined };
  }
  var PLANES = { 3: ["mix"], 10: ["rescate", "debil", "repaso"], 20: ["rescate", "debil", "repaso", "rescate", "debil", "repaso"] };

  function resultado(el, res, o, extra) {
    var gx = o.gx || { xp: 0, resc: 0 }, g = G(), r = racha();
    I.div("card", "<h2>" + res.ok + " de " + res.n + " aciertos</h2><p><b>+" + gx.xp + " XP</b> (" + res.ok + " aciertos) · total " + g.xp + " XP" + (gx.resc ? " · rescataste " + gx.resc + " error(es) antiguo(s)" : "") + "</p>" + (res.n >= 5 ? "<p>Día activo ✓ · racha " + r + "</p>" : "") + (extra || ""), el);
    res.items.filter(function (x) { return !x.ok; }).forEach(function (x) { I.div("card", "<b>" + I.esc(x.q) + "</b><br>Elegiste " + x.letra + ") " + I.esc(x.texto) + "<br>Correcta: " + x.cLetra + ") " + I.esc(x.cTexto) + "<br><span class='mut'>Este error vuelve a repasarse.</span>", el); });
  }
  function sesion(min) { seg = 0; corre(PLANES[min], 0); }
  function corre(plan, i) {
    I.diaHoy(); migrar(); var p = mk(plan[i], i);
    var o = { titulo: p.nombre + " (" + (i + 1) + "/" + plan.length + ")", lista: p.lista, tipo: "juego-" + p.jt, jt: p.jt, tema: p.tema };
    o.alFin = function (el, res) {
      resultado(el, res, o);
      if (i + 1 < plan.length) I.btn("Siguiente partida (" + (i + 2) + " de " + plan.length + ")", "pri blk", function () { corre(plan, i + 1); }, el);
      I.btn("Copiar resultados", "blk", function () { I.copiarTexto(I.texto(), this); }, el);
      I.btn(i + 1 < plan.length ? "Terminar por hoy" : "Volver al inicio", "blk", I.home, el);
    };
    I.ir(function (e) { I.vCorrida(e, o); }, "Partida " + (i + 1), i > 0);
  }
  function jefe(t) {
    seg = 0; I.diaHoy(); var lst = I.armar(function () { return I.elegir(t, 10, null, false); });
    var o = { titulo: "Jefe: " + I.TN[t], lista: lst, tipo: "juego-jefe", jt: "jefe", tema: t };
    o.alFin = function (el, res) {
      var g = G(), prev = g.jefes[t] || { mejor: 0 }, med = res.ok >= 10 ? "🥇 Oro" : res.ok >= 8 ? "🥈 Plata" : res.ok >= 6 ? "🥉 Bronce" : "";
      g.jefes[t] = { mejor: Math.max(prev.mejor, res.ok), f: I.hoy(), m: res.ok >= prev.mejor ? med : prev.m || "" }; I.guardar();
      resultado(el, res, o, "<p><b>" + (med || "Sin medalla esta vez") + "</b></p><p>" + (res.ok >= 8 ? "Buen dominio de este tema. Puedes seguir con otro." : "Recomendación: haz una partida de rescate y vuelve a intentarlo cuando quieras. Nada se bloquea.") + "</p>");
      I.btn("Intentar este jefe otra vez", "pri blk", function () { jefe(t); }, el);
      I.btn("Volver a los jefes", "blk", function () { I.home(); I.ir(vJefes, "Jefes por tema"); }, el);
    };
    I.ir(function (e) { I.vCorrida(e, o); }, "Jefe", true);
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
    return barra("Grammar", a[0], a[1]) + barra("Vocabulary", v.ok, v.n) + barra("Reading", r.ok, r.n) +
      barra("Listening", dic.ok, dic.n, "(solo dictado de 10 frases)") + barra("Writing", 0, 0) + barra("Speaking", 0, 0);
  }
  function vInicio(el) {
    I.diaHoy(); migrar(); seg = 0;
    var g = G(), d = dia(), m = mision(), n = diasAlExamen(), lv = nivel(g.xp), hayErr = ST().errores.some(function (e) { return e.tipo !== "esc"; });
    I.div("card", "<b>" + (n > 0 ? "Faltan " + n + " días para el iTEP (15-ene-2027)" : n === 0 ? "¡Hoy es el examen! Tú puedes." : "El examen ya pasó") + "</b><br>Racha: <b>" + racha() + "</b> día(s) · Nivel <b>" + lv.n + "</b> · <b>" + g.xp + " XP</b><div class='prog'><i style='width:" + Math.min(100, Math.round((g.xp - lv.base) / (lv.sig - lv.base) * 100)) + "%'></i></div><span class='mut'>Hoy: " + d.ok + " aciertos de " + d.n + " · " + d.xp + " XP · " + minHoy() + " min. El XP solo sube con aciertos nuevos de hoy.</span>", el);
    I.div(null, "<h2>¿Cuánto tiempo tienes?</h2>", el);
    var gr = I.div("tiempo", "", el);
    [3, 10, 20].forEach(function (mm) { I.btn("<b>" + mm + " min</b><br><small>" + PLANES[mm].length * 5 + " preguntas</small>", "pri", function () { sesion(mm); }, gr); });
    I.btn("Tarjetas de vocabulario · repasar 5 min", "blk", function () { I.ir(function (e) { I.vEscribir(e, "tarjetas"); }, "Tarjetas"); }, el);
    I.div("card", "<b>Misión de hoy</b> (" + (m.a + m.b + m.c) + "/3)<br>" + (m.a ? "✅ " : "⬜ ") + (hayErr ? "1 partida de rescate" : "1 partida de repaso") + "<br>" + (m.b ? "✅ " : "⬜ ") + "1 partida del tema más flojo<br>" + (m.c ? "✅ " : "⬜ ") + "5 aciertos seguidos", el);
    I.div("card", "<b>Dominio por sección iTEP</b>" + dominio(), el);
    I.div("aviso", "Safari puede borrar los datos de la app. Usa «Copiar resultados» y el respaldo (Más → Respaldo) a menudo y guárdalos en Notas.", el);
    I.btn("Copiar resultados", "blk", function () { I.copiarTexto(I.texto(), this); }, el);
    I.btn("Más", "blk", function () { I.ir(vMas, "Más"); }, el);
  }
  function vMas(el) {
    I.btn("Jefes por tema (10 preguntas, sin bloqueo)", "blk", function () { I.ir(vJefes, "Jefes por tema"); }, el);
    I.btn("Plan clásico de 60 min", "blk", function () { I.ir(I.vHome, "Plan clásico"); }, el);
    I.div("mut", "En el plan clásico, «Otro día diferente» no cuenta para racha, misión ni XP.", el);
    I.btn("Resultados", "blk", function () { I.ir(I.vResultados, "Resultados"); }, el);
    I.btn("Mis errores", "blk", function () { I.ir(I.vErrores, "Mis errores"); }, el);
    I.btn("🎧 Dictado (cuenta en Listening)", "blk", function () { I.ir(I.vDictado, "Dictado"); }, el);
    I.btn("✍️ Escribir palabras", "blk", function () { I.ir(function (e) { I.vEscribir(e, "escribir"); }, "Escribir palabras"); }, el);
    I.btn("🃏 Tarjetas", "blk", function () { I.ir(function (e) { I.vEscribir(e, "tarjetas"); }, "Tarjetas"); }, el);
    I.div("aviso", "Respaldo: copia el texto y guárdalo en Notas. Hazlo a menudo, por si Safari borra los datos.", el);
    I.btn("Respaldo: exportar o importar todo", "blk", function () { I.ir(I.vJson, "Respaldo"); }, el);
    I.btn("☾ Modo oscuro: " + (ST().conf.oscuro ? "sí" : "no"), "blk", function () { ST().conf.oscuro = !ST().conf.oscuro; document.body.classList.toggle("osc", !!ST().conf.oscuro); I.guardar(); I.ir(vMas, "Más", true); }, el);
  }
  function vJefes(el) {
    I.div("mut", "Cada jefe son 10 preguntas. Da medalla (6 bronce, 8 plata, 10 oro) y una recomendación. No bloquea nada.", el);
    var gr = I.div("grid", "", el), j = G().jefes;
    TEMAS.forEach(function (t) { var x = j[t]; I.btn(I.esc(I.TN[t].replace(/^Tema (\d): /, "T$1 ")) + "<br><small>" + (x ? (x.m || "sin medalla") + " · mejor " + x.mejor + "/10" : "sin intentar") + "</small>", "", function () { jefe(t); }, gr); });
  }

  /* ---------- aviso de version nueva (service worker) ---------- */
  function avisoVersion() {
    if (document.getElementById("ver-nueva")) return;
    var b = document.createElement("div"); b.id = "ver-nueva"; b.className = "aviso verbar";
    b.innerHTML = "Hay una versión nueva. Ciérrala y ábrela de nuevo, o toca Actualizar. ";
    var bt = document.createElement("button"); bt.textContent = "Actualizar"; bt.className = "pri";
    bt.addEventListener("click", function () {
      navigator.serviceWorker.getRegistration().then(function (r) {
        navigator.serviceWorker.addEventListener("controllerchange", function () { location.reload(); });
        if (r && r.waiting) r.waiting.postMessage("SKIP"); else location.reload();
      });
    });
    b.appendChild(bt); document.body.insertBefore(b, document.body.firstChild);
  }
  function vigilarSW() {
    if (!("serviceWorker" in navigator) || !/^https?:$/.test(location.protocol)) return;
    navigator.serviceWorker.ready.then(function (reg) {
      function ver() { if (reg.waiting && navigator.serviceWorker.controller) avisoVersion(); }
      ver();
      reg.addEventListener("updatefound", function () { var w = reg.installing; if (w) w.addEventListener("statechange", function () { if (w.state === "installed") ver(); }); });
      try { reg.update(); } catch (e) { }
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
  I.game = { G: G, dia: dia, racha: racha, nivel: nivel, mk: mk, sesion: sesion, jefe: jefe, mision: mision, migrar: migrar, diasAlExamen: diasAlExamen, dominio: dominio, resumen: HK.resumen, avisoVersion: avisoVersion, vInicio: vInicio, rescateQs: rescateQs };
  migrar(); I.home(); vigilarSW(); cargarContenido();
})();
