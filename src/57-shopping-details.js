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
      added: "Artikel hinzugefügt.", required: "Bitte einen Artikelnamen eingeben.",
      failed: "Nicht gespeichert. Bitte erneut versuchen.", unsupported: "Diese Liste unterstützt die Änderung nicht mehr.",
    },
    en: {
      shopping: "Shopping", add: "Add item", empty: "The list is empty.",
      edit: "Edit details", done: "Check off", name: "Item", namePh: "e.g. milk",
      details: "Details (optional)", detailsPh: "e.g. 2 litres, low fat", save: "Save",
      cancel: "Cancel", finish: "Done", addButton: "Add",
      added: "Item added.", required: "Please enter an item name.",
      failed: "Not saved. Please try again.", unsupported: "This list no longer supports this change.",
    },
  };
  const T = (card) => TXT[P.ui.lang(card)];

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
        <div class="flash" role="status" aria-live="polite"></div>
      </div>
      <div class="dlg-f"><span class="sp"></span><button class="btn ghost" data-m="close">${esc(item ? t.cancel : t.finish)}</button><button class="btn" data-m="fpp-shop-save">${esc(item ? t.save : t.addButton)}</button></div>`);

    const modal = card.shadowRoot.querySelector("#modal");
    const name = modal.querySelector("#fpp-shop-name");
    const details = modal.querySelector("#fpp-shop-details");
    const feedback = modal.querySelector(".flash");
    const controls = [...modal.querySelectorAll("input, button")];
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
