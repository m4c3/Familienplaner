// Familienplaner Plus – Termine anlegen, bearbeiten und löschen (Oberfläche).
// Hängt sich an drei Upstream-Stellen: _header (Knopf «Termin»), _click (Knopf auswerten),
// _openEvent (Termin-Dialog um «Bearbeiten» und «Löschen» ergänzen).
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active || !P.events) return;
  const E = P.events;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- Texte ----------
  const TXT = {
    de: {
      btn: "Termin", newTitle: "Neuer Termin", editTitle: "Termin bearbeiten", title: "Titel", titlePh: "Was? z. B. Zahnarzt", when: "Wann?", more: "Ort oder Notiz",
      who: "Für wen?", cal: "Kalender", allDay: "Ganztägig", start: "Beginn", end: "Ende", location: "Ort", notes: "Notiz",
      save: "Speichern", saving: "Speichere …", cancel: "Abbrechen", edit: "Bearbeiten", del: "Löschen",
      delQ: (t) => `«${t}» wirklich löschen?`, delQSeries: (t) => `«${t}» ist ein Serientermin. Was soll gelöscht werden?`,
      delOne: "Nur diesen", delFuture: "Diesen und alle folgenden",
      scope: "Ändern für", scopeOne: "nur diesen Termin", scopeFuture: "diesen und alle folgenden",
      readOnly: "Dieser Kalender kann hier nicht bearbeitet werden.", noTargets: "Kein beschreibbarer Kalender gefunden.",
      series: "Serientermin: Person und Kalender bleiben gleich.",
      move: "Der Termin wird in den anderen Kalender verschoben (neu angelegt, alter gelöscht). Teilnehmer und Einladungen gehen dabei verloren.",
      errTitle: "Bitte einen Titel eingeben.", errDate: "Bitte ein gültiges Datum wählen.", errTime: "Bitte gültige Uhrzeiten wählen.",
      errEnd: "Das Ende muss nach dem Beginn liegen.", errSave: "Nicht gespeichert", errDel: "Nicht gelöscht",
      retryDelete: "Löschen erneut versuchen", zone: "Zeitzone der Anzeige", chooseOffset: "Zeitoffset wählen", errAmbiguous: "Diese Uhrzeit kommt zweimal vor. Bitte den Zeitoffset wählen.",
      errMoveDel: "Der Termin wurde im neuen Kalender angelegt, aber im alten nicht gelöscht",
      errConnection: "Keine Verbindung zu Home Assistant. Bitte gleich nochmals versuchen.",
      errTimeout: "Home Assistant hat nicht rechtzeitig geantwortet. Bitte im Kalender prüfen, ob die Änderung angekommen ist, bevor du es nochmals versuchst.",
      errNotSupported: "Dieser Kalender erlaubt das nicht.", errNoCalendar: "Diesen Kalender gibt es in Home Assistant nicht mehr.",
      errInvalid: "Home Assistant hat die Angaben nicht angenommen.", errUnauthorized: "Dafür fehlt die Berechtigung in Home Assistant.",
      errGone: "Den Termin gibt es so nicht mehr, vielleicht wurde er inzwischen anderswo geändert. Die Ansicht wird neu geladen.",
      errRejected: "Der Kalender hat die Änderung abgelehnt.", errUnknown: "Unbekannter Fehler.",
      errFutureHint: "Vielleicht kann dieser Kalender «alle folgenden» nicht. «Nur diesen» geht meist.", errDetail: "Meldung",
    },
    en: {
      btn: "Event", newTitle: "New event", editTitle: "Edit event", title: "Title", titlePh: "What? e.g. Dentist", when: "When?", more: "Location or note",
      who: "For whom?", cal: "Calendar", allDay: "All day", start: "Start", end: "End", location: "Location", notes: "Note",
      save: "Save", saving: "Saving …", cancel: "Cancel", edit: "Edit", del: "Delete",
      delQ: (t) => `Really delete “${t}”?`, delQSeries: (t) => `“${t}” is a recurring event. What should be deleted?`,
      delOne: "Only this one", delFuture: "This and all following",
      scope: "Change", scopeOne: "only this event", scopeFuture: "this and all following",
      readOnly: "This calendar can't be edited here.", noTargets: "No writable calendar found.",
      series: "Recurring event: person and calendar stay the same.",
      move: "The event will be moved to the other calendar (created there, deleted here). Attendees and invitations will be lost.",
      errTitle: "Please enter a title.", errDate: "Please choose a valid date.", errTime: "Please choose valid times.",
      errEnd: "The end must be after the start.", errSave: "Not saved", errDel: "Not deleted",
      retryDelete: "Retry deletion", zone: "Display time zone", chooseOffset: "Choose UTC offset", errAmbiguous: "This time occurs twice. Please choose the UTC offset.",
      errMoveDel: "The event was created in the new calendar but not deleted in the old one",
      errConnection: "No connection to Home Assistant. Please try again in a moment.",
      errTimeout: "Home Assistant did not answer in time. Please check the calendar for the change before trying again.",
      errNotSupported: "This calendar doesn't allow that.", errNoCalendar: "This calendar no longer exists in Home Assistant.",
      errInvalid: "Home Assistant did not accept the details.", errUnauthorized: "You lack the permission for this in Home Assistant.",
      errGone: "This event no longer exists as shown; it may have been changed elsewhere. Reloading the view.",
      errRejected: "The calendar rejected the change.", errUnknown: "Unknown error.",
      errFutureHint: "This calendar may not support “all following”. “Only this one” usually works.", errDetail: "Message",
    },
  };
  // Gleiche Regel wie upstream _applyLang: «sprache» aus der Konfiguration, sonst Sprache von Home Assistant
  const lang = (card) => {
    const want = String(card._config?.sprache || "auto").toLowerCase();
    const ha = String(card._hass?.locale?.language || card._hass?.language || globalThis.navigator?.language || "de").toLowerCase();
    return want === "de" || want === "en" ? want : ha.startsWith("de") ? "de" : "en";
  };
  const T = (card) => TXT[lang(card)];
  // «Nicht gespeichert: Der Kalender hat … abgelehnt.» + Meldung der Integration in der nächsten Zeile
  const errText = (t, prefix, err, future = false) => {
    const info = E.errorInfo(err);
    let msg = `${prefix}: ${t[info.key]}`;
    if (future && (info.key === "errRejected" || info.key === "errNotSupported" || info.key === "errUnknown")) msg += ` ${t.errFutureHint}`;
    if (info.detail) msg += `\n${t.errDetail}: ${info.detail}`;
    return { msg, refresh: info.refresh };
  };

  // ---------- Stil (einmal pro Karte in den Shadow-Root) ----------
  const STYLE = `
  .dlg:has(> .fpp-form) { width:min(600px, calc(100vw - 32px)); }
  .fpp-form { display:flex; flex-direction:column; gap:12px; }
  .fpp-f { display:flex; flex-direction:column; gap:6px; font-size:14px; font-weight:600; color:var(--ink2); min-width:0; }
  .fpp-form input, .fpp-form select, .fpp-form textarea { box-sizing:border-box; max-width:100%; min-width:0; }
  /* kompakter als upstream (18px / 12px 14px), aber mindestens 44px hoch und 16px Schrift (kein Zoom auf iOS) */
  .dlg-b.fpp-form input:not([type=checkbox]), .dlg-b.fpp-form select, .dlg-b.fpp-form textarea { font-size:16px; padding:9px 12px; min-height:44px; font-weight:400; }
  .dlg-b.fpp-form select { width:100%; font:inherit; font-size:16px; border-radius:12px; border:1.5px solid var(--line); background:var(--bg); color:var(--ink); }
  .fpp-notes:empty, .fpp-form .flash:empty, .fpp-delq .flash:empty { display:none; }
  .fpp-who { display:flex; flex-wrap:wrap; gap:6px; }
  .fpp-who button { display:inline-flex; align-items:center; gap:6px; min-height:40px; padding:6px 12px; border-radius:999px; background:var(--soft); color:var(--ink); font-weight:700; font-size:15px; }
  .fpp-who button::before { content:""; width:10px; height:10px; border-radius:50%; background:var(--c); }
  .fpp-who button.on { background:color-mix(in srgb, var(--c) 30%, var(--paper)); box-shadow:0 0 0 2px var(--c); }
  .fpp-whenhead { display:flex; align-items:center; justify-content:space-between; gap:10px; font-size:14px; font-weight:600; color:var(--ink2); margin-bottom:-4px; }
  .fpp-whenhead .chk { padding:4px 10px; font-weight:600; color:var(--ink); }
  .fpp-when { display:grid; grid-template-columns:auto minmax(0,1.4fr) minmax(0,1fr); gap:8px 10px; align-items:center; }
  .fpp-when > span { font-size:14px; font-weight:600; color:var(--ink2); }
  .fpp-form.allday .fpp-tm { display:none; }
  .fpp-form.allday .fpp-when { grid-template-columns:auto minmax(0,1fr); }
  .fpp-extra { display:none; }
  .fpp-form.more .fpp-extra { display:flex; }
  .fpp-form.more .fpp-morebtn { display:none; }
  .fpp-morebtn { align-self:flex-start; padding:8px 4px; font-size:15px; font-weight:600; color:var(--ink2); background:none; }
  .fpp-note { margin:0; font-size:13px; color:var(--ink3); }
  .fpp-form .flash, .fpp-delq .flash { color:#b0413e; font-weight:600; white-space:pre-line; }
  .fpp-scope { display:flex; flex-wrap:wrap; align-items:center; gap:6px 14px; font-size:14px; font-weight:600; color:var(--ink2); }
  .fpp-scope .chk { padding:4px 10px; font-weight:600; color:var(--ink); }
  .dlg-f.fpp-delf { flex-wrap:wrap; }
  .dlg-f.fpp-foot { position:sticky; bottom:0; background:var(--paper); z-index:1; }
  .fpp-ro { flex:1; font-size:13px; color:var(--ink3); }
  @media (max-width: 520px) { .fpp-when { grid-template-columns:1fr 1fr; } .fpp-when > span { grid-column:1 / -1; margin-bottom:-4px; } .fpp-form.allday .fpp-when { grid-template-columns:1fr; } }
  `;
  const ensureStyle = (card) => {
    const root = card.shadowRoot;
    if (!root || root.getElementById?.("fpp-style")) return;
    const st = document.createElement("style");
    st.id = "fpp-style";
    st.textContent = STYLE;
    root.appendChild(st);
  };

  // ---------- Knopf in der Kopfzeile ----------
  // Steht vor dem Upstream-Knopf «Essen». Fehlt dieser Anker, wird nichts eingefügt (Test prüft den Anker).
  const HEADER_ANCHOR = '<button class="homebtn" data-act="essen"';
  const injectHeaderButton = (html, label) => {
    const i = html.indexOf(HEADER_ANCHOR);
    if (i < 0) return html;
    const btn = `<button class="homebtn" data-act="fpp-new" title="${esc(label)}"><ha-icon icon="mdi:calendar-plus"></ha-icon><span>${esc(label)}</span></button>\n            `;
    return html.slice(0, i) + btn + html.slice(i);
  };

  P.patch("_header", (orig) => function (...args) {
    const html = orig.apply(this, args);
    try {
      if (!E.targets(this).length) return html;
      ensureStyle(this);
      return injectHeaderButton(html, T(this).btn);
    } catch (err) { console.warn("Familienplaner Plus: Kopfzeile", err); return html; }
  });

  P.patch("_click", (orig) => function (e) {
    if (this._fppBusy) return;
    const el = e?.target?.closest?.("[data-act]");
    if (el && el.dataset.act === "fpp-new" && !this._lpFired && !this._swiped) {
      const day = this._view === "tag" ? this._anchor : null;
      return openForm(this, null, null, day);
    }
    return orig.call(this, e);
  });

  const sameName = (a, b) => String(a).trim().toLocaleLowerCase() === String(b).trim().toLocaleLowerCase();

  // ---------- Bestehender Termin: Bearbeiten / Löschen ----------
  P.patch("_openEvent", (orig) => function (e, key) {
    if (this._fppBusy) return;
    orig.call(this, e, key);
    // «Mama · Mama»: heisst der Kalender wie die Person, nur den Namen zeigen
    try {
      const c = this._config, who = key === "familie" ? c.familie : c.personen[+String(key).slice(1)];
      const calName = this._hass.states[e.cal]?.attributes?.friendly_name || e.cal;
      const row = this.shadowRoot.querySelector('#modal .dlg-b ha-icon[icon="mdi:calendar-account"]')?.parentElement;
      if (row && who?.name && sameName(who.name, calName)) row.lastChild.textContent = who.name;
    } catch (err) { /* Anzeige wie upstream */ }
    try {
      const t = T(this), perm = E.permissions(this._hass, e);
      const foot = this.shadowRoot.querySelector("#modal .dlg-f");
      if (!foot) return;
      // Die Basis zeigt im Fuss nur Abstand und «Schliessen»; davor kommen Hinweis oder Knöpfe
      const sp = foot.querySelector(".sp");
      if (!perm.edit && !perm.del) {
        const ro = `<span class="fpp-ro">${esc(t.readOnly)}</span>`;
        if (sp) sp.outerHTML = ro; else foot.insertAdjacentHTML("afterbegin", ro);
        return;
      }
      const btns = `${perm.del ? `<button class="btn ghost" data-m="fpp-del"><ha-icon icon="mdi:delete-outline"></ha-icon>${esc(t.del)}</button>` : ""}${perm.edit ? `<button class="btn ghost" data-m="fpp-edit"><ha-icon icon="mdi:pencil"></ha-icon>${esc(t.edit)}</button>` : ""}${sp ? "" : `<span class="sp"></span>`}`;
      foot.insertAdjacentHTML("afterbegin", btns);
      this._mh = { ...(this._mh || {}), "fpp-edit": () => openForm(this, e, key), "fpp-del": () => confirmDelete(this, e) };
    } catch (err) { console.warn("Familienplaner Plus: Termin-Dialog", err); }
  });

  // ---------- Formular ----------
  // opts: { key, at } – vorausgewählte Person/Familie und Uhrzeit (Antippen einer freien Stelle)
  P.patch("_modal", (orig) => function (...args) {
    if (this._fppBusy) return;
    return orig.apply(this, args);
  });
  P.patch("_modalClick", (orig) => function (...args) {
    if (this._fppBusy) return;
    return orig.apply(this, args);
  });
  function openForm(card, orig, origKey, day, opts = {}) {
    const t = T(card);
    if (card._fppBusy) return;
    const targets = E.targets(card);
    let lastTarget;
    try { lastTarget = localStorage.getItem("fpp-last"); } catch {}
    const perm = orig ? E.permissions(card._hass, orig) : null;
    // Beim Bearbeiten: Ziel = bisheriger Kalender, auch wenn er nicht in targets steht (kein CREATE-Recht)
    let key = orig ? origKey : (targets.find((x) => x.key === opts.key) || targets.find((x) => x.key === lastTarget) || targets[0])?.key;
    let cal = orig ? orig.cal : null;
    if (!orig && !targets.length) { card._modal(`<div class="dlg-b"><p class="q">${esc(t.noTargets)}</p></div><div class="dlg-f"><span class="sp"></span><button class="btn" data-m="close">OK</button></div>`); return; }
    const f = orig ? E.fromEvent(orig) : E.defaults(new Date(), day, opts.at);
    // Bei Serienterminen oder ohne Lösch-Recht bleibt der Termin in seinem Kalender
    const fixed = !!orig && !perm.move;
    const who = (k) => {
      const c = card._config;
      return k === "familie" ? c.familie : c.personen[+String(k).slice(1)];
    };
    const calsFor = (k) => {
      const tg = targets.find((x) => x.key === k);
      const list = tg ? [...tg.cals] : [];
      if (orig && k === origKey && !list.some((c) => c.id === orig.cal)) list.unshift({ id: orig.cal, name: card._hass.states[orig.cal]?.attributes?.friendly_name || orig.cal });
      return list;
    };
    const whoList = fixed ? [{ key: origKey, name: who(origKey)?.name || "", farbe: who(origKey)?.farbe }] : [...targets];
    if (orig && !whoList.some((x) => x.key === origKey)) whoList.unshift({ key: origKey, name: who(origKey)?.name || "", farbe: who(origKey)?.farbe });
    if (!cal) cal = calsFor(key)[0]?.id;

    const calOptions = () => {
      const list = fixed ? calsFor(key).filter((c) => c.id === orig.cal) : calsFor(key);
      return list.map((c) => `<option value="${esc(c.id)}" ${c.id === cal ? "selected" : ""}>${esc(c.name)}</option>`).join("");
    };
    const notes = () => [
      orig?.rid ? `<p class="fpp-note">${esc(t.series)}</p>` : "",
      orig && cal !== orig.cal ? `<p class="fpp-note">${esc(t.move)}</p>` : "",
    ].join("");
    const color = () => who(key)?.farbe || "var(--ink2)";

    ensureStyle(card);
    card._modal(`
      <div class="dlg-h" style="--c:${esc(color())}"><span class="bar"></span><h2>${esc(orig ? t.editTitle : t.newTitle)}</h2></div>
      <div class="dlg-b fpp-form ${f.allDay ? "allday" : ""} ${f.location || f.description ? "more" : ""}">
        <input id="fpp-title" type="text" maxlength="200" autofocus aria-label="${esc(t.title)}" placeholder="${esc(t.titlePh)}" value="${esc(f.title)}">
        <div class="fpp-f">${esc(t.who)}<div class="fpp-who">${whoList.map((x) => `<button type="button" data-m="fpp-who" data-k="${esc(x.key)}" class="${x.key === key ? "on" : ""}" style="--c:${esc(x.farbe || "var(--ink2)")}">${esc(x.name)}</button>`).join("")}</div></div>
        <label class="fpp-f fpp-calrow">${esc(t.cal)}<select id="fpp-cal">${calOptions()}</select></label>
        <div class="fpp-whenhead"><span>${esc(t.when)}</span><label class="chk"><input id="fpp-allday" type="checkbox" ${f.allDay ? "checked" : ""}><span>${esc(t.allDay)}</span></label></div>
        <div class="fpp-when">
          <span>${esc(t.start)}</span><input id="fpp-d1" type="date" aria-label="${esc(t.start)}" value="${esc(f.date)}"><input id="fpp-t1" class="fpp-tm" type="time" aria-label="${esc(t.start)}" value="${esc(f.from)}">
          <span>${esc(t.end)}</span><input id="fpp-d2" type="date" aria-label="${esc(t.end)}" value="${esc(f.dateEnd)}"><input id="fpp-t2" class="fpp-tm" type="time" aria-label="${esc(t.end)}" value="${esc(f.to)}">
        </div>
        <p class="fpp-note fpp-tm">${esc(t.zone)}: ${esc(Intl.DateTimeFormat().resolvedOptions().timeZone || "")}</p>
        <label class="fpp-f fpp-tm" id="fpp-offset1" hidden style="display:none">${esc(t.start)} – ${esc(t.chooseOffset)}<select id="fpp-choice1"></select></label>
        <label class="fpp-f fpp-tm" id="fpp-offset2" hidden style="display:none">${esc(t.end)} – ${esc(t.chooseOffset)}<select id="fpp-choice2"></select></label>
        <button type="button" class="fpp-morebtn" data-m="fpp-more">＋ ${esc(t.more)}</button>
        <label class="fpp-f fpp-extra">${esc(t.location)}<input id="fpp-loc" type="text" maxlength="200" value="${esc(f.location)}"></label>
        <label class="fpp-f fpp-extra">${esc(t.notes)}<textarea id="fpp-desc" rows="2">${esc(f.description)}</textarea></label>
        ${orig?.rid ? `<div class="fpp-scope" role="radiogroup" aria-label="${esc(t.scope)}"><span>${esc(t.scope)}</span><label class="chk"><input type="radio" name="fpp-scope" id="fpp-scope1" value="one" checked><span>${esc(t.scopeOne)}</span></label><label class="chk"><input type="radio" name="fpp-scope" id="fpp-scope2" value="future"><span>${esc(t.scopeFuture)}</span></label></div>` : ""}
        <div class="fpp-notes">${notes()}</div>
        <div class="flash" role="alert"></div>
      </div>
      <div class="dlg-f fpp-foot"><span class="sp"></span><button class="btn ghost" data-m="close">${esc(t.cancel)}</button><button class="btn" data-m="fpp-save">${esc(t.save)}</button></div>`);

    const m = card.shadowRoot.querySelector("#modal");
    const $ = (id) => m.querySelector("#" + id);
    const form = m.querySelector(".fpp-form");
    const calRow = m.querySelector(".fpp-calrow");
    const sync = () => {
      calRow.style.display = $("fpp-cal").options.length > 1 ? "" : "none";
      m.querySelector(".fpp-notes").innerHTML = notes();
      m.querySelector(".dlg-h").style.setProperty("--c", color());
    };
    sync();
    $("fpp-allday").addEventListener("change", (ev) => form.classList.toggle("allday", ev.target.checked));
    $("fpp-cal").addEventListener("change", (ev) => { cal = ev.target.value; sync(); });
    // Beginn verschoben → Ende mitverschieben (gleiche Dauer)
    const prevStart = () => [$("fpp-d1").value, $("fpp-t1").value];
    let last = prevStart();
    const shift = () => {
      const [d0, t0] = last, [d1, t1] = prevStart();
      const allDay = $("fpp-allday").checked;
      const toMs = (d, tm) => new Date(`${d}T${allDay ? "00:00" : tm || "00:00"}:00${allDay ? "Z" : ""}`).getTime();
      const delta = toMs(d1, t1) - toMs(d0, t0);
      if (!isNaN(delta) && delta) {
        const end = new Date(toMs($("fpp-d2").value, $("fpp-t2").value) + delta);
        if (!isNaN(end)) { $("fpp-d2").value = allDay ? end.toISOString().slice(0, 10) : E.ymd(end); if (!allDay) $("fpp-t2").value = `${String(end.getHours()).padStart(2, "0")}:${String(end.getMinutes()).padStart(2, "0")}`; }
      }
      last = prevStart();
    };
    $("fpp-d1").addEventListener("change", shift);
    $("fpp-t1").addEventListener("change", shift);
    function syncOffsets(initial = false) {
      for (const n of [1, 2]) {
        const select = $("fpp-choice" + n), row = $("fpp-offset" + n);
        const previous = initial && orig && !orig.allDay ? E.isoLocal(n === 1 ? orig.start : orig.end) : select.value;
        const candidates = $("fpp-allday").checked ? [] : E.timeCandidates($("fpp-d" + n).value, $("fpp-t" + n).value);
        const ambiguous = candidates.length > 1;
        row.hidden = !ambiguous;
        row.style.display = ambiguous ? "flex" : "none";
        select.innerHTML = '<option value="">' + esc(t.chooseOffset) + '</option>' + (ambiguous ? candidates.map(x => {
          const value = E.isoLocal(x);
          return '<option value="' + esc(value) + '">' + esc("UTC" + value.slice(-6)) + '</option>';
        }).join("") : "");
        if (ambiguous && candidates.some(x => E.isoLocal(x) === previous)) select.value = previous;
      }
    }
    for (const id of ["fpp-d1", "fpp-d2", "fpp-t1", "fpp-t2", "fpp-allday"]) $(id).addEventListener("change", () => syncOffsets());
    syncOffsets(true);

    const flash = (msg) => { const el = m.querySelector(".flash"); if (el) el.textContent = msg; };
    card._mh = {
      "fpp-more": () => { form.classList.add("more"); $("fpp-loc").focus(); },
      "fpp-who": (el) => {
        if (fixed) return;
        key = el.dataset.k;
        m.querySelectorAll(".fpp-who button").forEach((b) => b.classList.toggle("on", b.dataset.k === key));
        const list = calsFor(key);
        cal = (orig && list.some((c) => c.id === orig.cal) ? orig.cal : list[0]?.id) || null;
        $("fpp-cal").innerHTML = calOptions();
        sync();
      },
      "fpp-save": async (el) => {
        if (card._fppBusy || el.disabled) return;
        syncOffsets();
        const vals = {
          title: $("fpp-title").value, allDay: $("fpp-allday").checked,
          date: $("fpp-d1").value, dateEnd: $("fpp-d2").value, from: $("fpp-t1").value, to: $("fpp-t2").value,
          fromChoice: $("fpp-choice1").value, toChoice: $("fpp-choice2").value,
          location: $("fpp-loc").value, description: $("fpp-desc").value,
        };
        const r = E.buildEvent(vals, !!orig && orig.cal === cal);
        if (r.error) return flash(t[r.error]);
        if (!cal) return flash(t.noTargets);
        const moving = !!orig && orig.cal !== cal;
        if (!E.can(card._hass, cal, orig && !moving ? E.FEAT.UPDATE : E.FEAT.CREATE) || (moving && !E.permissions(card._hass, orig).move)) return flash(t.readOnly);
        if (moving && !globalThis.confirm(t.move)) return;
        const target = cal;
        card._fppBusy = true;
        const controls = [...m.querySelectorAll("button,input,select,textarea")].filter(x => !x.disabled);
        controls.forEach(x => { x.disabled = true; });
        el.textContent = t.saving;
        const future = !!orig?.rid && !moving && !!$("fpp-scope2")?.checked;
        const ops = E.planSave(orig, target, r.event, future);
        let done = 0;
        try {
          for (const op of ops) { await card._hass.callWS(op); done++; }
        } catch (err) {
          // Nach halbem Verschieben (neu angelegt, alt nicht gelöscht) nicht nochmals speichern lassen: sonst Duplikat
          if (!done) { el.textContent = t.save; }
          const x = errText(t, done && ops.length > 1 ? t.errMoveDel : t.errSave, err, future);
          flash(x.msg);
          if (x.refresh) refresh(card, [target, orig?.cal]);
          if (!done) return;
        } finally {
          card._fppBusy = false;
          controls.forEach(x => { x.disabled = false; });
        }
        if (!orig) try { localStorage.setItem("fpp-last", key); } catch (e2) {}
        refresh(card, [target, orig?.cal]);
        if (done === ops.length) card._modal("");
        else {
          controls.forEach(x => { x.disabled = true; });
          const close = m.querySelector("button[data-m=close]");
          if (close) close.disabled = false;
          el.disabled = false; el.textContent = t.retryDelete;
          card._mh["fpp-save"] = async () => {
            if (card._fppBusy) return;
            card._fppBusy = true; el.disabled = true;
            try { await card._hass.callWS(ops[1]); }
            catch (err) { flash(errText(t, t.errMoveDel, err).msg); return; }
            finally { card._fppBusy = false; el.disabled = false; }
            refresh(card, [target, orig.cal]); card._modal("");
          };
        }
      },
    };
  }

  function confirmDelete(card, e) {
    const t = T(card);
    const run = (future) => async (el) => {
      if (card._fppBusy) return;
      const f = card.shadowRoot.querySelector("#modal .flash");
      if (!E.permissions(card._hass, e).del) { if (f) f.textContent = t.readOnly; return; }
      const btns = [...card.shadowRoot.querySelectorAll("#modal .dlg-f button")];
      card._fppBusy = true; btns.forEach((b) => { b.disabled = true; });
      try {
        for (const op of E.planDelete(e, future)) await card._hass.callWS(op);
      } catch (err) {
        const x = errText(t, t.errDel, err, future);
        if (f) f.textContent = x.msg;
        if (x.refresh) refresh(card, [e.cal]);
        return;
      } finally { card._fppBusy = false; btns.forEach((b) => { b.disabled = false; }); }
      refresh(card, [e.cal]);
      card._modal("");
    };
    card._mh = { ok: run(false), "fpp-delfuture": run(true) };
    const buttons = e.rid
      ? `<button class="btn ghost" data-m="fpp-delfuture">${esc(t.delFuture)}</button><button class="btn" data-m="ok">${esc(t.delOne)}</button>`
      : `<button class="btn" data-m="ok">${esc(t.del)}</button>`;
    card._modal(`<div class="dlg-b fpp-delq"><p class="q">${esc(e.rid ? t.delQSeries(e.title) : t.delQ(e.title))}</p><div class="flash" role="alert"></div></div>
      <div class="dlg-f fpp-delf"><span class="sp"></span><button class="btn ghost" data-m="close">${esc(t.cancel)}</button>${buttons}</div>`);
  }

  function refresh(card, cals) {
    [...new Set(cals.filter(Boolean))].forEach((id) => card._calInvalidate(id));
    card._refreshCalendars(true);
  }

  P.ui = { injectHeaderButton, HEADER_ANCHOR, lang, TXT, openForm };
})();
