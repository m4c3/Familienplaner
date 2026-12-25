// Familienplaner Plus – Bring!-Details bearbeiten, ohne den Artikel abzuhaken.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active || !P.ui) return;

  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  // Home Assistant TodoListEntityFeature: create, update, description.
  const CREATE = 1, UPDATE = 4, DESCRIPTION = 64;
  const can = (card, id, features) => (card._hass?.states[id]?.attributes?.supported_features & features) === features;

  const TXT = {
    de: {
      shopping: "Einkauf", add: "Artikel hinzufügen", empty: "Die Liste ist leer.",
      edit: "Details bearbeiten", done: "Abhaken", name: "Artikel", namePh: "z. B. Milch",
      details: "Details (optional)", detailsPh: "z. B. 2 Liter, fettarm", save: "Speichern",
      cancel: "Abbrechen", finish: "Fertig", addButton: "Hinzufügen",
      quantities: "Stückzahl", history: "Schon gekauft", suggested: "Passende Details",
      added: "Artikel hinzugefügt.", required: "Bitte einen Artikelnamen eingeben.",
      failed: "Nicht gespeichert. Bitte erneut versuchen.", unsupported: "Diese Liste unterstützt die Änderung nicht mehr.",
    },
    en: {
      shopping: "Shopping", add: "Add item", empty: "The list is empty.",
      edit: "Edit details", done: "Check off", name: "Item", namePh: "e.g. milk",
      details: "Details (optional)", detailsPh: "e.g. 2 litres, low fat", save: "Save",
      cancel: "Cancel", finish: "Done", addButton: "Add",
      quantities: "Quantity", history: "Bought before", suggested: "Suggested details",
      added: "Item added.", required: "Please enter an item name.",
      failed: "Not saved. Please try again.", unsupported: "This list no longer supports this change.",
    },
  };
  const T = (card) => TXT[P.ui.lang(card)];

  // Eigene Beispiele (kein Bring!-Katalog). Deutsch/Englisch, inklusive häufiger
  // Synonyme. Die Details bleiben frei editierbar, auch für unbekannte Produkte.
  const PRESETS = [
    [["Milch", "Kuhmilch"], ["milk", "cow's milk"], ["1 l", "2 l", "1 l, 1,5 % Fett", "1 l, 3,5 % Fett", "laktosefrei"], ["1 l", "2 l", "1 l, semi-skimmed", "1 l, whole", "lactose-free"]],
    [["Vollmilch"], ["whole milk"], ["1 l", "2 l", "Bio", "laktosefrei"], ["1 l", "2 l", "organic", "lactose-free"]],
    [["Hafermilch", "Haferdrink", "Sojamilch", "Sojadrink", "Mandeldrink", "Mandelmilch"], ["oat milk", "oat drink", "soy milk", "soya milk", "almond milk"], ["1 l", "2 l", "ungesüsst", "Barista"], ["1 l", "2 l", "unsweetened", "barista"]],
    [["Butter"], ["butter"], ["250 g", "500 g", "gesalzen", "ungesalzen"], ["250 g", "500 g", "salted", "unsalted"]],
    [["Joghurt", "Jogurt", "Naturjoghurt"], ["yoghurt", "yogurt", "plain yogurt"], ["150 g", "500 g", "Natur", "griechisch"], ["150 g", "500 g", "plain", "Greek style"]],
    [["Quark", "Topfen"], ["quark"], ["250 g", "500 g", "Magerquark", "20 % Fett"], ["250 g", "500 g", "low-fat", "20% fat"]],
    [["Sahne", "Rahm", "Schlagobers", "Schlagsahne"], ["cream", "whipping cream"], ["200 ml", "500 ml", "zum Kochen", "zum Schlagen"], ["200 ml", "500 ml", "cooking cream", "whipping cream"]],
    [["Käse", "Kaese"], ["cheese"], ["200 g", "am Stück", "in Scheiben", "gerieben"], ["200 g", "block", "sliced", "grated"]],
    [["Eier", "Ei"], ["eggs", "egg"], ["6 Stück", "10 Stück", "Grösse M", "Grösse L", "Bio"], ["6 eggs", "10 eggs", "size M", "size L", "organic"]],
    [["Mehl", "Weizenmehl"], ["flour", "wheat flour"], ["1 kg", "1 kg, Type 405", "1 kg, Type 550", "Vollkorn"], ["1 kg", "1 kg, plain", "1 kg, bread flour", "wholemeal"]],
    [["Zucker"], ["sugar"], ["500 g", "1 kg", "braun", "Puderzucker"], ["500 g", "1 kg", "brown", "icing sugar"]],
    [["Reis"], ["rice"], ["500 g", "1 kg", "Basmati", "Jasmin", "Risotto"], ["500 g", "1 kg", "basmati", "jasmine", "risotto"]],
    [["Nudeln", "Pasta", "Teigwaren"], ["pasta", "noodles"], ["500 g", "1 kg", "Spaghetti", "Penne", "Vollkorn"], ["500 g", "1 kg", "spaghetti", "penne", "wholewheat"]],
    [["Brot"], ["bread"], ["500 g", "1 Laib", "geschnitten", "Roggen", "Vollkorn"], ["500 g", "1 loaf", "sliced", "rye", "wholemeal"]],
    [["Brötchen", "Broetchen", "Semmeln", "Weggli", "Semmel"], ["bread rolls", "rolls", "buns"], ["4 Stück", "6 Stück", "10 Stück", "Vollkorn"], ["4 rolls", "6 rolls", "10 rolls", "wholemeal"]],
    [["Kartoffeln", "Erdäpfel"], ["potatoes", "potato"], ["1 kg", "2 kg", "festkochend", "mehligkochend"], ["1 kg", "2 kg", "waxy", "floury"]],
    [["Äpfel", "Apfel", "Birnen", "Birne", "Orangen", "Orange", "Mandarinen"], ["apples", "apple", "pears", "pear", "oranges", "orange", "mandarins"], ["2 Stück", "4 Stück", "1 kg", "Bio"], ["2 pcs", "4 pcs", "1 kg", "organic"]],
    [["Bananen", "Banane"], ["bananas", "banana"], ["3 Stück", "5 Stück", "1 kg", "noch grün"], ["3 pcs", "5 pcs", "1 kg", "still green"]],
    [["Tomaten", "Tomate", "Paradeiser"], ["tomatoes", "tomato"], ["500 g", "1 kg", "Cherrytomaten", "Rispen"], ["500 g", "1 kg", "cherry tomatoes", "on the vine"]],
    [["Zwiebeln", "Zwiebel"], ["onions", "onion"], ["500 g", "1 kg", "rot", "gelb"], ["500 g", "1 kg", "red", "yellow"]],
    [["Karotten", "Karotte", "Möhren", "Rüebli"], ["carrots", "carrot"], ["500 g", "1 kg", "mit Grün", "Bio"], ["500 g", "1 kg", "with tops", "organic"]],
    [["Gurke", "Gurken"], ["cucumber", "cucumbers"], ["1 Stück", "2 Stück", "Mini"], ["1 pc", "2 pcs", "mini"]],
    [["Paprika", "Peperoni"], ["bell peppers", "bell pepper"], ["2 Stück", "3 Stück", "rot", "gelb", "bunt"], ["2 pcs", "3 pcs", "red", "yellow", "mixed"]],
    [["Hackfleisch", "Faschiertes", "Hack"], ["minced meat", "ground meat", "mince"], ["250 g", "500 g", "500 g, Rind", "gemischt"], ["250 g", "500 g", "500 g, beef", "mixed"]],
    [["Hähnchenbrust", "Pouletbrust", "Hühnerbrust"], ["chicken breast"], ["250 g", "500 g", "1 kg", "Filet"], ["250 g", "500 g", "1 kg", "fillets"]],
    [["Kaffee"], ["coffee"], ["250 g", "500 g", "1 kg, Bohnen", "gemahlen", "entkoffeiniert"], ["250 g", "500 g", "1 kg, beans", "ground", "decaf"]],
    [["Tee"], ["tea"], ["Schwarztee", "Grüntee", "Kräutertee", "Früchtetee"], ["black tea", "green tea", "herbal tea", "fruit tea"]],
    [["Wasser", "Mineralwasser"], ["water", "mineral water"], ["6 × 1,5 l", "1 l, still", "1 l, sprudelnd"], ["6 × 1.5 l", "1 l, still", "1 l, sparkling"]],
    [["Saft", "Fruchtsaft"], ["juice", "fruit juice"], ["1 l", "2 l", "Apfel", "Orange"], ["1 l", "2 l", "apple", "orange"]],
    [["Olivenöl", "Olivenoel"], ["olive oil"], ["500 ml", "1 l", "nativ extra"], ["500 ml", "1 l", "extra virgin"]],
    [["Öl", "Speiseöl", "Oel"], ["oil", "cooking oil"], ["500 ml", "1 l", "Raps", "Sonnenblume"], ["500 ml", "1 l", "rapeseed", "sunflower"]],
    [["Toilettenpapier", "Klopapier", "WC-Papier"], ["toilet paper", "toilet roll"], ["8 Rollen", "12 Rollen", "3-lagig", "4-lagig"], ["8 rolls", "12 rolls", "3-ply", "4-ply"]],
    [["Küchenrolle", "Küchenpapier", "Haushaltspapier"], ["paper towels", "kitchen roll"], ["2 Rollen", "4 Rollen", "3-lagig"], ["2 rolls", "4 rolls", "3-ply"]],
    [["Spülmaschinentabs", "Geschirrspültabs"], ["dishwasher tablets", "dishwasher tabs"], ["30 Stück", "50 Stück", "All-in-one"], ["30 tablets", "50 tablets", "all-in-one"]],
    [["Waschmittel"], ["laundry detergent", "detergent"], ["Color", "Vollwaschmittel", "flüssig", "Pulver"], ["colours", "whites", "liquid", "powder"]],
    [["Müllbeutel", "Mülltüten", "Abfallsäcke"], ["bin bags", "trash bags"], ["10 l", "20 l", "35 l", "60 l"], ["10 l", "20 l", "35 l", "60 l"]],
    [["Schrauben", "Schraube"], ["screws", "screw"], ["M4", "M5", "M6", "Edelstahl"], ["M4", "M5", "M6", "stainless steel"]],
    [["Batterien", "Batterie"], ["batteries", "battery"], ["AA", "AAA", "CR2032", "9 V"], ["AA", "AAA", "CR2032", "9 V"]],
  ];
  const key = (v) => String(v ?? "").normalize("NFKC").trim().replace(/\s+/g, " ").toLowerCase();
  const presetsByName = new Map(PRESETS.flatMap(([de, en, valsDe, valsEn]) =>
    [...de, ...en].map((name) => [key(name), { de: valsDe, en: valsEn }])));

  const PIECE_QUANTITIES = { de: ["1 Stück", "2 Stück", "3 Stück"], en: ["1 pc", "2 pcs", "3 pcs"] };

  function suggestions(card, id, name) {
    const search = key(name);
    if (!search) return { quantities: [], history: [], suggested: [] };
    const lang = P.ui.lang(card);
    const seen = new Set();
    function unique(values, max) {
      const result = [];
      for (const raw of values) {
        const value = typeof raw === "string" ? raw.trim() : "";
        if (!value || seen.has(key(value))) continue;
        seen.add(key(value));
        result.push(value);
        if (result.length >= max) break;
      }
      return result;
    }
    // Stückzahlen stehen unabhängig vom Artikel immer zur Verfügung.
    // Historie und Artikelvorschläge werden dagegen dedupliziert.
    const quantities = unique(PIECE_QUANTITIES[lang], 3);
    // HA liefert bei Bring! auch die zuletzt abgehakten Artikel. Nur die aktive
    // Einkaufsliste verwenden – keine zusätzlichen API-Aufrufe oder Speicherung.
    const history = unique((card._todos[id] || [])
      .filter((i) => i.status === "completed" && key(i.summary) === search)
      .map((i) => i.description), 5);
    const suggested = unique(presetsByName.get(search)?.[lang] || [], 5);
    return { quantities, history, suggested };
  }
  P.shoppingDetails = { suggestions };

  const STYLE = `
    .shop .fpp-shop-row { display:flex; align-items:stretch; border-bottom:1px solid var(--soft); }
    .shop .items .fpp-shop-row button { border-bottom:0; min-height:44px; }
    .shop .fpp-shop-row [data-act="shopdone"] { width:44px; flex:none; justify-content:center; padding:0; }
    .shop .fpp-shop-row [data-act="fpp-shop-edit"] { flex:1; min-width:0; text-align:left; gap:8px; padding:6px 2px; }
    .shop .fpp-shop-row .tt, .shop .fpp-shop-row .sub { min-width:0; overflow-wrap:anywhere; }
    .shop .fpp-shop-row .sub { text-align:right; }
    .shop .fpp-shop-row .shop-pencil { flex:none; color:var(--ink3); --mdc-icon-size:17px; margin-left:auto; }
    .shop .fpp-shop-row .sub + .shop-pencil { margin-left:0; }
    .shop .fpp-shop-row button:focus-visible { outline:2px solid var(--ink2); outline-offset:-2px; border-radius:8px; }
    @media (hover:hover) { .shop .fpp-shop-row button:hover { background:var(--soft); border-radius:8px; } }
    .fpp-shop-form label { display:grid; gap:4px; font-size:14px; color:var(--ink2); }
    .fpp-shop-form input { box-sizing:border-box; }
    .fpp-shop-form .flash { white-space:pre-wrap; overflow-wrap:anywhere; }
    .fpp-shop-form .fpp-shop-suggestions:not(:empty) { display:grid; gap:10px; }
    .fpp-shop-form .fpp-shop-group { display:grid; gap:5px; }
    .fpp-shop-form .fpp-shop-group-title { font-size:13px; color:var(--ink2); }
    .fpp-shop-form .fpp-shop-chips { display:flex; flex-wrap:wrap; gap:6px; }
    .fpp-shop-form .fpp-shop-chip { border:1px solid var(--line); background:var(--bg); color:var(--ink); border-radius:12px; font-size:14px; min-height:40px; padding:7px 12px; max-width:100%; overflow-wrap:anywhere; }
    .fpp-shop-form .fpp-shop-chip[aria-pressed="true"] { border-color:var(--accent); background:var(--accent); color:var(--bg); }
    .fpp-shop-form .fpp-shop-chip:focus-visible { outline:2px solid var(--ink2); outline-offset:2px; }
  `;

  P.patch("_draw", (orig) => function (...args) {
    const result = orig.apply(this, args);
    if (!this.shadowRoot.getElementById("fpp-shopping-style")) {
      const style = document.createElement("style");
      style.id = "fpp-shopping-style";
      style.textContent = STYLE;
      this.shadowRoot.appendChild(style);
    }
    return result;
  });

  P.patch("_shopPanel", (orig) => function (...args) {
    const lists = this._bringLists();
    if (!lists.length) return orig.apply(this, args);
    if (!lists.includes(this._shopList)) this._shopList = lists.find((l) => l.includes("zuhause")) || lists[0];
    const id = this._shopList;
    // Listen ohne beschreibbare Details behalten die bisherige Darstellung.
    if (!can(this, id, UPDATE | DESCRIPTION)) return orig.apply(this, args);
    const t = T(this);
    const items = (this._todos[id] || []).filter((i) => i.status !== "completed");
    const nm = (l) => (this._hass.states[l]?.attributes.friendly_name || l).replace(/^Bring!?\s*/i, "");
    return `<div class="panel shop">
      <div class="ph"><ha-icon icon="mdi:cart-outline"></ha-icon><h3>${esc(t.shopping)}</h3><span class="cnt">${items.length}</span><button class="add" data-act="addshop" aria-label="${esc(t.add)}"><ha-icon icon="mdi:plus"></ha-icon></button></div>
      ${lists.length > 1 ? `<div class="tabs">${lists.map((l) => `<button data-act="shoplist" data-id="${esc(l)}" class="${l === id ? "on" : ""}">${esc(nm(l))}</button>`).join("")}</div>` : ""}
      <ul class="items" data-scroll="shop">${items.map((i) => `<li class="fpp-shop-row">
        <button data-act="shopdone" data-uid="${esc(i.uid)}" aria-label="${esc(t.done + ": " + i.summary)}"><span class="box"></span></button>
        <button data-act="fpp-shop-edit" data-uid="${esc(i.uid)}" aria-label="${esc(t.edit + ": " + i.summary)}" title="${esc(t.edit)}">
          <span class="tt">${esc(i.summary)}</span>${i.description ? `<span class="sub">${esc(i.description)}</span>` : ""}<ha-icon class="shop-pencil" icon="mdi:pencil-outline"></ha-icon>
        </button>
      </li>`).join("") || `<li class="ph-empty">${esc(t.empty)}</li>`}</ul>
    </div>`;
  });

  P.patch("_click", (orig) => function (e) {
    if (this._fppBusy || this._lpFired || this._swiped) return orig.call(this, e);
    const el = e?.target?.closest?.("[data-act]");
    const id = this._shopList;
    if (el?.dataset.act === "addshop" && can(this, id, CREATE | DESCRIPTION)) return openForm(this, id);
    if (el?.dataset.act === "fpp-shop-edit" && can(this, id, UPDATE | DESCRIPTION)) {
      const item = (this._todos[id] || []).find((i) => i.uid === el.dataset.uid && i.status !== "completed");
      if (item) return openForm(this, id, item);
      return;
    }
    return orig.call(this, e);
  });

  function openForm(card, id, item) {
    const t = T(card);
    // Name und UID vorhandener Artikel bleiben unverändert. Bring! behandelt
    // das Umbenennen intern als Löschen und Neuanlegen.
    card._modal(`
      <div class="dlg-h"><ha-icon icon="mdi:cart-outline"></ha-icon><h2>${esc(item ? item.summary : t.add)}</h2></div>
      <div class="dlg-b fpp-shop-form">
        ${item ? "" : `<label>${esc(t.name)}<input id="fpp-shop-name" type="text" maxlength="255" autofocus placeholder="${esc(t.namePh)}" enterkeyhint="done"></label>`}
        <label>${esc(t.details)}<input id="fpp-shop-details" type="text" ${item ? "autofocus" : ""} placeholder="${esc(t.detailsPh)}" value="${esc(item?.description)}" enterkeyhint="done"></label>
        <div class="fpp-shop-suggestions"></div>
        <div class="flash" role="status" aria-live="polite"></div>
      </div>
      <div class="dlg-f"><span class="sp"></span><button class="btn ghost" data-m="close">${esc(item ? t.cancel : t.finish)}</button><button class="btn" data-m="fpp-shop-save">${esc(item ? t.save : t.addButton)}</button></div>`);

    const modal = card.shadowRoot.querySelector("#modal");
    const name = modal.querySelector("#fpp-shop-name");
    const details = modal.querySelector("#fpp-shop-details");
    const feedback = modal.querySelector(".flash");
    const suggestionsEl = modal.querySelector(".fpp-shop-suggestions");
    const markSelected = () => {
      for (const chip of suggestionsEl.querySelectorAll("button")) {
        chip.setAttribute("aria-pressed", String(key(chip.textContent) === key(details.value)));
      }
    };
    const refreshSuggestions = () => {
      const groups = suggestions(card, id, item?.summary ?? name?.value);
      suggestionsEl.replaceChildren();
      for (const [type, values] of Object.entries(groups)) {
        if (!values.length) continue;
        const group = document.createElement("section");
        group.className = "fpp-shop-group";
        group.dataset.type = type;
        const label = document.createElement("div");
        label.className = "fpp-shop-group-title";
        label.textContent = t[type];
        const chips = document.createElement("div");
        chips.className = "fpp-shop-chips";
        for (const value of values) {
          const chip = document.createElement("button");
          chip.type = "button";
          chip.className = "fpp-shop-chip";
          chip.textContent = value;
          chip.addEventListener("click", () => {
            if (card._fppBusy) return;
            details.value = value;
            markSelected();
          });
          chips.append(chip);
        }
        group.append(label, chips);
        suggestionsEl.append(group);
      }
      markSelected();
    };
    name?.addEventListener("input", refreshSuggestions);
    details.addEventListener("input", markSelected);
    refreshSuggestions();
    const save = async () => {
      if (card._fppBusy) return;
      const title = name?.value.trim();
      const description = details.value.trim();
      if (!item && !title) { feedback.textContent = t.required; name.focus(); return; }
      if (!can(card, id, (item ? UPDATE : CREATE) | DESCRIPTION)) {
        feedback.textContent = t.unsupported;
        return;
      }
      card._fppBusy = true;
      const controls = [...modal.querySelectorAll("input, button")];
      controls.forEach((c) => { c.disabled = true; });
      feedback.textContent = "";
      try {
        if (item) {
          // Ein leerer String löscht die Details explizit (weglassen würde sie behalten).
          await card._hass.callService("todo", "update_item", { item: item.uid, description }, { entity_id: id });
        } else {
          await card._hass.callService("todo", "add_item", { item: title, ...(description ? { description } : {}) }, { entity_id: id });
        }
        await card._loadTodo(id);
      } catch {
        feedback.textContent = t.failed;
        return;
      } finally {
        card._fppBusy = false;
        controls.forEach((c) => { c.disabled = false; });
      }
      if (item) card._modal("");
      else {
        // Wie bisher: mehrere Artikel nacheinander hinzufügen.
        name.value = details.value = "";
        refreshSuggestions();
        feedback.textContent = t.added;
        name.focus();
      }
    };
    card._mh = { "fpp-shop-save": save };
    const enter = (e) => {
      if (e.key !== "Enter" || e.isComposing) return;
      e.preventDefault();
      save();
    };
    name?.addEventListener("keydown", enter);
    details.addEventListener("keydown", enter);
  }
})();
