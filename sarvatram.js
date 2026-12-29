/* ==========================================================================
   Project Sarvatram — Sovereign JSON Renderer & Navigation Engine (v1.1 Final)
   Reads <city_id>.json matching city-template.json
   ========================================================================== */

(function () {
  "use strict";

  const METRIC_LABELS = {
    living_layer: "Living Layer",
    peh_tier: "PEH Tier",
    transit_velocity: "Transit Velocity",
    logistics_siding: "Logistics & Siding",
    utility_grid: "Utility Grid",
    density_index: "Density Index",
    digital: "Digital Backbone",
    commute_isochrones: "Commute Isochrones",
    choke_points: "Choke Points",
    zoning_far: "Zoning & FAR",
    flood_resilience: "Flood Resilience"
  };

  const ANCHOR_LABELS = {
    government: "Government",
    education: "Education",
    healthcare: "Healthcare",
    heritage: "Heritage"
  };

  function esc(val) {
    if (val === null || val === undefined) return "";
    return String(val)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function hasValue(val) {
    if (val === null || val === undefined) return false;
    if (typeof val === "string") return val.trim().length > 0;
    if (Array.isArray(val)) return val.length > 0;
    if (typeof val === "object") return Object.values(val).some(hasValue);
    return true;
  }

  function titleCase(str) {
    const s = String(str || "");
    return s.charAt(0).toUpperCase() + s.slice(1);
  }

  function formatDualName(en, local) {
    return hasValue(local) ? `${esc(en)} / ${esc(local)}` : esc(en);
  }

  function statusClass(statusText) {
    const s = String(statusText || "").toUpperCase();
    if (s.includes("OPERATIONAL")) return "badge-op";
    if (s.includes("UNDER CONSTRUCTION")) return "badge-uc";
    if (s.includes("RECOMMENDED")) return "badge-rec";
    return "badge-pln";
  }

  function elevationRank(levelText) {
    const s = String(levelText || "").toUpperCase();
    if (s.includes("+3") || s.includes("ROOF") || s.includes("AIR")) return 0;
    if (s.includes("+2")) return 1;
    if (s.includes("+1") || s.includes("ELEVATED")) return 2;
    if (s.includes(" 0") || s.startsWith("0") || s.includes("SURFACE") || s.includes("AT-GRADE")) return 3;
    if (s.includes("-1") || s.includes("SUB-SURFACE") || s.includes("SUBSURFACE")) return 4;
    if (s.includes("-2") || s.includes("DEEP") || s.includes("SUBTERRANEAN")) return 5;
    return 6;
  }

  function stackLayerClass(levelText) {
    const s = String(levelText || "").toUpperCase();
    if (s.includes("+") || s.includes("ELEVATED") || s.includes("ROOF") || s.includes("AIR")) return "elevated";
    if (s.includes("-2") || s.includes("-3") || s.includes("DEEP") || s.includes("SUBTERRANEAN")) return "deep";
    if (s.includes("-1") || s.includes("SUB-SURFACE") || s.includes("SUBSURFACE")) return "subsurface";
    return "surface";
  }

  function renderBadges(statuses) {
    if (!Array.isArray(statuses) || !statuses.length) return "";
    return `<div class="inline-list">${statuses
      .map((st) => `<span class="badge ${statusClass(st)}">${esc(st)}</span>`)
      .join("")}</div>`;
  }

  function renderLink(item) {
    if (!item || !hasValue(item.text)) return "";
    return `<button type="button" class="node-link" data-pane="${esc(item.pane || "")}" data-node="${esc(item.node_id || "")}">${esc(item.text)}</button>`;
  }

  function renderLinkList(items) {
    if (!Array.isArray(items) || !items.length) return "—";
    return `<div class="cell-stack">${items.map(renderLink).join("")}</div>`;
  }

  function renderStackList(items) {
    if (!Array.isArray(items) || !items.length) return "—";
    return `<div class="cell-stack">${items.map((x) => `<span>${esc(x)}</span>`).join("")}</div>`;
  }

  function renderStackWings(wings) {
    if (!Array.isArray(wings) || !wings.length) return "";
    return wings
      .map((wing) => {
        const lines = (wing.levels || [])
          .map((lvl) => {
            const band = esc(lvl.band || "");
            const code = esc(lvl.code || "");
            const text = esc(lvl.text || "");
            const st = lvl.status ? ` [${esc(lvl.status)}]` : "";
            const linkBtn =
              lvl.link && hasValue(lvl.link.node_id)
                ? ` <button type="button" class="node-link" data-pane="${esc(lvl.link.pane || "")}" data-node="${esc(lvl.link.node_id)}">&rarr;</button>`
                : "";
            return `${band ? band + " — " : ""}${code ? code + ": " : ""}${text}${st}${linkBtn}`;
          })
          .join("\n");
        return `<span class="drawer-wing-title">${esc(wing.wing_title || "Stack")}</span>${lines}`;
      })
      .join("\n");
  }

  function getCityId() {
    const params = new URLSearchParams(window.location.search);
    const fromQuery = params.get("city");
    if (fromQuery) return fromQuery.trim().toLowerCase();
    const fromBody = document.body.getAttribute("data-city");
    if (fromBody) return fromBody.trim().toLowerCase();
    const slug = window.location.pathname.split("/").pop().replace(/\.html$/i, "");
    return slug && slug !== "index" ? slug.toLowerCase() : "bengaluru";
  }

  function renderMeta(data) {
    const meta = data.meta || {};
    const cityName = meta.city_name || "City";

    document.title = `Sarvatram — ${cityName} Spatial & Transit Blueprint`;
    const crumbCity = document.getElementById("crumbCity");
    if (crumbCity) crumbCity.textContent = cityName;

    const heading = document.getElementById("cityHeading");
    if (heading) heading.textContent = formatDualName(cityName, meta.local_name);

    const desc = document.getElementById("cityDesc");
    if (desc) desc.textContent = meta.spatial_matrix || "";

    const dlTitle = document.getElementById("downloadTitle");
    if (dlTitle) dlTitle.textContent = `${cityName} Spatial & Transit Blueprint`;

    const dlBar = document.getElementById("downloadBar");
    const dlBtn = document.getElementById("downloadBtn");
    if (dlBtn && dlBar) {
      if (hasValue(meta.pdf_download_url) && meta.pdf_download_url !== "#") {
        dlBtn.href = meta.pdf_download_url;
        dlBar.classList.remove("hidden-bar");
      } else {
        dlBar.classList.add("hidden-bar");
      }
    }

    const sibBox = document.getElementById("siblingLinks");
    const siblings = Array.isArray(meta.sibling_cities) ? meta.sibling_cities : [];
    if (sibBox && siblings.length) {
      sibBox.innerHTML = siblings
        .map((s) => `<a href="${esc(s.url || "#")}" rel="noopener noreferrer">${esc(s.name)}</a>`)
        .join("<span>|</span>");
    }
  }

  function renderRegionalLinks(data) {
    const bar = document.getElementById("regionalLinksBar");
    if (!bar) return;

    const sg = data.spatial_guide || {};
    const sats = Array.isArray(sg.satellite_cities)
      ? sg.satellite_cities.filter((s) => s && hasValue(s.url) && s.url !== "#" && s.has_subpage !== false)
      : [];

    if (!sats.length) {
      bar.style.display = "none";
      bar.innerHTML = "";
      return;
    }

    bar.style.display = "";
    bar.innerHTML = `
      <div class="regional-label">Satellite &amp; Regional Links</div>
      <div class="regional-links-list">
        ${sats
          .map((s) => `<a href="${esc(s.url)}" class="node-link" rel="noopener noreferrer">${esc(s.name)}</a>`)
          .join("")}
      </div>`;
  }

  function buildUnifiedElevationSpine(division) {
    const buckets = new Map();

    function addEntry(levelLabel, item) {
      const key = String(levelLabel || "Surface").trim();
      if (!buckets.has(key)) {
        buckets.set(key, {
          level: key,
          rank: elevationRank(key),
          items: []
        });
      }
      buckets.get(key).items.push(item);
    }

    (division.terminals || []).forEach((t) => {
      (t.levels || []).forEach((l) => {
        addEntry(l.level, {
          name: t.name,
          details: l.functions,
          status: l.status
        });
      });
    });

    (division.gtc_stack || []).forEach((g) => {
      const label = hasValue(g.elevation) ? `${g.level} • ${g.elevation}` : g.level;
      addEntry(label, {
        name: "Ground Transportation Center (GTC)",
        details: (g.modes || []).join(" • "),
        status: g.status
      });
    });

    const sorted = Array.from(buckets.values()).sort((a, b) => a.rank - b.rank);
    if (!sorted.length) return "";

    const layersHtml = sorted
      .map((b) => {
        const cls = stackLayerClass(b.level);
        const rows = b.items
          .map(
            (it) => `
            <div class="mode-item">
              <div>
                <div class="mode-name">${esc(it.name)}</div>
                ${hasValue(it.details) ? `<div class="mode-details">${esc(it.details)}</div>` : ""}
              </div>
              ${it.status ? `<span class="badge ${statusClass(it.status)}">${esc(it.status)}</span>` : ""}
            </div>`
          )
          .join("");

        return `
          <div class="stack-layer ${cls}">
            <div class="layer-tag ${cls}">${esc(b.level)}</div>
            ${rows}
          </div>`;
      })
      .join("");

    return `<div class="elevation-spine">${layersHtml}</div>`;
  }

  function buildConsolidatedPrecinctsTable(division) {
    const corridors = Array.isArray(division.corridors) ? division.corridors : [];
    const flatRows = [];

    corridors.forEach((c) => {
      (c.precincts || []).forEach((p) => {
        flatRows.push({
          precinct: p.name,
          localName: p.local_name,
          corridor: c.corridor_name,
          sector: p.sector || "—",
          anchors: Array.isArray(p.anchors) ? p.anchors : [],
          status: p.status
        });
      });
    });

    if (!flatRows.length) return "";

    const bodyHtml = flatRows
      .map(
        (r) => `
        <tr>
          <td><strong>${esc(r.precinct)}</strong>${hasValue(r.localName) ? `<div class="nb-local" style="margin:2px 0 0 0;">${esc(r.localName)}</div>` : ""}</td>
          <td>${esc(r.corridor || "—")}</td>
          <td>${esc(r.sector)}</td>
          <td>${renderStackList(r.anchors)}</td>
          <td>${r.status ? `<span class="badge ${statusClass(r.status)}">${esc(r.status)}</span>` : "—"}</td>
        </tr>`
      )
      .join("");

    return `
      <div class="campus-precincts-block">
        <div class="sub-heading">Aerotropolis Business &amp; Industrial Precincts</div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Precinct</th>
                <th>Corridor</th>
                <th>Sector</th>
                <th>Anchors</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${bodyHtml}</tbody>
          </table>
        </div>
      </div>`;
  }

  function renderAerotropolis(aero) {
    if (!hasValue(aero)) return "";
    const divs = Array.isArray(aero.divisions) ? aero.divisions : [];

    const divsHtml = divs
      .map((d) => {
        const metaParts = [
          hasValue(d.iata_icao) ? d.iata_icao : "",
          hasValue(d.specs) ? d.specs : ""
        ].filter(Boolean);

        return `
          <div class="campus-division" id="${esc(d.division_id || "")}">
            <h3>${formatDualName(d.name, d.local_name)}</h3>
            ${metaParts.length ? `<div class="campus-meta">${esc(metaParts.join(" • "))}</div>` : ""}
            ${buildUnifiedElevationSpine(d)}
            ${buildConsolidatedPrecinctsTable(d)}
          </div>`;
      })
      .join("");

    return `
      <div class="spatial-subblock" id="aerotropolis">
        <h2>${formatDualName(aero.name || "Aerotropolis", aero.local_name)}</h2>
        ${hasValue(aero.overview) ? `<p class="section-intro">${esc(aero.overview)}</p>` : ""}
        <div class="campus-card">${divsHtml}</div>
      </div>`;
  }

  function renderZones(zones) {
    if (!Array.isArray(zones) || !zones.length) return "";
    return zones
      .map((z) => {
        const nbs = (z.neighbourhoods || [])
          .map((nb) => {
            const metricsHtml = Object.entries(nb.metrics || {})
              .filter(([, v]) => hasValue(v))
              .map(
                ([k, v]) =>
                  `<div class="metric-item"><span class="metric-key">${esc(METRIC_LABELS[k] || titleCase(k))}</span>${esc(v)}</div>`
              )
              .join("");

            const clusterRows = (nb.business_clusters || [])
              .map(
                (cl) => `
                <tr>
                  <td><strong>${esc(cl.block)}</strong></td>
                  <td>${esc(cl.sector || "—")}</td>
                  <td>${renderStackList(cl.occupants)}</td>
                </tr>`
              )
              .join("");

            const clusterTable = clusterRows
              ? `
                <div class="sub-heading">Business Clusters &amp; Markets</div>
                <div class="table-wrap">
                  <table class="data-table">
                    <thead>
                      <tr>
                        <th>Block / District</th>
                        <th>Sector</th>
                        <th>Occupants</th>
                      </tr>
                    </thead>
                    <tbody>${clusterRows}</tbody>
                  </table>
                </div>`
              : "";

            const anchorGroups = Object.entries(nb.civic_anchors || {})
              .filter(([, arr]) => Array.isArray(arr) && arr.length)
              .map(([k, arr]) => {
                const label = ANCHOR_LABELS[k.toLowerCase()] || titleCase(k);
                return `
                  <div class="anchor-group">
                    <h5>${esc(label)}</h5>
                    <ul class="anchor-list">${arr.map((item) => `<li>${esc(item)}</li>`).join("")}</ul>
                  </div>`;
              })
              .join("");

            const anchorsHtml = anchorGroups
              ? `
                <div class="sub-heading">Civic Anchors</div>
                <div class="anchors-grid">${anchorGroups}</div>`
              : "";

            return `
              <article class="nb-entry" id="${esc(nb.nb_id || "")}">
                <h3>${formatDualName(nb.name, nb.local_name)}</h3>
                <p class="nb-summary">${esc(nb.summary || "")}</p>
                ${metricsHtml ? `<div class="sub-heading">Ward Metrics</div><div class="metrics-grid">${metricsHtml}</div>` : ""}
                ${clusterTable}
                ${anchorsHtml}
              </article>`;
          })
          .join("");

        return `
          <div class="spatial-subblock" id="${esc(z.zone_id || "")}">
            <h2>${formatDualName(z.name, z.local_name)}</h2>
            ${nbs || `<p class="empty-state">No neighbourhoods in this zone yet.</p>`}
          </div>`;
      })
      .join("");
  }

  function renderZoneFinal(zf) {
    if (!hasValue(zf)) return "";
    const divs = (zf.divisions || [])
      .map((d) => {
        const bzRows = (d.business_zones || [])
          .map(
            (bz) => `
            <tr>
              <td><strong>${esc(bz.precinct)}</strong></td>
              <td>${esc(bz.sector || "—")}</td>
              <td>${renderStackList(bz.anchors)}</td>
            </tr>`
          )
          .join("");

        const bzTable = bzRows
          ? `
            <div class="sub-heading">Business Zones</div>
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Precinct</th>
                    <th>Sector</th>
                    <th>Anchors</th>
                  </tr>
                </thead>
                <tbody>${bzRows}</tbody>
              </table>
            </div>`
          : "";

        return `
          <article class="nb-entry" id="${esc(d.division_id || "")}">
            <h3>${formatDualName(d.name, d.local_name)}${hasValue(d.un_locode) ? ` (${esc(d.un_locode)})` : ""}</h3>
            ${bzTable}
          </article>`;
      })
      .join("");

    return `
      <div class="spatial-subblock" id="zone_final">
        <h2>${formatDualName(zf.name || "Port & Maritime Zone", zf.local_name)}</h2>
        ${hasValue(zf.overview) ? `<p class="section-intro">${esc(zf.overview)}</p>` : ""}
        ${divs}
      </div>`;
  }

  function renderSpatialGuide(data) {
    const sg = data.spatial_guide || {};
    const body = document.getElementById("spatialGuideBody");
    if (!body) return;

    const content = [
      renderAerotropolis(sg.aerotropolis),
      renderZones(sg.zones),
      renderZoneFinal(sg.zone_final)
    ]
      .filter(Boolean)
      .join("");

    body.innerHTML = content || `<div class="empty-state">No spatial guide data in this dataset.</div>`;
  }

  function getPrimaryGateways(gw) {
    const allItems = Array.isArray(gw.items) ? gw.items : [];
    const primaryItems = allItems.filter((item) => {
      if (!item) return false;
      if (item.is_primary === false || item.tier_group === "secondary") return false;
      const tier = String(item.tier || "").toLowerCase();
      return !tier.includes("secondary") && !tier.includes("feeder");
    });
    return primaryItems.length ? primaryItems : allItems.slice(0, 4);
  }

  function renderGateways(data) {
    const gw = data.gateways || {};
    const hint = document.getElementById("gwSummaryHint");
    if (hint) hint.textContent = gw.summary_hint || "";

    const body = document.getElementById("gatewaysBody");
    const items = getPrimaryGateways(gw);
    if (!body) return;

    if (!items.length) {
      body.innerHTML = `<div class="empty-state">No primary gateway records in this dataset.</div>`;
      return;
    }

    const navHtml = items
      .map(
        (item, idx) => `
        <button type="button" class="gateway-tab-btn tab-btn-item ${idx === 0 ? "active" : ""}" data-tab-target="${esc(item.id)}">
          <span class="gateway-tab-tier">${esc(item.tier || "Primary Gateway")}</span>
          <span class="gateway-tab-name">${esc(item.tab_label || item.title || item.id)}</span>
          <span class="gateway-tab-cta">View Stack &rarr;</span>
        </button>`
      )
      .join("");

    const panesHtml = items
      .map((item, idx) => {
        const linked = item.linked_interchange || {};
        const linkHtml = hasValue(linked.node_id)
          ? ` &bull; <button type="button" class="node-link" data-pane="${esc(linked.pane || "ic-multi")}" data-node="${esc(linked.node_id)}">${esc(linked.label || "View Interchange")}</button>`
          : "";
        return `
          <div class="tab-pane ${idx === 0 ? "active" : ""}" id="${esc(item.id)}">
            <div class="gateway-card">
              <h3>${esc(item.title)}</h3>
              <div class="gateway-meta"><strong>${esc(item.tier || "Gateway")}:</strong> ${esc(item.classification || "")}${linkHtml}</div>
              <div class="elevation-stack">${renderStackWings(item.wings)}</div>
            </div>
          </div>`;
      })
      .join("");

    body.innerHTML = `
      ${hasValue(gw.intro) ? `<p class="section-intro">${esc(gw.intro)}</p>` : ""}
      <div class="tab-group">
        <div class="gateway-tab-grid">${navHtml}</div>
        ${panesHtml}
      </div>`;
  }

  function renderToolbar(targetAccordionId, searchPlaceholder) {
    return `
      <div class="filter-toolbar" data-target="${esc(targetAccordionId)}">
        <input type="text" class="search-input" placeholder="${esc(searchPlaceholder)}">
        <div class="status-pills">
          <button type="button" class="filter-pill active" data-status="ALL">All</button>
          <button type="button" class="filter-pill" data-status="OPERATIONAL">Operational</button>
          <button type="button" class="filter-pill" data-status="UNDER CONSTRUCTION">U/C</button>
          <button type="button" class="filter-pill" data-status="PLANNED">Planned</button>
          <button type="button" class="filter-pill" data-status="RECOMMENDED">Recommended</button>
        </div>
      </div>`;
  }

  function renderInterchanges(data) {
    const ic = data.interchanges || {};
    const hint = document.getElementById("icSummaryHint");
    if (hint) hint.textContent = ic.summary_hint || "";

    const body = document.getElementById("interchangesBody");
    const cats = Array.isArray(ic.categories) ? ic.categories : [];
    if (!body) return;

    if (!cats.length) {
      body.innerHTML = `<div class="empty-state">No interchange categories in this dataset.</div>`;
      return;
    }

    const navHtml = cats
      .map(
        (c, idx) =>
          `<button type="button" class="tab-btn tab-btn-item ${idx === 0 ? "active" : ""}" data-tab-target="${esc(c.id)}">${esc(c.tab_label || c.id)}</button>`
      )
      .join("");

    const panesHtml = cats
      .map((cat, idx) => {
        const cols = Array.isArray(cat.columns) && cat.columns.length
          ? cat.columns
          : ["Hub Name", "Intersecting Corridors / Lines", "Modal Stack", "Horizon Status"];
        const rows = Array.isArray(cat.rows) ? cat.rows : [];

        const rowsHtml = rows
          .map((row) => {
            const hasStack = Array.isArray(row.stack_wings) && row.stack_wings.length > 0;
            const drawerId = `drawer-${row.id}`;
            const gwLink =
              row.gateway_ref && hasValue(row.gateway_ref.node_id)
                ? ` <button type="button" class="node-link" data-pane="${esc(row.gateway_ref.pane || "gateways")}" data-node="${esc(row.gateway_ref.node_id)}">${esc(row.gateway_ref.label || "[Gateway]")}</button>`
                : "";
            const stackBtn = hasStack
              ? `<br><button type="button" class="stack-btn" data-drawer="${esc(drawerId)}">[+ Stack]</button>`
              : "";

            const mainRow = `
              <tr id="${esc(row.id)}" data-status-text="${esc((row.statuses || []).join(" "))}">
                <td><strong>${esc(row.name)}</strong>${gwLink}${stackBtn}</td>
                <td>${renderLinkList(row.corridors)}</td>
                <td>${esc(row.modal_stack || "")}</td>
                <td>${renderBadges(row.statuses)}</td>
              </tr>`;

            const drawerRow = hasStack
              ? `
              <tr class="stack-drawer-row" id="${esc(drawerId)}">
                <td colspan="${cols.length}">
                  <div class="drawer-stack-box">${renderStackWings(row.stack_wings)}</div>
                </td>
              </tr>`
              : "";

            return mainRow + drawerRow;
          })
          .join("");

        return `
          <div class="tab-pane ${idx === 0 ? "active" : ""}" id="${esc(cat.id)}">
            ${hasValue(cat.description) ? `<p class="section-intro">${esc(cat.description)}</p>` : ""}
            <div class="table-wrap">
              <table class="data-table">
                <thead><tr>${cols.map((col) => `<th>${esc(col)}</th>`).join("")}</tr></thead>
                <tbody>${rowsHtml || `<tr><td colspan="${cols.length}">No hubs listed.</td></tr>`}</tbody>
              </table>
            </div>
          </div>`;
      })
      .join("");

    body.innerHTML = `
      ${renderToolbar("acc-interchanges", "Filter hubs, corridors, or modes...")}
      <div class="tab-group">
        <div class="tab-nav">${navHtml}</div>
        ${panesHtml}
      </div>`;
  }

  function renderBlueprint(data) {
    const bp = data.blueprint || {};
    const hint = document.getElementById("bpSummaryHint");
    if (hint) hint.textContent = bp.summary_hint || "";

    const body = document.getElementById("blueprintBody");
    const tabs = Array.isArray(bp.tabs) ? bp.tabs : [];
    if (!body) return;

    if (!tabs.length) {
      body.innerHTML = `<div class="empty-state">No blueprint tabs in this dataset.</div>`;
      return;
    }

    const navHtml = tabs
      .map(
        (t, idx) =>
          `<button type="button" class="tab-btn tab-btn-item ${idx === 0 ? "active" : ""}" data-tab-target="${esc(t.id)}">${esc(t.tab_label || t.id)}</button>`
      )
      .join("");

    const panesHtml = tabs
      .map((tab, idx) => {
        const rows = Array.isArray(tab.rows) ? tab.rows : [];
        const rowsHtml = rows
          .map(
            (r) => `
            <tr id="${esc(r.id)}" data-status-text="${esc((r.statuses || []).join(" "))}">
              <td><strong>${esc(r.code_name)}</strong></td>
              <td>${esc(r.typology || "")}</td>
              <td>${esc(r.terminals || "")}</td>
              <td>${esc(r.length_km || "")}</td>
              <td>${renderLinkList(r.hubs)}</td>
              <td>${renderBadges(r.statuses)}</td>
            </tr>`
          )
          .join("");

        return `
          <div class="tab-pane ${idx === 0 ? "active" : ""}" id="${esc(tab.id)}">
            ${hasValue(tab.intro) ? `<p class="section-intro">${esc(tab.intro)}</p>` : ""}
            <div class="table-wrap">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Corridor / Line</th>
                    <th>Typology</th>
                    <th>Terminals</th>
                    <th>Length</th>
                    <th>Intersected Hubs</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>${rowsHtml || `<tr><td colspan="6">No corridors listed.</td></tr>`}</tbody>
              </table>
            </div>
          </div>`;
      })
      .join("");

    body.innerHTML = `
      ${renderToolbar("acc-blueprint", "Search lines, terminals, or hubs...")}
      <div class="tab-group">
        <div class="tab-nav">${navHtml}</div>
        ${panesHtml}
      </div>`;
  }

  function switchTab(btnElement, paneId) {
    const group = btnElement.closest(".tab-group");
    if (!group) return;
    group.querySelectorAll(".tab-btn-item").forEach((btn) => btn.classList.remove("active"));
    btnElement.classList.add("active");
    group.querySelectorAll(".tab-pane").forEach((pane) => pane.classList.remove("active"));
    const targetPane = document.getElementById(paneId);
    if (targetPane) targetPane.classList.add("active");
  }

  function applyCombinedFilters(accordionBody) {
    if (!accordionBody) return;
    const searchInput = accordionBody.querySelector(".search-input");
    const activePill = accordionBody.querySelector(".filter-pill.active");
    const query = searchInput ? searchInput.value.toLowerCase().trim() : "";
    const statusFilter = activePill ? activePill.getAttribute("data-status") || "ALL" : "ALL";

    accordionBody.querySelectorAll("table.data-table tbody tr:not(.stack-drawer-row)").forEach((row) => {
      const text = row.innerText.toLowerCase();
      const statusText = (row.getAttribute("data-status-text") || row.innerText).toUpperCase();
      const matchesQuery = !query || text.includes(query);
      const matchesStatus = statusFilter === "ALL" || statusText.includes(statusFilter);
      const isVisible = matchesQuery && matchesStatus;
      row.style.display = isVisible ? "" : "none";

      const nextRow = row.nextElementSibling;
      if (!isVisible && nextRow && nextRow.classList.contains("stack-drawer-row")) {
        nextRow.classList.remove("open");
        const btn = row.querySelector(".stack-btn");
        if (btn) {
          btn.classList.remove("open");
          btn.textContent = "[+ Stack]";
        }
      }
    });
  }

  function navigateToNode(paneId, elementId) {
    if (!paneId && !elementId) return;

    if (paneId && paneId !== "spatial_guide" && paneId !== "aerotropolis" && paneId !== "zone_final") {
      const paneEl = document.getElementById(paneId);
      if (paneEl) {
        const acc = paneEl.closest("details.section-accordion");
        if (acc) acc.open = true;
        const tabBtn = paneEl.closest(".tab-group")
          ? paneEl.closest(".tab-group").querySelector(`[data-tab-target="${paneId}"]`)
          : null;
        if (tabBtn) switchTab(tabBtn, paneId);
      }
    }

    setTimeout(() => {
      const targetEl = (elementId && document.getElementById(elementId)) || (paneId && document.getElementById(paneId));
      if (!targetEl) return;
      const y = targetEl.getBoundingClientRect().top + window.pageYOffset - 40;
      window.scrollTo({ top: Math.max(0, y), behavior: "smooth" });
      targetEl.classList.remove("highlight-pulse");
      void targetEl.offsetWidth;
      targetEl.classList.add("highlight-pulse");
    }, 60);
  }

  function bindEvents() {
    document.addEventListener("click", (e) => {
      const tabBtn = e.target.closest(".tab-btn-item[data-tab-target]");
      if (tabBtn) {
        switchTab(tabBtn, tabBtn.getAttribute("data-tab-target"));
        return;
      }

      const pill = e.target.closest(".filter-pill");
      if (pill) {
        const body = pill.closest(".accordion-body");
        if (!body) return;
        body.querySelectorAll(".filter-pill").forEach((p) => p.classList.remove("active"));
        pill.classList.add("active");
        applyCombinedFilters(body);
        return;
      }

      const stackBtn = e.target.closest(".stack-btn[data-drawer]");
      if (stackBtn) {
        const drawer = document.getElementById(stackBtn.getAttribute("data-drawer"));
        if (!drawer) return;
        const isOpen = drawer.classList.toggle("open");
        stackBtn.classList.toggle("open", isOpen);
        stackBtn.textContent = isOpen ? "[- Stack]" : "[+ Stack]";
        return;
      }

      const nodeBtn = e.target.closest(".node-link[data-node], .node-link[data-pane]");
      if (nodeBtn) {
        navigateToNode(nodeBtn.getAttribute("data-pane"), nodeBtn.getAttribute("data-node"));
      }
    });

    document.addEventListener("input", (e) => {
      if (e.target.classList.contains("search-input")) {
        applyCombinedFilters(e.target.closest(".accordion-body"));
      }
    });

    const topBtn = document.getElementById("backToTopBtn");
    const dlBar = document.getElementById("downloadBar");
    const footerEl = document.querySelector("footer.sarvatram-footer");

    window.addEventListener("scroll", () => {
      if (topBtn) topBtn.classList.toggle("visible", window.scrollY > 400);
    });

    if ("IntersectionObserver" in window && dlBar && footerEl) {
      const obs = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              dlBar.classList.add("hidden-bar");
            } else if (dlBar.dataset.hasPdf === "1") {
              dlBar.classList.remove("hidden-bar");
            }
          });
        },
        { threshold: 0.05 }
      );
      obs.observe(footerEl);
    }
  }

  function init() {
    bindEvents();
    const cityId = getCityId();
    fetch(`${cityId}.json?v=${Date.now()}`)
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status} loading ${cityId}.json`);
        return res.json();
      })
      .then((data) => {
        const dlBar = document.getElementById("downloadBar");
        const pdfUrl = data && data.meta && data.meta.pdf_download_url;
        if (dlBar) {
          dlBar.dataset.hasPdf = hasValue(pdfUrl) && pdfUrl !== "#" ? "1" : "0";
        }
        renderMeta(data);
        renderRegionalLinks(data);
        renderGateways(data);
        renderInterchanges(data);
        renderBlueprint(data);
        renderSpatialGuide(data);
      })
      .catch((err) => {
        const heading = document.getElementById("cityHeading");
        if (heading) heading.textContent = `Could not load ${cityId}.json`;
        const desc = document.getElementById("cityDesc");
        if (desc) desc.textContent = `Run via a local server (e.g., python -m http.server) or verify ${cityId}.json. Details: ${err.message}`;
      });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
