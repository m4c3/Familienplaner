// Familienplaner Plus – Tagesansicht: Breite überlappender Termine.
// upstream zählt die Spuren pro Personenspalte über den ganzen Tag. Überschneiden sich abends zwei Termine,
// werden alle Termine der Spalte halb so breit, auch der allein stehende am Morgen (auf Handys dann
// unlesbar). Hier werden die Spuren pro Gruppe sich wirklich überschneidender Termine neu verteilt.
// Grundlage sind die von upstream berechneten Positionen (top/height in px, inkl. Mindesthöhe), damit sich
// auch kurze Termine, die nur optisch überlappen, nicht verdecken.
(() => {
  const P = globalThis.__FP_PLUS__;
  if (!P || !P.active) return;

  const TEV_RE = /(<button class="tev[^"]*"[^>]*?style=")top:([\d.]+)px;height:([\d.]+)px;left:calc\([^)]*\);width:calc\([^)]*\)/g;

  // Eine Spalte (HTML zwischen zwei «tcol»): Spuren je Gruppe neu setzen.
  const relaneCol = (col) => {
    const evs = [];
    col.replace(TEV_RE, (m, pre, top, hgt) => { evs.push({ top: +top, end: +top + +hgt }); return m; });
    if (evs.length < 2) {
      return col.replace(TEV_RE, (m, pre, top, hgt) => `${pre}top:${top}px;height:${hgt}px;left:calc(0% + 2px);width:calc(100% - 4px)`);
    }
    // Reihenfolge wie upstream (nach Beginn), Gruppen = transitiv überlappende Termine
    const order = evs.map((e, i) => i).sort((a, b) => evs[a].top - evs[b].top || a - b);
    let group = [], groupEnd = -Infinity;
    const flush = () => {
      const lanes = [];
      for (const i of group) { let l = 0; while (lanes[l] != null && lanes[l] > evs[i].top) l++; lanes[l] = evs[i].end; evs[i].lane = l; }
      for (const i of group) evs[i].n = lanes.length;
      group = [];
    };
    for (const i of order) {
      if (group.length && evs[i].top >= groupEnd) { flush(); groupEnd = -Infinity; }
      group.push(i); groupEnd = Math.max(groupEnd, evs[i].end);
    }
    flush();
    let k = 0;
    return col.replace(TEV_RE, (m, pre, top, hgt) => {
      const { lane, n } = evs[k++];
      return `${pre}top:${top}px;height:${hgt}px;left:calc(${(lane / n) * 100}% + 2px);width:calc(${100 / n}% - 4px)`;
    });
  };
  const relane = (html) => html.split('<div class="tcol"').map((c, i) => (i ? relaneCol(c) : c)).join('<div class="tcol"');

  P.patch("_dayView", (orig) => function (...args) {
    const html = orig.apply(this, args);
    try { return relane(html); } catch (e) { return html; }
  });

  P.tagspuren = { relane, TEV_RE };
})();
