function renderAerotropolis(aero) {
    if (!hasValue(aero)) return "";
    const divs = Array.isArray(aero.divisions) ? aero.divisions : [];
    const divsHtml = divs
      .map((d) => {
        const terms = (d.terminals || [])
          .map(
            (t) => `
            <div class="editorial-block">
              <div class="editorial-block-title">${esc(t.name)} ${t.status ? `• ${esc(t.status)}` : ""}</div>
              ${hasValue(t.specs) ? `<p class="nb-summary">${esc(t.specs)}</p>` : ""}
              ${(t.levels || [])
                .map((l) => `<p class="metric-item"><span class="metric-key">${esc(l.level)}:</span>${esc(l.functions)} <em>(${esc(l.status)})</em></p>`)
                .join("")}
            </div>`
          )
          .join("");

        const gtc = (d.gtc_stack || [])
          .map(
            (g) =>
              `<p class="metric-item"><span class="metric-key">${esc(g.level)} (${esc(g.elevation)}):</span>${esc((g.modes || []).join(" • "))} <em>[${esc(g.status)}]</em></p>`
          )
          .join("");

        const corridors = (d.corridors || [])
          .map(
            (c) => `
            <div class="nb-meta-list">
              <p><strong>${esc(c.corridor_name)}</strong> ${hasValue(c.local_name) ? `(${esc(c.local_name)})` : ""}${hasValue(c.specs) ? ` — ${esc(c.specs)}` : ""}</p>
              <ul>${(c.precincts || [])
                .map(
                  (p) =>
                    `<li><strong>${esc(p.name)}:</strong> ${esc(p.sector)} — Anchors: ${esc((p.anchors || []).join(", "))} <em>[${esc(p.status)}]</em></li>`
                )
                .join("")}</ul>
            </div>`
          )
          .join("");

        return `
          <article class="nb-entry" id="${esc(d.division_id || "")}">
            <h4>${esc(d.name)} ${hasValue(d.iata_icao) ? `(${esc(d.iata_icao)})` : ""}</h4>
            <div class="nb-local">${esc(d.local_name || "")}</div>
            ${terms}
            ${gtc ? `<div class="editorial-block"><div class="editorial-block-title">GTC Multi-Level Stack</div>${gtc}</div>` : ""}
            ${corridors}
          </article>`;
      })
      .join("");

    return `
      <div class="spatial-subblock" id="aerotropolis">
        <h3>${esc(aero.name || "Aerotropolis")} ${hasValue(aero.zone_code) ? `(${esc(aero.zone_code)})` : ""}</h3>
        ${hasValue(aero.overview) ? `<p class="section-intro">${esc(aero.overview)}</p>` : ""}
        ${divsHtml}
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
                  `<div class="metric-item"><span class="metric-key">${esc(METRIC_LABELS[k] || k)}:</span>${esc(v)}</div>`
              )
              .join("");

            const clusters = (nb.business_clusters || [])
              .map(
                (cl) =>
                  `<li><strong>${esc(cl.block)}</strong> (${esc(cl.sector || "")}): ${esc((cl.occupants || []).join(", "))}</li>`
              )
              .join("");

            const anchors = Object.entries(nb.civic_anchors || {})
              .filter(([, arr]) => Array.isArray(arr) && arr.length)
              .map(([k, arr]) => `<p><strong>${esc(k)}:</strong> ${esc(arr.join(" • "))}</p>`)
              .join("");

            return `
              <article class="nb-entry" id="${esc(nb.nb_id || "")}">
                <h4>${esc(nb.name)}</h4>
                <div class="nb-local">${esc(nb.local_name || "")}</div>
                <p class="nb-summary">${esc(nb.summary || "")}</p>
                ${metricsHtml ? `<div class="editorial-block"><div class="editorial-block-title">Ward Sourcing &amp; Asset Metrics</div><div class="metrics-grid">${metricsHtml}</div></div>` : ""}
                ${clusters ? `<div class="nb-meta-list"><p><strong>Business Clusters:</strong></p><ul>${clusters}</ul></div>` : ""}
                ${anchors ? `<div class="nb-meta-list">${anchors}</div>` : ""}
              </article>`;
          })
          .join("");

        return `
          <div class="spatial-subblock" id="${esc(z.zone_id || "")}">
            <h3>${esc(z.zone_code ? z.zone_code + " — " : "")}${esc(z.name)}</h3>
            <div class="nb-local">${esc(z.local_name || "")}</div>
            ${nbs || `<p class="empty-state">No neighbourhoods in this zone yet.</p>`}
          </div>`;
      })
      .join("");
  }

  function renderZoneFinal(zf) {
    if (!hasValue(zf)) return "";
    const divs = (zf.divisions || [])
      .map(
        (d) => `
        <article class="nb-entry" id="${esc(d.division_id || "")}">
          <h4>${esc(d.name)} ${hasValue(d.un_locode) ? `(${esc(d.un_locode)})` : ""}</h4>
          <div class="nb-local">${esc(d.local_name || "")}</div>
          ${(d.business_zones || [])
            .map(
              (bz) =>
                `<p class="metric-item"><span class="metric-key">${esc(bz.precinct)}:</span>${esc(bz.sector)} — ${esc((bz.anchors || []).join(", "))}</p>`
            )
            .join("")}
        </article>`
      )
      .join("");

    return `
      <div class="spatial-subblock" id="zone_final">
        <h3>${esc(zf.name || "Final / Port Zone")}</h3>
        ${hasValue(zf.overview) ? `<p class="section-intro">${esc(zf.overview)}</p>` : ""}
        ${divs}
      </div>`;
  }
