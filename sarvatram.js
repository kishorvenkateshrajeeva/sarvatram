/* ==========================================================================
   Project Sarvatram — Sovereign JSON Renderer & Navigation Engine (v1.2 Final)
   Broadsheet Specification Ledger: Aerotropolis (01-04), Zones (H1/H2, 01-04),
   and Port Zone (01-04) with 5-tier elevation ordering and dot statuses.
   ========================================================================== */

(function () {
  "use strict";

  const METRIC_LABELS = {
    living_layer: "Living Layer",
    transit_velocity: "Transit Velocity",
    peh_tier: "PEH (Primary Employment Hub)",
    logistics_siding: "Logistics Siding",
    utility_grid: "Utility Grid",
    density_index: "Retail Density Index",
    digital: "Digital",
    commute_isochrones: "Peak Commute Isochrones",
    choke_points: "Choke Points (Friction Index)",
    zoning_far: "Zoning & FAR Ceiling",
    flood_resilience: "Flood & Drainage Resilience"
  };

  const PEOPLE_METRIC_KEYS = [
    "living_layer",
    "transit_velocity",
    "peh_tier",
    "logistics_siding",
    "utility_grid",
    "density_index",
    "digital"
  ];

  const BUSINESS_METRIC_KEYS = [
    "commute_isochrones",
    "choke_points",
    "zoning_far",
    "flood_resilience"
  ];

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

  function statusDotClass(statusText) {
    const s = String(statusText || "").toUpperCase();
    if (s.includes("OPERATIONAL")) return "op";
    if (s.includes("UNDER CONSTRUCTION")) return "uc";
    if (s.includes("RECOMMENDED")) return "rec";
    return "pln";
  }

  function renderStatusDot(statusText) {
    const s = String(statusText || "").trim();
    if (!s) return "—";
    return `<span class="status-dot-wrap"><span class="status-dot ${statusDotClass(s)}"></span>${esc(s)}</span>`;
  }

  function elevationRank(levelText) {
    const s = String(levelText || "").toUpperCase();
    if (s.includes("+2") || s.includes("+3") || s.includes("ROOF") || s.includes("SKYDECK")) return 1;
    if (s.includes("+1")) return 2;
    if (s.includes(" 0") || s.startsWith("0") || s.includes("SURFACE") || s.includes("AT-GRADE") || s.includes("DOCKSIDE")) return 3;
    if (s.includes("-1") || s.includes("SUB-SURFACE") || s.includes("SUBSURFACE") || s.includes("RAIL LEVEL")) return 4;
    if (s.includes("-2") || s.includes("-3") || s.includes("DEEP") || s.includes("MARINE")) return 5;
    if (s.includes("ELEVATED")) return 2;
    return 6;
  }

  function elevationRowClass(levelText) {
    const r = elevationRank(levelText);
    if (r === 1) return "elev-row-elev-2";
    if (r === 2) return "elev-row-elev-1";
    if (r === 3) return "elev-row-surf-0";
    if (r === 4) return "elev-row-sub-1";
    if (r === 5) return "elev-row-deep-2";
    return "";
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

  function renderElevationLedger(numLabel, title, rows, modeColLabel) {
    if (!Array.isArray(rows) || !rows.length) return "";
    const sorted = [...rows].sort((a, b) => elevationRank(a.level) - elevationRank(b.level));

    const bodyHtml = sorted
      .map((r) => {
        const transferText = hasValue(r.transfer)
          ? `<span class="transfer-cue">&bull; ${esc(r.transfer)}</span>`
          : "";
        return `
          <tr class="${elevationRowClass(r.level)}">
            <td><span class="elev-label">${esc(r.level)}</span></td>
            <td>${esc(r.description || "")}${transferText}</td>
            <td>${renderStatusDot(r.status)}</td>
          </tr>`;
      })
      .join("");

    return `
      <div class="ledger-section">
        <div class="ledger-heading"><span class="ledger-num">${esc(numLabel)}</span><span>${esc(title)}</span></div>
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Elevation</th>
                <th>${esc(modeColLabel || "Transit Mode & Intermodal Infrastructure")}</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>${bodyHtml}</tbody>
          </table>
        </div>
      </div>`;
  }

  /* ==========================================================================
     AEROTROPOLIS (Broadsheet Specification Ledger: Sections 01 - 04)
     ========================================================================== */
  function renderAerotropolis(aero) {
    if (!hasValue(aero)) return "";
    const divs = Array.isArray(aero.divisions) ? aero.divisions : [];

    const divsHtml = divs
      .map((d) => {
        const metaParts = [hasValue(d.iata_icao) ? d.iata_icao : "", hasValue(d.specs) ? d.specs : ""].filter(Boolean);

        // Section 01: Terminals & Expansions
        const termRows = (d.terminals || [])
          .map((t) => {
            const scope = t.capacity_scope || t.specs || "—";
            const fn = t.primary_function || (Array.isArray(t.levels) ? t.levels.map((l) => l.functions).filter(Boolean).join(" • ") : "—");
            const airside = t.airside_details || "—";
            const st = t.status || (Array.isArray(t.levels) && t.levels[0] ? t.levels[0].status : "");
            return `
              <tr>
                <td><strong>${esc(t.name)}</strong></td>
                <td>${esc(scope)}</td>
                <td>${esc(fn)}</td>
                <td>${esc(airside)}</td>
                <td>${renderStatusDot(st)}</td>
              </tr>`;
          })
          .join("");

        const sec01 = termRows
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">01</span><span>Terminals &amp; Expansions</span></div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Terminal / Facility</th>
                      <th>Capacity &amp; Scope</th>
                      <th>Primary Function &amp; Features</th>
                      <th>Airside &amp; Apron Details</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>${termRows}</tbody>
                </table>
              </div>
            </div>`
          : "";

        // Section 02: Ground Transportation (5-Tier GTC)
        const gtcRows = (d.gtc_stack || []).map((g) => ({
          level: hasValue(g.elevation) ? `${g.level} [${g.elevation}]` : g.level,
          description: Array.isArray(g.modes) ? g.modes.join(" • ") : g.description || "",
          transfer: g.transfer || "",
          status: g.status || ""
        }));
        const sec02 = renderElevationLedger(
          "02",
          "Ground Transportation (5-Tier GTC)",
          gtcRows,
          "Transit Mode & Intermodal Infrastructure"
        );

        // Section 03: Expressways & Highways Connectivity
        const roadItems = Array.isArray(d.expressways)
          ? d.expressways
          : hasValue(d.expressways_text)
          ? [{ name: "Expressways & Highways", corridors: d.expressways_text, status: d.expressways_status || "" }]
          : [];
        const sec03 = roadItems.length
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">03</span><span>Expressways &amp; Highways Connectivity</span></div>
              ${roadItems
                .map(
                  (rd) => `
                  <div class="ledger-strip">
                    <div class="ledger-strip-main"><strong>${esc(rd.name || "Expressways & Highways")}</strong>${esc(rd.corridors || rd.description || "")}</div>
                    ${renderStatusDot(rd.status)}
                  </div>`
                )
                .join("")}
            </div>`
          : "";

        // Section 04: Surrounding Business Precincts
        const flatPrecincts = [];
        (d.corridors || []).forEach((c) => {
          (c.precincts || []).forEach((p) => {
            flatPrecincts.push({
              precinct: p.name,
              localName: p.local_name,
              corridor: c.corridor_name,
              sector: p.sector || "—",
              anchors: Array.isArray(p.anchors) ? p.anchors : [],
              status: p.status
            });
          });
        });

        const sec04 = flatPrecincts.length
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">04</span><span>Surrounding Business Precincts</span></div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Precinct / District</th>
                      <th>Primary Corridor</th>
                      <th>Sector &amp; Typology</th>
                      <th>Key Anchors &amp; Infrastructure</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${flatPrecincts
                      .map(
                        (r) => `
                        <tr>
                          <td><strong>${esc(r.precinct)}</strong>${hasValue(r.localName) ? `<div class="nb-local" style="margin:2px 0 0 0;">${esc(r.localName)}</div>` : ""}</td>
                          <td>${esc(r.corridor || "—")}</td>
                          <td>${esc(r.sector)}</td>
                          <td>${esc(r.anchors.join(" • ")) || "—"}</td>
                          <td>${renderStatusDot(r.status)}</td>
                        </tr>`
                      )
                      .join("")}
                  </tbody>
                </table>
              </div>
            </div>`
          : "";

        return `
          <article class="campus-division" id="${esc(d.division_id || "")}">
            <h3 class="nb-h2">${formatDualName(d.name, d.local_name)}</h3>
            ${metaParts.length ? `<div class="campus-meta">${esc(metaParts.join(" • "))}</div>` : ""}
            ${sec01}
            ${sec02}
            ${sec03}
            ${sec04}
          </article>`;
      })
      .join("");

    return `
      <div class="spatial-subblock" id="aerotropolis">
        <h2 class="zone-h1">${formatDualName(aero.name || "Aerotropolis", aero.local_name)}</h2>
        ${hasValue(aero.overview) ? `<p class="section-intro">${esc(aero.overview)}</p>` : ""}
        ${divsHtml}
      </div>`;
  }

  /* ==========================================================================
     ZONES & NEIGHBOURHOODS (Zone = H1, Neighbourhood = H2, Embedded Anchors)
     ========================================================================== */
  function renderTwoTrackMetrics(metricsObj) {
    const m = metricsObj || {};
    const renderTrack = (title, keys) => {
      const itemsHtml = keys
        .filter((k) => hasValue(m[k]))
        .map(
          (k) =>
            `<div class="metric-item"><span class="metric-key">${esc(METRIC_LABELS[k] || titleCase(k))}</span><span>${esc(m[k])}</span></div>`
        )
        .join("");
      return itemsHtml
        ? `<div><div class="metrics-track-title">${esc(title)}</div><div class="metrics-track-list">${itemsHtml}</div></div>`
        : "";
    };

    const left = renderTrack("People & Everyday Life", PEOPLE_METRIC_KEYS);
    const right = renderTrack("Business & Operations", BUSINESS_METRIC_KEYS);
    return left || right ? `<div class="metrics-two-track">${left}${right}</div>` : "";
  }

  function renderZones(zones) {
    if (!Array.isArray(zones) || !zones.length) return "";
    return zones
      .map((z) => {
        const nbs = (z.neighbourhoods || [])
          .map((nb) => {
            const hasTransit = Array.isArray(nb.transit_stack) && nb.transit_stack.length > 0;
            const transitHtml = hasTransit
              ? renderElevationLedger(
                  "01",
                  "Transit Stacking & Intermodal Wings",
                  nb.transit_stack.map((t) => ({
                    level: hasValue(t.elevation) ? `${t.level} [${t.elevation}]` : t.level,
                    description: t.description || (Array.isArray(t.modes) ? t.modes.join(" • ") : ""),
                    transfer: t.transfer || "",
                    status: t.status || ""
                  })),
                  "Transit Wings, Buildings & Intermodal Infrastructure"
                )
              : "";

            const nMetrics = hasTransit ? "02" : "01";
            const nBiz = hasTransit ? "03" : "02";
            const nAnchors = hasTransit ? "04" : "03";

            const metricsHtml = renderTwoTrackMetrics(nb.metrics);
            const metricsSec = metricsHtml
              ? `<div class="ledger-section"><div class="ledger-heading"><span class="ledger-num">${nMetrics}</span><span>Ward Metrics</span></div>${metricsHtml}</div>`
              : "";

            const clusterRows = (nb.business_clusters || [])
              .map(
                (cl) => `
                <tr>
                  <td><strong>${esc(cl.block)}</strong></td>
                  <td>${esc(cl.sector || "—")}</td>
                  <td>${renderStackList(cl.occupants)}</td>
                  <td>${renderStatusDot(cl.status)}</td>
                </tr>`
              )
              .join("");

            const clusterSec = clusterRows
              ? `
                <div class="ledger-section">
                  <div class="ledger-heading"><span class="ledger-num">${nBiz}</span><span>Business Clusters &amp; Markets</span></div>
                  <div class="table-wrap">
                    <table class="data-table">
                      <thead>
                        <tr>
                          <th>Block / District</th>
                          <th>Sector</th>
                          <th>Occupants</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>${clusterRows}</tbody>
                    </table>
                  </div>
                </div>`
              : "";

            const anchorsObj = nb.embedded_anchors || nb.civic_anchors || {};
            const anchorGroups = Object.entries(anchorsObj)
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

            const anchorsSec = anchorGroups
              ? `
                <div class="ledger-section">
                  <div class="ledger-heading"><span class="ledger-num">${nAnchors}</span><span>Embedded Anchors</span></div>
                  <div class="anchors-grid">${anchorGroups}</div>
                </div>`
              : "";

            return `
              <article class="nb-entry" id="${esc(nb.nb_id || "")}">
                <h3 class="nb-h2">${formatDualName(nb.name, nb.local_name)}</h3>
                <p class="nb-summary">${esc(nb.summary || "")}</p>
                ${transitHtml}
                ${metricsSec}
                ${clusterSec}
                ${anchorsSec}
              </article>`;
          })
          .join("");

        return `
          <div class="spatial-subblock" id="${esc(z.zone_id || "")}">
            <h2 class="zone-h1">${formatDualName(z.name, z.local_name)}</h2>
            ${hasValue(z.overview) ? `<p class="section-intro">${esc(z.overview)}</p>` : ""}
            ${nbs || `<p class="empty-state">No neighbourhoods in this zone yet.</p>`}
          </div>`;
      })
      .join("");
  }

  /* ==========================================================================
     PORT ZONE (Trimmed Maritime Broadsheet Ledger: Sections 01 - 04)
     ========================================================================== */
  function renderZoneFinal(zf) {
    if (!hasValue(zf)) return "";
    const divs = (zf.divisions || [])
      .map((d) => {
        const berthRows = (d.terminals || [])
          .map(
            (b) => `
            <tr>
              <td><strong>${esc(b.name)}</strong></td>
              <td>${esc(b.capacity_draft || b.specs || "—")}</td>
              <td>${esc(b.primary_function || "—")}</td>
              <td>${esc(b.equipment || "—")}</td>
              <td>${renderStatusDot(b.status)}</td>
            </tr>`
          )
          .join("");

        const sec01 = berthRows
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">01</span><span>Maritime Terminals &amp; Berth Matrix</span></div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Terminal / Berth</th>
                      <th>Capacity &amp; Draft</th>
                      <th>Primary Function &amp; Cargo Services</th>
                      <th>Quayside &amp; Equipment</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>${berthRows}</tbody>
                </table>
              </div>
            </div>`
          : "";

        const sec02 = renderElevationLedger(
          "02",
          "Intermodal Port Freight & Passenger Transit Stack",
          (d.transit_stack || []).map((t) => ({
            level: hasValue(t.elevation) ? `${t.level} [${t.elevation}]` : t.level,
            description: t.description || (Array.isArray(t.modes) ? t.modes.join(" • ") : ""),
            transfer: t.transfer || "",
            status: t.status || ""
          })),
          "Port Intermodal Logistics & Freight Infrastructure"
        );

        const corridors = Array.isArray(d.corridors) ? d.corridors : [];
        const sec03 = corridors.length
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">03</span><span>Freight &amp; Passenger Corridors</span></div>
              ${corridors
                .map(
                  (c) => `
                  <div class="ledger-strip">
                    <div class="ledger-strip-main"><strong>${esc(c.name || "Corridor")}</strong>${esc(c.description || "")}</div>
                    ${renderStatusDot(c.status)}
                  </div>`
                )
                .join("")}
            </div>`
          : "";

        const bzRows = (d.business_zones || [])
          .map(
            (bz) => `
            <tr>
              <td><strong>${esc(bz.precinct)}</strong></td>
              <td>${esc(bz.corridor || "—")}</td>
              <td>${esc(bz.sector || "—")}</td>
              <td>${renderStackList(bz.anchors)}</td>
              <td>${renderStatusDot(bz.status)}</td>
            </tr>`
          )
          .join("");

        const sec04 = bzRows
          ? `
            <div class="ledger-section">
              <div class="ledger-heading"><span class="ledger-num">04</span><span>Port-Adjacent Industrial, Logistics &amp; Urban Transit Precincts</span></div>
              <div class="table-wrap">
                <table class="data-table">
                  <thead>
                    <tr>
                      <th>Precinct / District</th>
                      <th>Primary Corridor</th>
                      <th>Sector &amp; Typology</th>
                      <th>Key Anchors &amp; Infrastructure</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>${bzRows}</tbody>
                </table>
              </div>
            </div>`
          : "";

        return `
          <article class="nb-entry" id="${esc(d.division_id || "")}">
            <h3 class="nb-h2">${formatDualName(d.name, d.local_name)}${hasValue(d.un_locode) ? ` (${esc(d.un_locode)})` : ""}</h3>
            ${hasValue(d.summary) ? `<p class="nb-summary">${esc(d.summary)}</p>` : ""}
            ${sec01}
            ${sec02}
            ${sec03}
            ${sec04}
          </article>`;
      })
      .join("");

    return `
      <div class="spatial-subblock" id="zone_final">
        <h2 class="zone-h1">${formatDualName(zf.name || "Port Zone", zf.local_name)}</h2>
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

  /* ==========================================================================
     TRANSIT REFERENCE DRAWERS (Gateways, Interchanges, Blueprint)
     ========================================================================== */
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
Processed and analyzed in code
