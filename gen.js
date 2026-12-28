/* Generador de preguntas por plantillas (sin dependencias). Cada pregunta nace de una regla y lleva meta para verificarla por script.
   Uso: Gen.make(tema, regla|null, rng) -> pregunta o null.  Gen.REGLAS[tema] = [{id,nom}] */
(function (G) {
  "use strict";
  function mul(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(r, a) { return a[Math.floor(r() * a.length)]; }
  function shuf(r, a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function hash(s) { var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) >>> 0; return h.toString(36); }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }
  G.mul = mul; G.pick = pick; G.shuf = shuf; G.hash = hash;

  /* mk: opts = lista de {t, es, exp, ok}. Devuelve la pregunta con 4 opciones distintas (orden canonico: correcta primero; la app mezcla). */
  function mk(tema, regla, key, q, q_es, opts, meta) {
    var seen = {}, i;
    for (i = 0; i < opts.length; i++) { if (seen[opts[i].t]) return null; seen[opts[i].t] = 1; }
    if (opts.length !== 4) return null;
    var c = -1; for (i = 0; i < 4; i++) if (opts[i].ok) c = i;
    return { id: "G-" + regla + "-" + hash(key), tema: tema, regla: regla, gid: "GEN", nivel: "A1", gen: true, key: key,
      q: q, q_es: q_es, opciones: opts.map(function (o) { return o.t; }), correcta: c,
      exp: opts.map(function (o) { return o.exp; }), opciones_es: opts.map(function (o) { return o.es; }), meta: meta };
  }
  function pickWrong(r, list, n) { return shuf(r, list).slice(0, n); }

  /* ---------- TEMA 1: to be ---------- */
  var SUJ = [
    { en: "I", lc: "I", p: "1s", es: "Yo" }, { en: "You", lc: "you", p: "2", es: "Tú" },
    { en: "He", lc: "he", p: "3s", es: "Él" }, { en: "She", lc: "she", p: "3s", es: "Ella" },
    { en: "We", lc: "we", p: "1p", es: "Nosotros" }, { en: "They", lc: "they", p: "3p", es: "Ellos" },
    { en: "My sister", lc: "my sister", p: "3s", es: "Mi hermana" }, { en: "My brother", lc: "my brother", p: "3s", es: "Mi hermano" },
    { en: "Maria", lc: "Maria", p: "3s", es: "María" }, { en: "The teacher", lc: "the teacher", p: "3s", es: "El profesor" },
    { en: "The dog", lc: "the dog", p: "3s", es: "El perro" }, { en: "The books", lc: "the books", p: "3p", es: "Los libros" },
    { en: "My friends", lc: "my friends", p: "3p", es: "Mis amigos" }, { en: "Carlos and I", lc: "Carlos and I", p: "1p", es: "Carlos y yo" },
    { en: "My parents", lc: "my parents", p: "3p", es: "Mis papás" }, { en: "The children", lc: "the children", p: "3p", es: "Los niños" },
    { en: "Ana and Luis", lc: "Ana and Luis", p: "3p", es: "Ana y Luis" }, { en: "My mother", lc: "my mother", p: "3s", es: "Mi mamá" }
  ];
  var PRED = [
    { s: "at home", p: "at home", ss: "en casa", sp: "en casa", v: 1 },
    { s: "at school", p: "at school", ss: "en la escuela", sp: "en la escuela", v: 1 },
    { s: "in the kitchen", p: "in the kitchen", ss: "en la cocina", sp: "en la cocina", v: 1 },
    { s: "from Colombia", p: "from Colombia", ss: "de Colombia", sp: "de Colombia", v: 0 },
    { s: "a student", p: "students", ss: "estudiante", sp: "estudiantes", v: 0 },
    { s: "a doctor", p: "doctors", ss: "doctor(a)", sp: "doctores", v: 0 },
    { s: "happy", p: "happy", ss: "feliz", sp: "felices", v: 1 },
    { s: "late", p: "late", ss: "tarde", sp: "tarde", v: 1 },
    { s: "very tall", p: "very tall", ss: "muy alto(a)", sp: "muy altos", v: 0 },
    { s: "at the park", p: "at the park", ss: "en el parque", sp: "en el parque", v: 1 }
  ];
  var SE = { "1s": ["soy", "estoy"], "2": ["eres", "estás"], "3s": ["es", "está"], "1p": ["somos", "estamos"], "3p": ["son", "están"] };
  function beOf(p) { return p === "1s" ? "am" : (p === "3s" ? "is" : "are"); }
  function expBe(o, S, p, ok) {
    var c = beOf(p), up = o.charAt(0).toUpperCase() + o.slice(1);
    if (ok) return "Sí: con «" + S + "» se usa «" + o + "». ";
    if (o.toLowerCase() === "be") return "No: «be» sola no se usa en una frase simple. Hay que elegir am, is o are.";
    if (o.toLowerCase() === "am") return "No: «am» solo va con «I» (yo).";
    if (o.toLowerCase() === "is") return p === "3p" || p === "1p" ? "No: «is» es para una sola persona o cosa. «" + S + "» son varias personas o cosas: se usa «are»." : "No: «is» va con he, she, it o una sola persona o cosa. Con «" + S + "» se usa «" + c + "».";
    return p === "3s" ? "No: «are» va con you, we, they o con varias personas o cosas. «" + S + "» es una sola persona o cosa: se usa «is»." : "No: con «I» siempre se usa «am», no «are».";
  }
  function genBe(r) {
    var s = pick(r, SUJ), pd = pick(r, PRED), kind = pick(r, ["aff", "neg", "q"]);
    var pl = (s.p === "1p" || s.p === "3p"), pe = pl ? pd.p : pd.s, pes = pl ? pd.sp : pd.ss;
    if (pl && /^a /.test(pe)) return null;
    var c = beOf(s.p), forms = kind === "q" ? ["Am", "Is", "Are", "Be"] : ["am", "is", "are", "be"];
    var q, qes, S = kind === "q" ? s.lc : s.en;
    if (kind === "aff") { q = s.en + " ___ " + pe + "."; qes = s.es + " ___ (ser / estar) " + pes + "."; }
    else if (kind === "neg") { q = s.en + " ___ not " + pe + "."; qes = s.es + " no ___ (ser / estar) " + pes + "."; }
    else { q = "___ " + s.lc + " " + pe + "?"; qes = "¿" + s.es + " ___ (ser / estar) " + pes + "?"; }
    var verb = SE[s.p][pd.v];
    var opts = forms.map(function (f) {
      var ok = f.toLowerCase() === c;
      var e = expBe(f, s.en === "I" || s.en === "Carlos and I" ? s.en : s.lc.indexOf(" ") > -1 || s.lc === "Maria" ? s.lc : s.lc, s.p, ok);
      if (ok) e += "Significa: " + s.es + " " + (kind === "neg" ? "no " : "") + verb + " " + pes + ".";
      return { t: f, ok: ok, exp: e, es: { am: "soy / estoy", is: "es / está", are: "eres / somos / son…", be: "ser / estar" }[f.toLowerCase()] };
    });
    return mk("T1", "be", "be|" + s.en + "|" + pe + "|" + kind, q, qes, opts, { regla: "be", p: s.p, kind: kind, subj: s.en });
  }

  /* ---------- TEMA 2 ---------- */
  var SGES = { baby: "bebé", city: "ciudad", family: "familia", story: "historia", party: "fiesta", country: "país", day: "día", boy: "niño", key: "llave", bus: "autobús", box: "caja", watch: "reloj", dish: "plato", "class": "clase", glass: "vaso", tomato: "tomate", potato: "papa", knife: "cuchillo", leaf: "hoja", wife: "esposa", shelf: "estante", man: "hombre", woman: "mujer", child: "niño", foot: "pie", tooth: "diente", mouse: "ratón" };
  var PLU = [ // [singular, plural, es_plural, tipo]
    ["baby", "babies", "bebés", "y"], ["city", "cities", "ciudades", "y"], ["family", "families", "familias", "y"], ["story", "stories", "historias", "y"],
    ["party", "parties", "fiestas", "y"], ["country", "countries", "países", "y"], ["day", "days", "días", "vy"], ["boy", "boys", "niños", "vy"], ["key", "keys", "llaves", "vy"],
    ["bus", "buses", "autobuses", "es"], ["box", "boxes", "cajas", "es"], ["watch", "watches", "relojes", "es"], ["dish", "dishes", "platos", "es"], ["class", "classes", "clases", "es"],
    ["glass", "glasses", "vasos", "es"], ["tomato", "tomatoes", "tomates", "es"], ["potato", "potatoes", "papas", "es"], ["knife", "knives", "cuchillos", "f"], ["leaf", "leaves", "hojas", "f"],
    ["wife", "wives", "esposas", "f"], ["shelf", "shelves", "estantes", "f"], ["man", "men", "hombres", "irr"], ["woman", "women", "mujeres", "irr"], ["child", "children", "niños", "irr"],
    ["foot", "feet", "pies", "irr"], ["tooth", "teeth", "dientes", "irr"], ["mouse", "mice", "ratones", "irr"]
  ];
  function expPlu(o, sg, pl, tipo, ok) {
    if (ok) return {
      y: "Sí: «" + sg + "» termina en consonante + y. La y cambia a «ies»: " + pl + ".",
      vy: "Sí: «" + sg + "» termina en vocal + y. Solo se agrega -s: " + pl + ".",
      es: "Sí: «" + sg + "» termina en un sonido de silbido (s, x, ch, sh, o). Se agrega -es: " + pl + ".",
      f: "Sí: «" + sg + "» termina en f o fe. Cambia a «ves»: " + pl + ".",
      irr: "Sí: «" + sg + "» es un plural irregular (no sigue la regla). Hay que memorizarlo: " + pl + "."
    }[tipo];
    if (o === sg) return "No: «" + sg + "» es singular (uno). La frase pide dos o más.";
    if (o === sg + "'s") return "No: el apóstrofe + s («'s») es para posesión (de quién es algo). El plural no lleva apóstrofe.";
    if (o === sg + "s" || o === sg + "es" && tipo !== "es") return "No: esta forma es un error común. " + ({ y: "Con consonante + y la y cambia a «ies».", f: "Con f/fe se cambia a «ves».", irr: "Este plural es irregular.", vy: "", es: "" }[tipo] || "");
    if (o === sg + "es" || o === sg + "ys") return "No: así no se escribe el plural de «" + sg + "».";
    if (o === pl + "s") return "No: «" + pl + "» ya es plural. No se le agrega otra -s (error común: childrens, mens, womens).";
    return "No: esa forma no existe.";
  }
  function genPlural(r) {
    var w = pick(r, PLU), sg = w[0], pl = w[1], tipo = w[3];
    var pool = [sg, sg + "'s", sg + "s", sg + "es", pl + "s", sg + "ys"].filter(function (x) { return x !== pl; });
    var pr = {}; var bad = pool.filter(function (x) { if (pr[x]) return false; pr[x] = 1; return true; });
    // evitar formas dudosas: 'es' si es una forma valida para otro tipo no se mezcla
    bad = bad.filter(function (x) { if (tipo === "irr") return x === sg || x === sg + "s" || x === pl + "s" || x === sg + "'s"; if (tipo === "es") return x === sg || x === sg + "s" || x === sg + "'s" || x === sg + "ies" ; return x === sg || x === sg + "s" || x === sg + "'s" || x === sg + "es" || x === sg + "ys" ; });
    if (tipo === "irr") { bad = bad.filter(function (x) { return x !== pl + "s" || sg !== "mouse" || true; }); }
    if (tipo === "es") bad.push(sg + "ies");
    bad = pickWrong(r, bad.filter(function (x) { return x !== pl; }), 3);
    var opts = [{ t: pl, ok: true, es: w[2], exp: expPlu(pl, sg, pl, tipo, true) }].concat(bad.map(function (x) { return { t: x, ok: false, es: w[2], exp: x === sg + "ies" ? "No: «ies» es solo para palabras que terminan en consonante + y." : expPlu(x, sg, pl, tipo, false) }; }));
    var frame = pick(r, [["There are two ___ here.", "Hay dos ___ aquí."], ["I see three ___ in the picture.", "Veo tres ___ en la foto."], ["We have many ___ at home.", "Tenemos muchos(as) ___ en casa."]]);
    return mk("T2", "plural", "plural|" + sg + "|" + frame[0], "One " + sg + " (" + SGES[sg] + "). " + frame[0], frame[1] + " (" + sg + " = uno; plural = varios)", opts, { regla: "plural", sg: sg, pl: pl, tipo: tipo });
  }

  var AAN = [ // palabra que sigue, sonido: c = consonante, v = vocal
    ["umbrella", "v", "paraguas"], ["apple", "v", "manzana"], ["egg", "v", "huevo"], ["orange", "v", "naranja"], ["idea", "v", "idea"], ["hour", "v", "hora"], ["old car", "v", "carro viejo"],
    ["expensive hotel", "v", "hotel caro"], ["honest man", "v", "hombre honesto"], ["interesting book", "v", "libro interesante"], ["eraser", "v", "borrador"], ["engineer", "v", "ingeniero(a)"],
    ["onion", "v", "cebolla"], ["actor", "v", "actor"], ["airplane", "v", "avión"], ["university", "c", "universidad"], ["uniform", "c", "uniforme"], ["European city", "c", "ciudad europea"],
    ["one-day trip", "c", "viaje de un día"], ["useful tool", "c", "herramienta útil"], ["car", "c", "carro"], ["house", "c", "casa"], ["new phone", "c", "teléfono nuevo"], ["teacher", "c", "profesor(a)"],
    ["big dog", "c", "perro grande"], ["small table", "c", "mesa pequeña"], ["hot day", "c", "día caluroso"], ["good student", "c", "buen estudiante"], ["user", "c", "usuario"], ["yellow bag", "c", "bolsa amarilla"]
  ];
  var NADA = [
    ["She plays ___ tennis.", "Ella juega ___ tenis.", "tennis", "deporte (sin artículo)"], ["He speaks ___ French.", "Él habla ___ francés.", "French", "idioma (sin artículo)"],
    ["I speak ___ Spanish.", "Yo hablo ___ español.", "Spanish", "idioma"], ["They play ___ soccer on Sunday.", "Ellos juegan ___ fútbol el domingo.", "soccer", "deporte"],
    ["We study ___ English.", "Estudiamos ___ inglés.", "English", "idioma"], ["___ Carlos is my friend.", "___ Carlos es mi amigo.", "Carlos", "nombre de persona"],
    ["My name is ___ Ana.", "Mi nombre es ___ Ana.", "Ana", "nombre de persona"], ["In general, I like ___ music.", "En general, me gusta ___ la música.", "music", "incontable en general"],
    ["In general, she loves ___ rice.", "En general, a ella le encanta ___ el arroz.", "rice", "incontable en general"], ["In general, he drinks ___ coffee.", "En general, él toma ___ café.", "coffee", "incontable en general"],
    ["In general, I like ___ dogs.", "En general, me gustan ___ los perros.", "dogs", "plural en general"], ["We play ___ basketball.", "Jugamos ___ baloncesto.", "basketball", "deporte"]
  ];
  var THE = [["Look at ___ moon in the sky.", "Mira ___ luna en el cielo.", "la luna es única"], ["___ sun is very hot today.", "___ sol está muy caliente hoy.", "el sol es único"],
    ["Please open ___ door. (we both see it)", "Por favor abre ___ puerta (los dos la vemos).", "ya sabemos cuál puerta"], ["I have a dog. ___ dog is big.", "Tengo un perro. ___ perro es grande.", "segunda vez que se habla del perro"],
    ["She has a cat. ___ cat is white.", "Ella tiene un gato. ___ gato es blanco.", "segunda vez que se habla del gato"], ["We have a car. ___ car is old.", "Tenemos un carro. ___ carro es viejo.", "segunda vez que se habla del carro"]];
  function genArt(r) {
    var t = pick(r, ["aan", "aan", "aan", "nada", "the"]);
    /* En "aan" no se ofrece "the" (con una cosa sin mención previa, "the" también es defendible): se usa "some", que con una cosa singular que se cuenta no se puede. */
    var A = t === "aan" ? ["a", "an", "some", "(nada)"] : ["a", "an", "the", "(nada)"];
    function build(frame, es, correct, rzn, key, ex) {
      var opts = A.map(function (a) {
        var ok = a === correct, e;
        if (ok) e = "Sí: " + rzn + ".";
        else if (t !== "aan" && (a === "a" || a === "an")) e = "No: «a / an» es para una cosa cualquiera que se cuenta. Aquí no va: " + rzn + ".";
        else if (a === "(nada)") e = "No: una cosa singular que se cuenta necesita artículo (a o an).";
        else if (a === "some") e = "No: «some» va con plural o con incontables. Aquí hay una sola cosa que se cuenta: se usa «a» o «an».";
        else if (a === "the") e = "No: «the» no va aquí: " + rzn + ".";
        else if (a === "a") e = "No: «a» va antes de un sonido de consonante. Aquí la palabra empieza con sonido de vocal: se usa «an».";
        else e = "No: «an» va antes de un sonido de vocal. Aquí la palabra empieza con sonido de consonante: se usa «a».";
        return { t: a, ok: ok, es: { a: "un / una", an: "un / una", some: "unos / unas / algo de", the: "el / la / los / las", "(nada)": "(sin artículo)" }[a], exp: e };
      });
      return mk("T2", "art", key, frame, es, opts, { regla: "art", correct: correct, tipo: t, w: ex });
    }
    if (t === "aan") {
      var w = pick(r, AAN), fr = pick(r, [["I see ___ " + w[0] + ".", "Veo ___ " + w[2] + "."], ["Look! It is ___ " + w[0] + ".", "¡Mira! Es ___ " + w[2] + "."], ["This is ___ " + w[0] + ".", "Esto es ___ " + w[2] + "."]]);
      if (w[0] === "idea" || w[0] === "hour") fr = ["This is ___ " + w[0] + ".", "Esto es ___ " + w[2] + "."];
      var cor = w[1] === "v" ? "an" : "a";
      return build(fr[0], fr[1], cor, "«" + w[0] + "» empieza con sonido de " + (w[1] === "v" ? "vocal" : "consonante") + " (se oye " + (w[1] === "v" ? "como a, e, i, o, u" : "como consonante") + "), por eso va «" + cor + "». Se mira el sonido, no la letra", "aan|" + w[0] + "|" + fr[0], w[0]);
    }
    if (t === "nada") { var n = pick(r, NADA); return build(n[0], n[1], "(nada)", "con " + n[3] + " no se usa artículo", "nada|" + n[0], n[2]); }
    var h = pick(r, THE); return build(h[0], h[1], "the", h[2] + ", por eso «the»", "the|" + h[0], "the");
  }

  var COUNT = [["friends", "amigos"], ["books", "libros"], ["students", "estudiantes"], ["chairs", "sillas"], ["cars", "carros"], ["apples", "manzanas"], ["eggs", "huevos"], ["problems", "problemas"], ["questions", "preguntas"], ["people", "personas"], ["cats", "gatos"], ["tomatoes", "tomates"]];
  var UNC = [["water", "agua"], ["time", "tiempo"], ["money", "dinero"], ["milk", "leche"], ["rice", "arroz"], ["coffee", "café"], ["bread", "pan"], ["homework", "tarea"], ["information", "información"], ["traffic", "tráfico"], ["sugar", "azúcar"], ["advice", "consejo(s)"], ["furniture", "muebles"], ["news", "noticias"]];
  function exMM(o, cnt, nm) {
    if (o === "much") return cnt ? "No: «much» es para incontables. «" + nm + "» se puede contar (1, 2, 3…): se usa «many»." : "";
    if (o === "many") return !cnt ? "No: «many» es para cosas que se cuentan (1, 2, 3…). «" + nm + "» no se cuenta: se usa «much»." : "";
    return "";
  }
  function genMM(r) {
    var f = pick(r, ["how", "how", "neg", "some", "any"]);
    if (f === "how") {
      var cnt = r() < 0.5, w = pick(r, cnt ? COUNT : UNC), c = cnt ? "many" : "much", fr = pick(r, ["do you have", "do you need", "do you want"]);
      var es = { "do you have": "tienes", "do you need": "necesitas", "do you want": "quieres" }[fr];
      var O = ["much", "many", "some", "any"].map(function (o) {
        var ok = o === c, e = ok ? "Sí: «" + w[0] + "» " + (cnt ? "se puede contar (1, 2, 3…)" : "no se cuenta de uno en uno") + ", y en preguntas con «How» se usa «" + c + "». " + "How " + c + " = " + (cnt ? "¿Cuántos…?" : "¿Cuánto(a)…?") : (o === "some" || o === "any") ? "No: después de «How» va much o many, no «" + o + "»." : exMM(o, cnt, w[0]);
        return { t: o, ok: ok, es: { much: "mucho(a)", many: "muchos(as)", some: "algo de / unos", any: "nada de / algún" }[o], exp: e };
      });
      return mk("T2", "mm", "mm|how|" + w[0] + "|" + fr, "How ___ " + w[0] + " " + fr + "?", "¿Cuánto(s) " + w[1] + " " + es + "?", O, { regla: "mm", f: "how", cnt: cnt, w: w[0], correct: c });
    }
    if (f === "neg") {
      var cn = r() < 0.5, ww = pick(r, cn ? COUNT : UNC), cc = cn ? "many" : "much";
      var O2 = [cc, cn ? "much" : "many", "a", "an"].map(function (o) {
        var ok = o === cc, e;
        if (ok) e = "Sí: «" + ww[0] + "» " + (cn ? "se cuenta (varios)" : "no se cuenta") + ". En negativas se usa «" + cc + "». Significa: No tengo " + (cn ? "muchos " : "mucho(a) ") + ww[1] + ".";
        else if (o === "a" || o === "an") e = "No: «" + o + "» va con una sola cosa que se cuenta. «" + ww[0] + "» " + (cn ? "es plural." : "no se cuenta (incontable).");
        else e = exMM(o, cn, ww[0]);
        return { t: o, ok: ok, es: { much: "mucho(a)", many: "muchos(as)", a: "un / una", an: "un / una" }[o], exp: e };
      });
      return mk("T2", "mm", "mm|neg|" + ww[0], "I don't have ___ " + ww[0] + ".", "No tengo ___ " + ww[1] + ". (elige la palabra)", O2, { regla: "mm", f: "neg", cnt: cn, w: ww[0], correct: cc });
    }
    if (f === "some") {
      var u = pick(r, UNC);
      var O3 = ["some", "any", "many", "a"].map(function (o) {
        var ok = o === "some", e = ok ? "Sí: en una frase afirmativa (que dice que sí) se usa «some». «" + u[0] + "» no se cuenta, y «some» sirve con incontables. Significa: Tengo algo de " + u[1] + "." : o === "any" ? "No: «any» va en negativas y preguntas, no en frases afirmativas." : o === "many" ? "No: «many» es para cosas que se cuentan. «" + u[0] + "» no se cuenta." : "No: «a» va con una cosa que se cuenta. «" + u[0] + "» no se cuenta.";
        return { t: o, ok: ok, es: { some: "algo de / unos", any: "nada de / algún", many: "muchos(as)", a: "un / una" }[o], exp: e };
      });
      return mk("T2", "mm", "mm|some|" + u[0], "I have ___ " + u[0] + " in my bag.", "Tengo ___ (" + u[1] + ") en mi mochila.", O3, { regla: "mm", f: "some", cnt: false, w: u[0], correct: "some" });
    }
    var cn2 = r() < 0.5, x = pick(r, cn2 ? COUNT : UNC);
    var O4 = ["any", "some", "a", "an"].map(function (o) {
      var ok = o === "any", e = ok ? "Sí: en una frase negativa (que dice que no) se usa «any». Significa: No tengo " + x[1] + "." : o === "some" ? "No: «some» va en frases afirmativas. En negativas se usa «any»." : "No: «" + o + "» va con una sola cosa que se cuenta. «" + x[0] + "» " + (cn2 ? "es plural." : "no se cuenta.");
      return { t: o, ok: ok, es: { any: "nada de / ningún", some: "algo de / unos", a: "un / una", an: "un / una" }[o], exp: e };
    });
    return mk("T2", "mm", "mm|any|" + x[0], "I don't have ___ " + x[0] + ".", "No tengo ___ " + x[1] + ". (negativa)", O4, { regla: "mm", f: "any", cnt: cn2, w: x[0], correct: "any" });
  }

  var UINC = [["information", "información"], ["advice", "consejos"], ["homework", "tarea"], ["furniture", "muebles"], ["news", "noticias"], ["luggage", "equipaje"], ["money", "dinero"], ["bread", "pan"]];
  function genCont(r) {
    var u = pick(r, UINC), n = u[0], fr = pick(r, [["I need", "Necesito"], ["She has", "Ella tiene"], ["We want", "Queremos"], ["He gives me", "Él me da"]]);
    var art = /^[aeiou]/.test(n) ? "an" : "a";
    var cands = [
      { t: "some " + n, ok: true, exp: "Sí: «" + n + "» es incontable (no se cuenta de uno en uno, no tiene plural). Con incontables se usa «some». Significa: " + fr[1] + " " + u[1] + "." },
      { t: art + " " + n, ok: false, exp: "No: «" + art + "» es para una sola cosa que se cuenta. «" + n + "» es incontable y no lleva «a / an»." },
      { t: n + "s", ok: false, exp: "No: «" + n + "» no tiene plural (error común: " + n + "s)." },
      { t: "many " + n, ok: false, exp: "No: «many» es para cosas que se cuentan. «" + n + "» no se cuenta: sería «much»." },
      { t: "two " + n + "s", ok: false, exp: "No: «" + n + "» no se puede contar con números ni tiene plural." }
    ];
    var wr = pickWrong(r, cands.slice(1), 3);
    var opts = [cands[0]].concat(wr).map(function (o) { return { t: o.t, ok: o.ok, exp: o.exp, es: u[1] }; });
    return mk("T2", "cont", "cont|" + n + "|" + fr[0], fr[0] + " ___.", fr[1] + " ___ (" + u[1] + ").", opts, { regla: "cont", n: n });
  }
  G.REGLAS = {
    T1: [{ id: "be", nom: "am / is / are" }],
    T2: [{ id: "mm", nom: "much / many / some / any" }, { id: "plural", nom: "plurales" }, { id: "art", nom: "a / an / the / (nada)" }, { id: "cont", nom: "incontables" }],
    T3: [{ id: "ps", nom: "presente simple (-s, do / does)" }], T4: [{ id: "pas", nom: "pasado simple" }],
    T5: [{ id: "pos", nom: "mi / su / nuestro" }], T6: [{ id: "prep", nom: "in / on / at" }, { id: "wh", nom: "What / Who / Where / When" }]
  };

  /* ---------- TEMA 3: presente simple ---------- */
  var V3 = [["play", "plays", "jugar", "soccer", "fútbol"], ["work", "works", "trabajar", "in a bank", "en un banco"], ["study", "studies", "estudiar", "English", "inglés"], ["watch", "watches", "mirar", "TV at night", "TV en la noche"],
    ["go", "goes", "ir", "to school by bus", "a la escuela en bus"], ["have", "has", "tener", "two dogs", "dos perros"], ["wash", "washes", "lavar", "the dishes", "los platos"], ["teach", "teaches", "enseñar", "math", "matemáticas"],
    ["cry", "cries", "llorar", "a lot", "mucho"], ["buy", "buys", "comprar", "bread", "pan"], ["live", "lives", "vivir", "in Cali", "en Cali"], ["eat", "eats", "comer", "rice", "arroz"], ["fix", "fixes", "arreglar", "old cars", "carros viejos"], ["like", "likes", "gustar", "music", "la música"], ["drink", "drinks", "tomar", "water", "agua"]];
  var BAD3 = { study: "studys", watch: "watchs", go: "gos", have: "haves", wash: "washs", teach: "teachs", cry: "crys", fix: "fixs" };
  var S3 = [["I", "1", "Yo"], ["You", "1", "Tú"], ["We", "1", "Nosotros"], ["They", "1", "Ellos"], ["My parents", "1", "Mis papás"], ["The children", "1", "Los niños"], ["He", "3", "Él"], ["She", "3", "Ella"], ["Maria", "3", "María"], ["My brother", "3", "Mi hermano"], ["The dog", "3", "El perro"], ["My mother", "3", "Mi mamá"]];
  function genPS(r) {
    var v = pick(r, V3), s = pick(r, S3), k = pick(r, ["aff", "aff", "neg", "q"]), th = s[1] === "3";
    if (s[0] === "The dog" && ["eat", "drink", "cry"].indexOf(v[0]) < 0) return null;   // un perro no estudia inglés ni trabaja en un banco
    var base = v[0], sf = v[1], rest = v[3];
    var lc = s[0] === "I" || /^[A-Z]/.test(s[0]) && s[0].indexOf(" ") < 0 && s[0] !== "You" && s[0] !== "We" && s[0] !== "They" && s[0] !== "He" && s[0] !== "She" ? s[0] : s[0].toLowerCase();
    var ing = base.replace(/e$/, "").replace(/^(.*)$/, "$1ing"); if (base === "have") ing = "having";
    var O, q, qes;
    if (k === "aff") {
      var wrong = BAD3[base] || (base === "play" ? "playes" : base + "es");
      if (wrong === sf || wrong === base) wrong = base + "ing";
      var cand = [base, sf, wrong, ing]; var c = th ? sf : base;
      O = cand.map(function (o) {
        var ok = o === c, e;
        if (ok) e = th ? "Sí: «" + s[0] + "» es una sola persona o cosa (he, she, it). En presente simple el verbo lleva -s: «" + sf + "». " : "Sí: con «" + s[0] + "» (I, you, we, they o varios) el verbo queda sin -s: «" + base + "».";
        else if (o === base) e = "No: con he, she, it (una sola persona o cosa) el verbo necesita -s: «" + sf + "».";
        else if (o === sf) e = "No: la forma con -s es solo para he, she, it (una persona o cosa). Con «" + s[0] + "» no se usa.";
        else if (o === ing) e = "No: «" + ing + "» (terminado en -ing) es para algo que pasa ahora mismo; con un verbo suelto necesitaría is/are. Para costumbres se usa el presente simple.";
        else e = "No: así no se escribe. Con he/she/it, «" + base + "» " + (BAD3[base] ? "cambia a «" + sf + "»." : "toma -s.");
        return { t: o, ok: ok, es: "(" + v[2] + ")", exp: e };
      });
      var est = (base === "have" || base === "live" || base === "like");   // verbos de estado: sin "every day" (ej. "He lives in Cali every day" confunde a un A1)
      q = s[0] + " ___ " + rest + (est ? "." : " every day."); qes = s[2] + " ___ (" + v[2] + ") " + v[4] + (est ? "." : " todos los días.");
    } else if (k === "neg") {
      var c2 = base; var cand2 = [base, sf, ing, "to " + base];
      O = cand2.map(function (o) {
        var ok = o === c2, e;
        if (ok) e = "Sí: después de «" + (th ? "doesn't" : "don't") + "» el verbo va sin -s y sin nada más: «" + base + "».";
        else if (o === sf) e = "No: «" + (th ? "doesn't" : "don't") + "» ya lleva la -s del verbo. El verbo queda en forma base («" + base + "»).";
        else if (o === ing) e = "No: después de doesn't/don't se usa el verbo sin -s ni -ing.";
        else e = "No: después de doesn't/don't no se pone «to». Se usa el verbo solo: «" + base + "».";
        return { t: o, ok: ok, es: "(" + v[2] + ")", exp: e };
      });
      q = s[0] + " " + (th ? "doesn't" : "don't") + " ___ " + rest + "."; qes = s[2] + " no " + "___ (" + v[2] + ") " + v[4] + ".";
    } else {
      var c3 = th ? "Does" : "Do", cand3 = ["Do", "Does", "Is", "Are"];
      O = cand3.map(function (o) {
        var ok = o === c3, e;
        if (ok) e = "Sí: para preguntar en presente simple con «" + lc + "» se usa «" + o + "» y el verbo va sin -s: " + o + " " + lc + " " + base + " " + rest + "?";
        else if (o === "Do" || o === "Does") e = th ? "No: con he, she, it (una persona o cosa) la pregunta usa «Does»." : "No: con I, you, we, they (o varios) la pregunta usa «Do».";
        else e = "No: «" + o + "» es del verbo to be. Con otro verbo (" + base + ") la pregunta usa Do / Does.";
        return { t: o, ok: ok, es: { Do: "(auxiliar: hace la pregunta)", Does: "(auxiliar: hace la pregunta)", Is: "es / está", Are: "son / están" }[o], exp: e };
      });
      q = "___ " + lc + " " + base + " " + rest + "?"; qes = "¿" + s[2] + " " + v[2] + "… " + v[4] + "? (elige la palabra que abre la pregunta)";
    }
    return mk("T3", "ps", "ps|" + s[0] + "|" + base + "|" + k, q, qes, O, { regla: "ps", th: th, kind: k, base: base, sf: sf });
  }

  /* ---------- TEMA 4: pasado simple ---------- */
  var V4 = [["walk", "walked", "caminar", 0], ["play", "played", "jugar", 0], ["study", "studied", "estudiar", 0], ["stop", "stopped", "parar", 0], ["plan", "planned", "planear", 0], ["live", "lived", "vivir", 0], ["watch", "watched", "mirar", 0], ["cry", "cried", "llorar", 0], ["visit", "visited", "visitar", 0], ["help", "helped", "ayudar", 0],
    ["go", "went", "ir", 1], ["have", "had", "tener", 1], ["make", "made", "hacer", 1], ["see", "saw", "ver", 1], ["eat", "ate", "comer", 1], ["buy", "bought", "comprar", 1], ["take", "took", "tomar / llevar", 1], ["come", "came", "venir", 1], ["write", "wrote", "escribir", 1], ["drink", "drank", "tomar (beber)", 1], ["give", "gave", "dar", 1], ["get", "got", "conseguir", 1], ["sit", "sat", "sentarse", 1], ["bring", "brought", "traer", 1]];
  var PP = { go: "gone", have: "had", make: "made", see: "seen", eat: "eaten", buy: "bought", take: "taken", come: "come", write: "written", drink: "drunk", give: "given", get: "gotten", sit: "sat", bring: "brought" };
  var MK4 = [["yesterday", "ayer"], ["last night", "anoche"], ["two days ago", "hace dos días"], ["last week", "la semana pasada"], ["in 2020", "en 2020"]];
  var S4 = [["I", "Yo"], ["She", "Ella"], ["We", "Nosotros"], ["They", "Ellos"], ["My father", "Mi papá"], ["Carlos", "Carlos"], ["The teacher", "El profesor"]];
  function ed(b) { return /e$/.test(b) ? b + "d" : /[^aeiou]y$/.test(b) ? b.slice(0, -1) + "ied" : b + "ed"; }
  function genPas(r) {
    var v = pick(r, V4), s = pick(r, S4), m = pick(r, MK4), k = pick(r, ["aff", "aff", "neg"]), irr = v[3] === 1, b = v[0], p = v[1];
    var obj = irr ? { go: "to the park", have: "a big lunch", make: "a cake", see: "a movie", eat: "an apple", buy: "a new phone", take: "a bus", come: "home early", write: "a letter", drink: "water", give: "a gift", get: "a job", sit: "near the door", bring: "a book" }[b] : { walk: "to school", play: "soccer", study: "English", stop: "the car", plan: "a trip", live: "in Cali", watch: "TV", cry: "a lot", visit: "my aunt", help: "me" }[b];
    var O, q, qes;
    if (k === "aff") {
      var wr1 = irr ? ed(b) : (ed(b) === b + "ed" && /[^aeiou]y$/.test(b) ? b + "ed" : (v[0] === "stop" ? "stoped" : v[0] === "plan" ? "planed" : v[0] === "study" ? "studyed" : v[0] === "cry" ? "cryed" : b + "s"));
      if (wr1 === p) wr1 = b + "ing";
      var wr2 = irr ? (PP[b] !== p ? PP[b] : b + "s") : b;
      var cand = [p, b, wr1, wr2 === wr1 ? b + "ing" : wr2];
      O = cand.map(function (o, i) {
        var ok = i === 0, e;
        if (ok) e = irr ? "Sí: «" + m[0] + "» pide pasado. «" + b + "» es irregular (no termina en -ed); su pasado es «" + p + "». Hay que memorizarlo." : "Sí: «" + m[0] + "» pide pasado. Con verbos regulares el pasado termina en -ed: «" + p + "».";
        else if (o === b) e = "No: «" + b + "» es la forma base (presente). «" + m[0] + "» (" + m[1] + ") pide pasado: «" + p + "».";
        else if (i === 2 && irr) e = "No: «" + o + "» no existe. Con «" + b + "» no se agrega -ed; su pasado es «" + p + "» (error común).";
        else if (i === 2) e = "No: «" + o + "» está mal escrito. El pasado de «" + b + "» es «" + p + "».";
        else if (PP[b] && o === PP[b]) e = "No: «" + o + "» es otra forma del verbo (participio) y no va sola como pasado simple. Se usa «" + p + "».";
        else e = "No: «" + o + "» no es el pasado de «" + b + "». " + (/ing$/.test(o) ? "La forma -ing es para algo que pasa ahora." : "Con he/she/it el presente lleva -s, pero aquí se necesita pasado.");
        return { t: o, ok: ok, es: "(" + v[2] + ")", exp: e };
      });
      q = s[0] + " ___ " + obj + " " + m[0] + "."; qes = s[1] + " ___ (" + v[2] + ") " + m[1] + ". (pasado)";
    } else {
      var cand2 = [b, p, b + (/e$/.test(b) ? "d" : "ed"), b + "ing"]; if (cand2[2] === p) cand2[2] = b + "s";
      O = cand2.map(function (o, i) {
        var ok = i === 0, e;
        if (ok) e = "Sí: después de «didn't» el verbo va en forma base: «" + b + "». El pasado ya lo marca «didn't».";
        else if (i === 1) e = "No: «didn't» ya marca el pasado. El verbo va en base, no en pasado (error común: didn't " + p + ").";
        else if (i === 2) e = "No: después de «didn't» no se agrega -ed. El verbo queda en base: «" + b + "».";
        else e = "No: después de «didn't» no se usa -ing. El verbo va en base: «" + b + "».";
        return { t: o, ok: ok, es: "(" + v[2] + ")", exp: e };
      });
      q = s[0] + " didn't ___ " + obj + " " + m[0] + "."; qes = s[1] + " no ___ (" + v[2] + ") " + m[1] + ".";
    }
    return mk("T4", "pas", "pas|" + s[0] + "|" + b + "|" + m[0] + "|" + k, q, qes, O, { regla: "pas", kind: k, base: b, past: p, irr: irr });
  }

  /* ---------- TEMA 5: posesivos ---------- */
  var DUE = [["Maria", "her", "she", "hers", "su (de ella)"], ["Sofia", "her", "she", "hers", "su (de ella)"], ["Laura", "her", "she", "hers", "su (de ella)"], ["Carlos", "his", "he", "him", "su (de él)"], ["Pedro", "his", "he", "him", "su (de él)"], ["Juan", "his", "he", "him", "su (de él)"], ["My sister and I", "our", "we", "ours", "nuestro(a)"], ["Ana and Luis", "their", "they", "theirs", "su (de ellos)"], ["You", "your", "you", "yours", "tu"], ["I", "my", "I", "mine", "mi"]];
  var COS = [["house", "casa", "big"], ["phone", "teléfono", "new"], ["dog", "perro", "small"], ["car", "carro", "red"], ["bag", "bolsa", "black"], ["book", "libro", "cheap"], ["room", "cuarto", "clean"], ["bike", "bicicleta", "blue"], ["watch", "reloj", "nice"], ["table", "mesa", "long"], ["shirt", "camisa", "white"], ["hat", "sombrero", "funny"], ["pen", "pluma", "good"]];
  function genPos(r) {
    var k = pick(r, ["pos", "pos", "pos", "ap"]);
    if (k === "ap") {
      var n = pick(r, ["Maria", "Carlos", "Ana", "Luis", "Pedro"]), c = pick(r, COS);
      var O = [n + "'s", n + "s", n, n + "s'"].map(function (o, i) {
        var e = i === 0 ? "Sí: para decir que algo es de una persona se agrega apóstrofe + s: «" + n + "'s " + c[0] + "». Significa: el/la " + c[1] + " de " + n + "." : i === 1 ? "No: sin apóstrofe parece plural (varios " + n + "), no posesión." : i === 2 ? "No: sin «'s» no se sabe que la cosa es de esa persona." : "No: el apóstrofe va antes de la s con una sola persona: «" + n + "'s».";
        return { t: o, ok: i === 0, es: "de " + n, exp: e };
      });
      return mk("T5", "pos", "ap|" + n + "|" + c[0], "This is ___ " + c[0] + ".", "Este es el/la " + c[1] + " de ___ (" + n + ").", O, { regla: "pos", kind: "ap", name: n });
    }
    var d = pick(r, DUE), c2 = pick(r, COS);
    var verb = d[0] === "I" ? "have" : (d[2] === "he" || d[2] === "she" ? "has" : "have");
    var intro = d[0] === "You" ? "You have a " + c2[2] + " " + c2[0] + ". ___ " + c2[0] + " is " + c2[2] + "." : d[0] === "I" ? "I have a " + c2[2] + " " + c2[0] + ". ___ " + c2[0] + " is " + c2[2] + "." : d[0] + " " + verb + " a " + c2[2] + " " + c2[0] + ". ___ " + c2[0] + " is " + c2[2] + ".";
    var es = "Completa con la palabra que dice de quién es: " + d[4] + ". (" + c2[1] + ")";
    var opts = [d[1], d[2], d[3], d[0] === "You" ? "you're" : (d[2] === "he" || d[2] === "she" ? d[2] === "he" ? "himself" : "herself" : d[2] === "I" ? "me" : "us")].filter(function (x, i, a) { return a.indexOf(x) === i; });
    if (opts.length < 4) opts.push("it's");
    var O2 = opts.map(function (o, i) {
      var e;
      if (i === 0) e = "Sí: «" + o + "» es el posesivo (palabra que dice de quién es algo) de «" + d[0] + "». Va antes del sustantivo: " + o + " " + c2[0] + ".";
      else if (o === d[2]) e = "No: «" + o + "» es un pronombre (quien hace la acción: " + d[2] + "), no dice de quién es la cosa. Para eso se usa «" + d[1] + "».";
      else if (o === d[3]) e = "No: «" + o + "» solo se usa sin sustantivo después (This is " + o + "). Antes de «" + c2[0] + "» se usa «" + d[1] + "».";
      else e = "No: «" + o + "» no es el posesivo que va antes del sustantivo. Se usa «" + d[1] + "».";
      return { t: o, ok: i === 0, es: "(de " + d[4] + ")", exp: e };
    });
    return mk("T5", "pos", "pos|" + d[0] + "|" + c2[0], intro, es, O2, { regla: "pos", kind: "pos", who: d[0], correct: d[1] });
  }

  /* ---------- TEMA 6: preposiciones y palabras de pregunta ---------- */
  var PT = [ // [expresion, prep, tipo, es]
    ["7:30", "at", "hora", "las 7:30"], ["noon", "at", "hora", "el mediodía"], ["night", "at", "hora", "la noche"], ["midnight", "at", "hora", "la medianoche"], ["6 o'clock", "at", "hora", "las 6 en punto"],
    ["Monday", "on", "dia", "el lunes"], ["Friday", "on", "dia", "el viernes"], ["Sunday", "on", "dia", "el domingo"], ["May 5th", "on", "dia", "el 5 de mayo"], ["my birthday", "on", "dia", "mi cumpleaños"],
    ["July", "in", "mes", "julio"], ["2024", "in", "mes", "2024"], ["the morning", "in", "mes", "la mañana"], ["the afternoon", "in", "mes", "la tarde"], ["summer", "in", "mes", "el verano"], ["December", "in", "mes", "diciembre"],
    ["Colombia", "in", "lug", "Colombia"], ["Bogotá", "in", "lug", "Bogotá"], ["the kitchen", "in", "lug", "la cocina"], ["the car", "in", "lug", "el carro"], ["bed", "in", "lug", "la cama"],
    ["school", "at", "lug", "la escuela"], ["home", "at", "lug", "casa"], ["the door", "at", "lug", "la puerta"], ["the bus stop", "at", "lug", "la parada"],
    ["the table", "on", "lug", "la mesa"], ["the sofa", "on", "lug", "el sofá"], ["the bus", "on", "lug", "el bus"], ["the floor", "on", "lug", "el piso"]
  ];
  var STEM = { hora: [["We eat dinner ___ ", ".", "Cenamos "], ["The class starts ___ ", ".", "La clase empieza "], ["I wake up ___ ", ".", "Me despierto "], ["The store closes ___ ", ".", "La tienda cierra "]],
    dia: [["I have English class ___ ", ".", "Tengo inglés "], ["They visit us ___ ", ".", "Ellos nos visitan "], ["The party is ___ ", ".", "La fiesta es "], ["We play soccer ___ ", ".", "Jugamos fútbol "]],
    mes: [["It is cold ___ ", ".", "Hace frío "], ["We travel ___ ", ".", "Viajamos "], ["I study ___ ", ".", "Estudio "], ["My uncle visits us ___ ", ".", "Mi tío nos visita "]],
    lug: [["My keys are ___ ", ".", "Mis llaves están "], ["She is ___ ", " now.", "Ella está "], ["My brother is ___ ", ".", "Mi hermano está "], ["The children are ___ ", ".", "Los niños están "]] };
  function expPrep(o, e, t) {
    var rule = { at: "«at» va con horas (at 7:30) y puntos exactos (at the door, at school, at home)", on: "«on» va con días y fechas (on Monday, on May 5th) y con superficies (on the table, on the wall)", in: "«in» va con meses, años, partes del día (in the morning) y lugares grandes o cerrados (in Colombia, in the kitchen)", to: "«to» es para ir hacia un lugar (go to school)" };
    return o === "to" ? "No: «to» es para movimiento (go to school). Aquí se habla de cuándo o dónde está algo." : "No: " + rule[o] + ". Con «" + e + "» no encaja.";
  }
  var WH = [["___ do you live?", "I live in Bogotá.", "Where", "¿___ vives? — Vivo en Bogotá.", "lugar"], ["___ is your birthday?", "It is in May.", "When", "¿___ es tu cumpleaños? — Es en mayo.", "tiempo"], ["___ is that man?", "He is my uncle.", "Who", "¿___ es ese hombre? — Es mi tío.", "persona"],
    ["___ do you eat for breakfast?", "I eat eggs.", "What", "¿___ comes en el desayuno? — Como huevos.", "cosa"], ["___ are you late?", "Because the bus is slow.", "Why", "¿___ llegas tarde? — Porque el bus es lento.", "razón"], ["___ does she go to school?", "By bus.", "How", "¿___ va ella a la escuela? — En bus.", "manera"],
    ["___ is your teacher?", "Mr. Lopez is my teacher.", "Who", "¿___ es tu profesor? — El Sr. López.", "persona"], ["___ is the library?", "It is near the park.", "Where", "¿___ está la biblioteca? — Cerca del parque.", "lugar"], ["___ does the class start?", "At 8:00.", "When", "¿___ empieza la clase? — A las 8:00.", "tiempo"],
    ["___ is in your bag?", "A book and a pen.", "What", "¿___ hay en tu bolsa? — Un libro y una pluma.", "cosa"], ["___ do you study English?", "Because I need it for my exam.", "Why", "¿___ estudias inglés? — Porque lo necesito para mi examen.", "razón"], ["___ do you spell your name?", "C-A-R-L-O-S.", "How", "¿___ se escribe tu nombre? — C-A-R-L-O-S.", "manera"],
    ["___ is she from?", "She is from Peru.", "Where", "¿De ___ es ella? — Es de Perú.", "lugar"], ["___ do they play soccer?", "On Saturday.", "When", "¿___ juegan fútbol? — El sábado.", "tiempo"]];
  var WHE = { What: "pregunta por una cosa", Who: "pregunta por una persona", Where: "pregunta por un lugar", When: "pregunta por el tiempo (cuándo)", Why: "pregunta por la razón (la respuesta usa «because»)", How: "pregunta por la manera (cómo)" };
  function genPrep(r) {
    var k = pick(r, ["prep", "prep", "prep", "wh", "to"]);
    if (k === "to") {
      var t = pick(r, [["go", "school", "la escuela", "to"], ["go", "the park", "el parque", "to"], ["go", "work", "el trabajo", "to"], ["go", "home", "casa", ""], ["come", "home", "casa", ""], ["go", "there", "allá", ""]]);
      var O = ["to", "in", "at", "(nada)"].map(function (o) {
        var ok = (t[3] === "" && o === "(nada)") || (t[3] === "to" && o === "to"), e;
        if (ok) e = t[3] === "" ? "Sí: con «home» y «there» no se usa preposición después de «" + t[0] + "»: " + t[0] + " " + t[1] + "." : "Sí: «to» se usa para ir hacia un lugar: go to " + t[1] + ".";
        else if (o === "(nada)") e = "No: con «" + t[1] + "» después de «" + t[0] + "» se necesita «to».";
        else if (o === "to") e = "No: con «home» o «there» no se usa «to» (error común).";
        else e = "No: «" + o + "» dice dónde está algo, no hacia dónde va. Con «" + t[0] + "» se usa «to» (o nada, con home / there).";
        return { t: o, ok: ok, es: { to: "a / hacia", in: "en", at: "en", "(nada)": "(sin palabra)" }[o], exp: e };
      });
      return mk("T6", "prep", "to|" + t[0] + "|" + t[1], "I " + t[0] + " ___ " + t[1] + " every day.", "Yo voy/vengo ___ " + t[2] + " todos los días.", O, { regla: "prep", kind: "to", correct: t[3] === "" ? "(nada)" : "to", w: t[1] });
    }
    if (k === "wh") {
      var w = pick(r, WH), ans = w[2], pool = shuf(r, ["What", "Who", "Where", "When", "Why", "How"].filter(function (x) { return x !== ans; })).slice(0, 3);
      var O2 = [ans].concat(pool).map(function (o, i) { return { t: o, ok: i === 0, es: { What: "qué", Who: "quién", Where: "dónde", When: "cuándo", Why: "por qué", How: "cómo" }[o], exp: i === 0 ? "Sí: «" + o + "» " + WHE[o] + ". La respuesta («" + w[1] + "») dice " + w[4] + "." : "No: «" + o + "» " + WHE[o] + ". La respuesta («" + w[1] + "») es de otro tipo: dice " + w[4] + "." }; });
      return mk("T6", "wh", "wh|" + w[0], w[0] + " — " + w[1], w[3], O2, { regla: "wh", correct: ans });
    }
    var p = pick(r, PT), st = pick(r, STEM[p[2]]);
    var O3 = ["in", "on", "at", "to"].map(function (o) { var ok = o === p[1]; return { t: o, ok: ok, es: { in: "en", on: "en / el", at: "en / a", to: "a / hacia" }[o], exp: ok ? "Sí: " + { at: "«at» va con horas y puntos exactos", on: "«on» va con días, fechas y superficies", in: "«in» va con meses, años, partes del día y lugares grandes o cerrados" }[o] + ": " + o + " " + p[0] + "." : expPrep(o, p[0], p[2]) }; });
    // 'to' como distractor solo con lugares; para tiempo se sustituye por una preposición distinta
    return mk("T6", "prep", "prep|" + p[0] + "|" + st[0], st[0] + p[0] + st[1].replace(/^\. $/, "."), st[2] + "___ " + p[3] + ".", O3, { regla: "prep", kind: p[2], correct: p[1], w: p[0] });
  }

  G.LEX = { PLU: PLU, V4: V4, UNC: UNC, UINC: UINC, AAN: AAN, COUNT: COUNT };
  var MAKERS = { T1: [genBe], T2: [genMM, genPlural, genArt, genCont], T3: [genPS], T4: [genPas], T5: [genPos], T6: [genPrep] };
  var BYREGLA = { be: genBe, mm: genMM, plural: genPlural, art: genArt, cont: genCont, ps: genPS, pas: genPas, pos: genPos, prep: genPrep, wh: function (r) { for (var i = 0; i < 30; i++) { var q = genPrep(r); if (q && q.regla === "wh") return q; } return null; } };
  G.make = function (tema, regla, r) {
    for (var i = 0; i < 40; i++) {
      var f = regla && BYREGLA[regla] ? BYREGLA[regla] : pick(r, MAKERS[tema] || []);
      if (!f) return null;
      var q = f(r); if (q) return q;
    }
    return null;
  };
})(typeof window !== "undefined" ? (window.Gen = {}) : (module.exports = {}));
