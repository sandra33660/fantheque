(async () => {
  const CIBLE = "__FANTHEQUE__".startsWith("http")
    ? "__FANTHEQUE__"
    : new URL("./", (document.currentScript && document.currentScript.src) || "https://sandra33660.github.io/fantheque/").href;
  if (window.__fanthequeEnCours) return;
  window.__fanthequeEnCours = true;
  const boite = document.createElement("div");
  boite.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#FCFAF7;color:#2B2627;font:15px/1.5 sans-serif;padding:24px 20px;overflow:auto;text-align:left";
  document.body.appendChild(boite);
  const ecrire = (html) => { boite.innerHTML = '<div style="font:italic 26px Georgia,serif;margin-bottom:12px">Fanthèque</div>' + html; };
  const echap = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const items = new Map();
  const ajouter = (it) => {
    const k = it.src + ":" + it.sid;
    const p = items.get(k);
    if (!p) { items.set(k, it); return true; }
    p.groupes = [...new Set([...p.groupes, ...it.groupes])];
    for (const c in it) if (p[c] == null || p[c] === "") p[c] = it[c];
    return false;
  };
  const pause = (ms) => new Promise((r) => setTimeout(r, ms));
  const page = async (u) => {
    const r = await fetch(u, { credentials: "include" });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return new DOMParser().parseFromString(await r.text(), "text/html");
  };
  const json = async (u) => {
    const r = await fetch(u, { credentials: "include", headers: { Accept: "application/json" } });
    if (!r.ok) throw new Error("HTTP " + r.status);
    return r.json();
  };
  const net = (s) => (s || "").replace(/\s+/g, " ").trim();
  const erreurs = [];
  let redirige = false;

  const ffnLire = (doc, groupe) => {
    let nouveaux = 0, vus = 0;
    doc.querySelectorAll(".z-list").forEach((z) => {
      if (z.classList.contains("mystories")) return;
      const a = z.querySelector("a.stitle") || z.querySelector('a[href*="/s/"]');
      const m = a && (a.getAttribute("href") || "").match(/\/s\/(\d+)/);
      if (!m) return;
      const au = z.querySelector('a[href*="/u/"]');
      const gris = z.querySelector(".xgray");
      const meta = gris ? net(gris.textContent) : "";
      const ind = z.querySelector(".z-indent");
      let resume = ind ? ind.textContent : "";
      if (gris) resume = resume.replace(gris.textContent, "");
      vus++;
      if (ajouter({ src: "ffn", sid: m[1], titre: z.dataset.title || net(a.textContent), auteur: au ? net(au.textContent) : "",
        fandom: z.dataset.category || "", resume: net(resume), meta, total: +z.dataset.chapters || null,
        mots: +z.dataset.wordcount || null, complete: z.dataset.statusid === "2" || /Complete/.test(meta), groupes: [groupe] })) nouveaux++;
    });
    if (vus) return nouveaux;
    const pris = new Set();
    doc.querySelectorAll('a[href*="/s/"]').forEach((a) => {
      const m = (a.getAttribute("href") || "").match(/\/s\/(\d+)/);
      const t = net(a.textContent);
      if (!m || pris.has(m[1]) || t.length < 2 || /^(»|«|chapter|chap|review)/i.test(t)) return;
      pris.add(m[1]);
      const ligne = a.closest("tr, li, .z-list") || a.parentElement;
      const au = ligne && ligne.querySelector('a[href*="/u/"]');
      if (ajouter({ src: "ffn", sid: m[1], titre: t, auteur: au ? net(au.textContent) : "",
        meta: ligne ? net(ligne.textContent).slice(0, 500) : "", groupes: [groupe] })) nouveaux++;
    });
    return nouveaux;
  };

  const ffnDetails = async (it) => {
    const doc = await page("/s/" + it.sid + "/1/");
    const top = doc.querySelector("#profile_top");
    if (!top) return;
    const t = top.querySelector("b.xcontrast_txt");
    const au = top.querySelector('a[href*="/u/"]');
    const res = top.querySelector("div.xcontrast_txt");
    const gris = top.querySelector("span.xgray");
    const cats = doc.querySelectorAll("#pre_story_links a");
    if (t) it.titre = net(t.textContent);
    if (au) it.auteur = net(au.textContent);
    if (res) it.resume = net(res.textContent);
    if (gris) it.meta = net(gris.textContent);
    if (cats.length) it.fandom = net(cats[cats.length - 1].textContent);
    it.complete = /Status:\s*Complete/.test(it.meta || "");
  };

  const ffn = async () => {
    ffnLire(document, /alert/.test(location.pathname) ? "Suivis FFnet" : "Favoris FFnet");
    for (const [chemin, groupe] of [["/favorites/story.php", "Favoris FFnet"], ["/alert/story.php", "Suivis FFnet"]]) {
      for (let p = 1; p <= 100; p++) {
        ecrire("<p>FanFiction.Net · " + groupe + " · page " + p + "…</p><p>" + items.size + " fics trouvées</p>");
        try {
          const n = ffnLire(await page(chemin + "?p=" + p), groupe);
          if (!n) break;
        } catch (e) {
          erreurs.push(groupe + " : " + e.message);
          if (e instanceof TypeError) redirige = true;
          break;
        }
        await pause(400);
      }
    }
    // Détails déjà récupérés lors d'une session précédente (gardés sur ce téléphone)
    const CLE = "fanthequeDetailsFFN";
    let cache = {};
    try { cache = JSON.parse(localStorage.getItem(CLE) || "{}"); } catch (e) {}
    const sauver = () => { try { localStorage.setItem(CLE, JSON.stringify(cache)); } catch (e) {} };
    for (const it of items.values()) if (it.src === "ffn" && cache[it.sid]) Object.assign(it, cache[it.sid]);
    const aCompleter = [...items.values()].filter((it) => it.src === "ffn" && !it.resume);
    if (!aCompleter.length) return;
    const dejaFaites = [...items.values()].filter((it) => it.src === "ffn" && it.resume).length;
    const b = "display:block;width:100%;margin:10px 0;padding:14px;border-radius:999px;font:500 13px sans-serif;letter-spacing:2px;text-transform:uppercase;";
    const oui = await new Promise((res) => {
      ecrire("<p><b>" + items.size + " fics trouvées.</b>" + (dejaFaites ? " Détails déjà récupérés pour " + dejaFaites + "." : "") +
        "</p><p>Récupérer le résumé, le fandom, le couple et les chapitres des " + aCompleter.length +
        " autres ? FanFiction limite la vitesse : environ " + Math.max(1, Math.ceil((aCompleter.length * 3) / 60)) +
        " min. Branche le téléphone et garde l'écran allumé. Tu peux arrêter quand tu veux : la suite reprendra plus tard.</p>" +
        "<button id='fq-oui' style='" + b + "border:none;background:#2B2627;color:#fff'>Oui, les détails</button>" +
        "<button id='fq-non' style='" + b + "border:1px solid #ECE5DF;background:transparent;color:#A89B96'>Non, envoyer maintenant</button>");
      boite.querySelector("#fq-oui").onclick = () => res(true);
      boite.querySelector("#fq-non").onclick = () => res(false);
    });
    if (!oui) return;
    let i = 0, stop = false, faites = 0;
    const etat = (txt) => {
      ecrire("<p>Détails des fics : " + i + " / " + aCompleter.length + "</p><p style='color:#A89B96'>" + txt + "</p>" +
        "<button id='fq-stop' style='" + b + "border:1px solid #ECE5DF;background:transparent;color:#A89B96'>Arrêter et envoyer</button>");
      boite.querySelector("#fq-stop").onclick = () => { stop = true; };
    };
    const attendre = async (secondes, txt) => {
      for (let t = secondes; t > 0 && !stop; t--) { etat(txt + " " + t + " s"); await pause(1000); }
    };
    for (const it of aCompleter) {
      if (stop) break;
      i++;
      etat("Titre, résumé, fandom, couple, chapitres…");
      let ok = false;
      for (let essai = 0; essai < 6 && !stop; essai++) {
        try { await ffnDetails(it); ok = true; break; }
        catch (e) { await attendre(e.message === "HTTP 429" ? 60 * (essai + 1) : 10, "FanFiction demande une pause, reprise dans"); }
      }
      if (!ok) { if (!stop) erreurs.push("Détails arrêtés après " + faites + " fics : relance l'outil plus tard pour continuer."); break; }
      faites++;
      cache[it.sid] = { titre: it.titre, auteur: it.auteur, resume: it.resume || " ", meta: it.meta, fandom: it.fandom, complete: it.complete };
      if (faites % 10 === 0) sauver();
      await pause(2500);
    }
    sauver();
    if (stop && i < aCompleter.length) erreurs.push("Arrêté : " + (aCompleter.length - i) + " fics sans détails, relance l'outil plus tard pour les compléter.");
  };

  const wpDepuis = (s, groupe) => ({
    src: "wp", sid: String(s.id), titre: s.title, auteur: (s.user && s.user.name) || "", resume: s.description || "",
    lien: s.url || "https://www.wattpad.com/story/" + s.id, total: s.numParts || null, complete: !!s.completed,
    tags: s.tags || [], mature: !!s.mature, groupes: [groupe],
  });
  const CHAMPS = "stories(id,title,user(name),description,completed,numParts,tags,url,mature),nextUrl,total";
  const wpParcourir = async (url, groupe) => {
    for (let p = 0; url && p < 60; p++) {
      ecrire("<p>Wattpad · " + echap(groupe) + "…</p><p>" + items.size + " histoires trouvées</p>");
      const d = await json(url);
      (d.stories || d.items || []).forEach((s) => ajouter(wpDepuis(s.story || s, groupe)));
      url = d.nextUrl || null;
      await pause(300);
    }
  };
  const wp = async () => {
    let nom = "";
    try { nom = window.wattpad.utils.currentUser().get("username"); } catch (e) {}
    if (!nom) try { const d = await json("/api/v3/users/me?fields=username"); nom = d.username || ""; } catch (e) {}
    if (!nom) nom = prompt("Ton nom de compte Wattpad ?", localStorage.getItem("fanthequeWp") || "") || "";
    nom = nom.trim();
    if (!nom) throw new Error("Nom de compte manquant");
    localStorage.setItem("fanthequeWp", nom);
    const base = "/api/v3/users/" + encodeURIComponent(nom);
    for (const [chemin, groupe] of [["/library", "Bibliothèque Wattpad"], ["/archive", "Archives Wattpad"]]) {
      try { await wpParcourir(base + chemin + "?limit=100&offset=0&fields=" + CHAMPS, groupe); }
      catch (e) { erreurs.push(groupe + " : " + e.message); }
    }
    try {
      const { lists = [] } = await json(base + "/lists?limit=100&fields=lists(id,name)");
      for (const l of lists) await wpParcourir("/api/v3/lists/" + l.id + "/stories?limit=100&offset=0&fields=" + CHAMPS, l.name);
    } catch (e) { erreurs.push("Listes : " + e.message); }
  };

  try {
    if (/^m\./.test(location.hostname) && /fanfiction\.net|fictionpress\.com/.test(location.hostname)) { redirige = true; erreurs.push("Tu es sur la version mobile du site."); }
    else if (/fanfiction\.net|fictionpress\.com/.test(location.hostname)) await ffn();
    else if (/wattpad\.com/.test(location.hostname)) await wp();
    else throw new Error("Ouvre d'abord fanfiction.net ou wattpad.com, connectée à ton compte.");
  } catch (e) { erreurs.push(e.message); }

  const liste = [...items.values()];
  const donnees = JSON.stringify({ fantheque: "import", v: 1, depuis: location.hostname, items: liste });
  let lien = "";
  try {
    const flux = new Blob([donnees]).stream().pipeThrough(new CompressionStream("gzip"));
    const oct = new Uint8Array(await new Response(flux).arrayBuffer());
    let bin = "";
    for (let i = 0; i < oct.length; i += 0x8000) bin += String.fromCharCode.apply(null, oct.subarray(i, i + 0x8000));
    lien = CIBLE + "#import=" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  } catch (e) { erreurs.push("Compression : " + e.message); }
  const parGroupe = {};
  liste.forEach((it) => it.groupes.forEach((g) => (parGroupe[g] = (parGroupe[g] || 0) + 1)));
  const bouton = "display:block;width:100%;box-sizing:border-box;margin:10px 0;padding:14px;border-radius:999px;border:none;font:500 13px sans-serif;letter-spacing:2px;text-transform:uppercase;text-align:center;text-decoration:none;";
  ecrire(
    "<p><b>" + liste.length + " fics récupérées</b></p><ul>" +
    Object.entries(parGroupe).map(([g, n]) => "<li>" + echap(g) + " : " + n + "</li>").join("") + "</ul>" +
    (erreurs.length ? "<p style='color:#C9897B'>" + erreurs.map(echap).join("<br>") + "</p>" : "") +
    (liste.length && lien ? "<a href='" + lien + "' style='" + bouton + "background:#2B2627;color:#fff'>Envoyer dans la Fanthèque</a>" : "") +
    (liste.length ? "<button id='fq-copier' style='" + bouton + "background:#F4E7E2;color:#C9897B'>Copier les données</button>" : "") +
    (redirige ? "<p>FanFiction envoie l'outil vers sa version mobile, qui n'a pas ces pages.</p><p><b>1.</b> Dans Chrome, touche <b>⋮</b> et coche <b>« Version pour ordinateur »</b>.<br><b>2.</b> Touche le bouton ci-dessous.<br><b>3.</b> Relance l'outil <b>Fantheque</b>.</p>" +
      "<a href='https://www.fanfiction.net/' style='" + bouton + "background:#2B2627;color:#fff'>Ouvrir fanfiction.net</a>" : "") +
    "<button id='fq-fermer' style='" + bouton + "background:transparent;color:#A89B96;border:1px solid #ECE5DF'>Fermer</button>"
  );
  const copier = boite.querySelector("#fq-copier");
  if (copier) copier.onclick = async () => {
    try { await navigator.clipboard.writeText(donnees); copier.textContent = "Copié ✓ — colle dans Importer"; }
    catch (e) {
      const ta = document.createElement("textarea");
      ta.value = donnees; ta.style.cssText = "width:100%;height:160px"; boite.appendChild(ta); ta.select();
      document.execCommand("copy"); copier.textContent = "Copié ✓";
    }
  };
  boite.querySelector("#fq-fermer").onclick = () => { boite.remove(); window.__fanthequeEnCours = false; };
})();
