/* =========================================================================
   RADAR MACRO-FISCAL DIARIO (data/radar_diario.json + BanRep SDMX + TRM 30d)
   ========================================================================= */
(function (global) {
  function escapeHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function initRadar(state, onRadarLoaded) {
    // Radar Diario (data/radar_diario.json)

    function safeExternalUrl(url) {
      var u = String(url || '').trim();
      return /^https?:\/\//i.test(u) ? u : '#';
    }

    function formatRadarNumber(val, decimals) {
      var n = Number(val);
      if (!isFinite(n)) return '—';
      return n.toLocaleString('es-CO', {
        minimumFractionDigits: decimals,
        maximumFractionDigits: decimals
      });
    }

    function renderRadarNews() {
      var grid = document.getElementById('rNewsGrid');
      var countEl = document.getElementById('rNewsCount');
      var pillsEl = document.getElementById('rCatPills');
      if (!state.radarData) return;

      var items = Array.isArray(state.radarData.pulso_prensa) ? state.radarData.pulso_prensa : [];
      var cats = ['Todas'];
      items.forEach(function (n) {
        if (n.categoria && cats.indexOf(n.categoria) === -1) cats.push(n.categoria);
      });

      pillsEl.innerHTML = cats.map(function (c) {
        var active = state.radarCat === c ? ' active' : '';
        return '<button type="button" class="pill-btn r-cat-btn' + active + '" data-cat="' + escapeHtml(c) + '">' + escapeHtml(c) + '</button>';
      }).join('');

      var q = (state.radarSearch || '').trim().toLowerCase();
      var filtered = items.filter(function (n) {
        var matchCat = state.radarCat === 'Todas' || n.categoria === state.radarCat;
        var matchQ = !q || (n.titular || '').toLowerCase().indexOf(q) !== -1 || (n.medio || '').toLowerCase().indexOf(q) !== -1;
        return matchCat && matchQ;
      });

      countEl.textContent = filtered.length + ' de ' + items.length + ' titulares';
      if (!filtered.length) {
        grid.innerHTML = '<div style="grid-column:1/-1; font-size:0.84rem; color:var(--text-muted); padding:10px 0;">No hay titulares que coincidan con el filtro seleccionado.</div>';
        return;
      }

      grid.innerHTML = filtered.map(function (n) {
        var imp = n.impacto_bolsillo || 'Informativo';
        var impCls = imp === 'Alto' ? 'badge-red' : (imp === 'Medio' ? 'badge-amber' : 'badge-navy');
        var href = safeExternalUrl(n.url);
        return (
          '<article class="radar-news-card">' +
            '<div>' +
              '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">' +
                '<span class="badge badge-emerald">' + escapeHtml(n.categoria || 'Economía') + '</span>' +
                '<span class="badge ' + impCls + '">Impacto: ' + escapeHtml(imp) + '</span>' +
              '</div>' +
              '<a class="radar-news-title" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(n.titular || 'Sin titular') + '</a>' +
            '</div>' +
            '<div class="radar-news-meta">' +
              '<strong>' + escapeHtml(n.medio || 'Fuente') + '</strong>' +
              '<span>' + escapeHtml(n.fecha || '') + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function renderTrm30dChart(historico) {
      var wrap = document.getElementById('rTrmSvgWrap');
      var detail = document.getElementById('rTrmChartDetail');
      var rangeTxt = document.getElementById('rTrmRangeTxt');
      var badgeEl = document.getElementById('rTrm30dBadge');
      if (!wrap || !detail) return;

      var pts = Array.isArray(historico) ? historico.filter(function (p) { return p && isFinite(Number(p.valor)); }) : [];
      if (pts.length < 2) {
        wrap.innerHTML = '<div style="font-size:0.82rem; color:var(--text-muted); padding:8px 0;">Aún no hay suficientes días en la serie histórica de TRM.</div>';
        return;
      }

      var vals = pts.map(function (p) { return Number(p.valor); });
      var minV = Math.min.apply(null, vals);
      var maxV = Math.max.apply(null, vals);
      var avgV = vals.reduce(function (a, b) { return a + b; }, 0) / vals.length;
      var firstV = vals[0], lastV = vals[vals.length - 1];
      var pct30 = firstV ? ((lastV - firstV) / firstV) * 100 : 0;

      if (rangeTxt) {
        rangeTxt.textContent = 'Mín: $' + formatRadarNumber(minV, 2) + ' · Prom: $' + formatRadarNumber(avgV, 2) + ' · Máx: $' + formatRadarNumber(maxV, 2);
      }
      if (badgeEl) {
        badgeEl.textContent = (pct30 >= 0 ? '+' : '') + formatRadarNumber(pct30, 2) + '% (' + pts.length + ' días)';
        badgeEl.className = 'badge ' + (pct30 > 0 ? 'badge-amber' : 'badge-emerald');
      }

      var padV = Math.max(15, (maxV - minV) * 0.15);
      var yMin = minV - padV, yMax = maxV + padV;
      var W = 680, H = 210, padL = 62, padR = 18, padT = 16, padB = 30;
      var plotW = W - padL - padR, plotH = H - padT - padB;

      function xAt(i) { return padL + (i / (pts.length - 1)) * plotW; }
      function yAt(v) { return padT + plotH - ((v - yMin) / Math.max(1, yMax - yMin)) * plotH; }

      var linePts = pts.map(function (p, i) { return xAt(i).toFixed(1) + ',' + yAt(Number(p.valor)).toFixed(1); }).join(' ');
      var areaPts = padL + ',' + (padT + plotH) + ' ' + linePts + ' ' + (padL + plotW) + ',' + (padT + plotH);

      var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Curva TRM últimos 30 días">';
      svg += '<defs><linearGradient id="trmGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#0d9488" stop-opacity="0.28"/><stop offset="100%" stop-color="#0d9488" stop-opacity="0.02"/></linearGradient></defs>';

      // Grid horizontal (mín, prom, máx)
      [minV, avgV, maxV].forEach(function (gv, gi) {
        var gy = yAt(gv);
        svg += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="' + (gi === 1 ? '#94a3b8' : '#e2e8f0') + '" stroke-dasharray="' + (gi === 1 ? '4 4' : 'none') + '" stroke-width="1" />';
        svg += '<text x="' + (padL - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" fill="#64748b">$' + Math.round(gv).toLocaleString('es-CO') + '</text>';
      });

      svg += '<polygon points="' + areaPts + '" fill="url(#trmGrad)" />';
      svg += '<polyline points="' + linePts + '" fill="none" stroke="#0d9488" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round" />';

      // Etiquetas de fechas (inicio, mitad, fin)
      [0, Math.floor((pts.length - 1) / 2), pts.length - 1].forEach(function (ti) {
        svg += '<text x="' + xAt(ti) + '" y="' + (H - 8) + '" text-anchor="middle" font-size="10" fill="#64748b">' + escapeHtml(pts[ti].fecha.slice(5)) + '</text>';
      });

      // Puntos interactivos
      pts.forEach(function (p, i) {
        var cx = xAt(i), cy = yAt(Number(p.valor));
        svg += '<g class="trm-pt" data-i="' + i + '" style="cursor:pointer;">';
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="10" fill="transparent" />';
        svg += '<circle cx="' + cx + '" cy="' + cy + '" r="' + (i === pts.length - 1 ? '4.5' : '2.8') + '" fill="' + (i === pts.length - 1 ? '#0f2942' : '#0d9488') + '" stroke="#ffffff" stroke-width="1.5" />';
        svg += '</g>';
      });
      svg += '</svg>';
      wrap.innerHTML = svg;

      function showTrmPt(i) {
        var p = pts[i];
        if (!p) return;
        var diffStart = Number(p.valor) - firstV;
        detail.innerHTML =
          '<span><strong>Fecha: ' + escapeHtml(p.fecha) + '</strong></span>' +
          '<span>TRM Oficial: <strong>$' + formatRadarNumber(p.valor, 2) + '</strong> (' + (diffStart >= 0 ? '+' : '') + '$' + formatRadarNumber(diffStart, 2) + ' vs. inicio del periodo)</span>';
      }

      wrap.querySelectorAll('.trm-pt').forEach(function (el) {
        var idx = parseInt(el.getAttribute('data-i'), 10);
        el.addEventListener('mouseenter', function () { showTrmPt(idx); });
        el.addEventListener('click', function () { showTrmPt(idx); });
      });
      showTrmPt(pts.length - 1);
    }

    function renderRadarOficiales() {
      var grid = document.getElementById('rOficialGrid');
      var countEl = document.getElementById('rOficialCount');
      var pillsEl = document.getElementById('rOficialPills');
      if (!state.radarData || !grid) return;

      var items = Array.isArray(state.radarData.boletines_oficiales) ? state.radarData.boletines_oficiales : [];
      var ents = ['Todas'];
      items.forEach(function (b) {
        if (b.entidad && ents.indexOf(b.entidad) === -1) ents.push(b.entidad);
      });

      pillsEl.innerHTML = ents.map(function (ent) {
        var active = state.radarOficialEnt === ent ? ' active' : '';
        return '<button type="button" class="pill-btn r-of-btn' + active + '" data-ent="' + escapeHtml(ent) + '">' + escapeHtml(ent) + '</button>';
      }).join('');

      var filtered = items.filter(function (b) {
        return state.radarOficialEnt === 'Todas' || b.entidad === state.radarOficialEnt;
      });

      countEl.textContent = filtered.length + ' de ' + items.length + ' comunicados';
      if (!filtered.length) {
        grid.innerHTML = '<div style="grid-column:1/-1; font-size:0.84rem; color:var(--text-muted); padding:10px 0;">No hay comunicados oficiales para esta entidad todavía.</div>';
        return;
      }

      grid.innerHTML = filtered.map(function (b) {
        var href = safeExternalUrl(b.url);
        return (
          '<article class="radar-news-card">' +
            '<div>' +
              '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:8px;">' +
                '<span class="badge badge-navy">' + escapeHtml(b.entidad || 'Oficial') + '</span>' +
                '<span class="badge badge-emerald">' + escapeHtml(b.area || 'Institucional') + '</span>' +
              '</div>' +
              '<a class="radar-news-title" href="' + escapeHtml(href) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(b.titular || 'Documento oficial') + '</a>' +
            '</div>' +
            '<div class="radar-news-meta">' +
              '<strong>Fuente verificada</strong>' +
              '<span>' + escapeHtml(b.fecha || '') + '</span>' +
            '</div>' +
          '</article>'
        );
      }).join('');
    }

    function renderRadar(data) {
      state.radarData = data;
      document.getElementById('radarErrorBox').style.display = 'none';

      var upd = data.ultima_actualizacion || '';
      var updFmt = upd;
      if (upd) {
        var d = new Date(upd);
        if (!isNaN(d.getTime())) {
          updFmt = d.toLocaleString('es-CO', { dateStyle: 'long', timeStyle: 'short' });
        }
      }
      document.getElementById('radarUpdatedTxt').textContent = 'Última actualización: ' + (updFmt || 'Sin fecha');

      var macro = data.indicadores_macro || {};
      var trm = macro.trm || {};
      var ipc = macro.inflacion_anual_ipc || {};
      var banrep = macro.tasa_banrep || {};

      if (trm.valor) {
        var trmTxt = '$' + formatRadarNumber(trm.valor, 2);
        document.getElementById('rTrmVal').textContent = trmTxt;
        var varStr = trm.variacion_dia || '0.00%';
        var trmVarEl = document.getElementById('rTrmVar');
        trmVarEl.textContent = varStr;
        trmVarEl.className = 'badge ' + (String(varStr).indexOf('-') === 0 ? 'badge-emerald' : 'badge-amber');
        document.getElementById('rTrmSub').textContent = 'Vigencia ' + (trm.vigencia || '—') + ' · ' + (trm.fuente || 'Datos Abiertos');

        var headerTrmWrap = document.getElementById('headerTrmWrap');
        var headerTrmVal = document.getElementById('headerTrmVal');
        if (headerTrmWrap && headerTrmVal) {
          headerTrmVal.textContent = trmTxt + ' (' + varStr + ')';
          headerTrmWrap.style.display = 'inline';
        }
      }

      document.getElementById('rIpcVal').textContent = ipc.valor != null ? formatRadarNumber(ipc.valor, 2) + '%' : '—';
      document.getElementById('rIpcSub').textContent = (ipc.periodo || 'DANE') + ' · Meta BanRep: ' + (ipc.meta_banrep != null ? formatRadarNumber(ipc.meta_banrep, 1) + '%' : '3,0%');

      document.getElementById('rBanrepVal').textContent = banrep.valor != null ? formatRadarNumber(banrep.valor, 2) + '%' : '—';
      document.getElementById('rBanrepSub').textContent = banrep.fecha ? ('Vigencia ' + banrep.fecha + ' · BanRep SDMX') : ('Próxima reunión: ' + (banrep.proxima_reunion || '—'));

      // Indicadores Diarios Banco de la República (API SDMX)
      var sdmxGrid = document.getElementById('rSdmxGrid');
      var sdmx = data.indicadores_banrep_sdmx || {};
      var sdmxKeys = ['uvr', 'dtf', 'tib', 'colcap'];
      if (sdmxGrid) {
        var sdmxCards = sdmxKeys.filter(function (k) { return sdmx[k]; }).map(function (k) {
          var it = sdmx[k];
          var valTxt = it.unidad === 'COP'
            ? ('$' + formatRadarNumber(it.valor, 2))
            : (it.unidad === '%' ? (formatRadarNumber(it.valor, 2) + '%') : formatRadarNumber(it.valor, 2));
          return (
            '<div class="kpi-card accent-emerald">' +
              '<div class="kpi-label"><span>' + escapeHtml(it.nombre) + '</span><span class="badge badge-emerald">SDMX</span></div>' +
              '<div class="kpi-value">' + valTxt + '</div>' +
              '<div class="kpi-sub">Vigencia ' + escapeHtml(it.fecha || '—') + ' · BanRep</div>' +
            '</div>'
          );
        });
        sdmxGrid.innerHTML = sdmxCards.length ? sdmxCards.join('') : '<div style="grid-column:1/-1; font-size:0.82rem; color:var(--text-muted);">Cargando series SDMX del Banco de la República...</div>';
      }

      document.getElementById('rUvtVal').textContent = macro.uvt_vigente ? '$' + formatRadarNumber(macro.uvt_vigente, 0) : '$52.374';
      var smlmvFormatted = macro.smlmv_vigente ? '$' + formatRadarNumber(macro.smlmv_vigente, 0) : '$1.750.905';
      var rSmlmvValEl = document.getElementById('rSmlmvVal');
      if (rSmlmvValEl) rSmlmvValEl.textContent = smlmvFormatted;
      var headerSmlmvEl = document.getElementById('headerSmlmvVal');
      if (headerSmlmvEl) headerSmlmvEl.textContent = smlmvFormatted;
      document.getElementById('rSmlmvSub').textContent = 'Mensual vigente · ' + (macro.smlmv_vigente && macro.uvt_vigente ? (macro.smlmv_vigente / macro.uvt_vigente).toFixed(1) + ' UVT' : 'Colombia 2026');

      // Mercado Laboral Oficial (DANE GEIH via Croma MCP)
      var daneGrid = document.getElementById('rDaneGrid');
      var dane = data.indicadores_dane_croma || {};
      var daneKeys = ['desempleo', 'ocupacion', 'participacion'];
      if (daneGrid) {
        var daneCards = daneKeys.filter(function (k) { return dane[k]; }).map(function (k) {
          var it = dane[k];
          var accent = k === 'desempleo' ? 'accent-amber' : 'accent-emerald';
          var linkHtml = it.url_oficial
            ? (' · <a href="' + escapeHtml(safeExternalUrl(it.url_oficial)) + '" target="_blank" rel="noopener noreferrer" style="color:var(--emerald-dark);">Anexo DANE</a>')
            : '';
          return (
            '<div class="kpi-card ' + accent + '">' +
              '<div class="kpi-label"><span>' + escapeHtml(it.nombre) + '</span><span class="badge badge-navy">' + escapeHtml(it.periodo || 'DANE') + '</span></div>' +
              '<div class="kpi-value">' + formatRadarNumber(it.valor, 2) + '%</div>' +
              '<div class="kpi-sub">Total nacional · DANE GEIH' + linkHtml + '</div>' +
            '</div>'
          );
        });
        daneGrid.innerHTML = daneCards.length ? daneCards.join('') : '<div style="grid-column:1/-1; font-size:0.82rem; color:var(--text-muted);">Sin datos de mercado laboral DANE cargados aún.</div>';
      }

      // Indicadores Multilaterales (Banco Mundial API)
      var wbGrid = document.getElementById('rWbGrid');
      var wb = data.indicadores_multilaterales || {};
      var wbKeys = ['crecimiento_pib', 'desempleo', 'inflacion_anual_wb', 'pib_per_capita_usd'];
      if (wbGrid) {
        var wbCards = wbKeys.filter(function (k) { return wb[k]; }).map(function (k) {
          var it = wb[k];
          var valTxt = it.unidad === 'USD' ? ('US$' + formatRadarNumber(it.valor, 0)) : (formatRadarNumber(it.valor, 2) + '%');
          return (
            '<div class="kpi-card accent-blue">' +
              '<div class="kpi-label"><span>' + escapeHtml(it.nombre) + '</span><span class="badge badge-navy">' + escapeHtml(it.anio) + '</span></div>' +
              '<div class="kpi-value">' + valTxt + '</div>' +
              '<div class="kpi-sub">' + escapeHtml(it.fuente || 'Banco Mundial') + '</div>' +
            '</div>'
          );
        });
        wbGrid.innerHTML = wbCards.length ? wbCards.join('') : '<div style="grid-column:1/-1; font-size:0.82rem; color:var(--text-muted);">Sin datos multilaterales cargados aún.</div>';
      }

      // Estado de verificación de fuentes oficiales
      var fStatusEl = document.getElementById('rFuentesStatus');
      var fMap = data.fuentes_verificadas || {};
      if (fStatusEl) {
        fStatusEl.innerHTML = Object.keys(fMap).map(function (k) {
          var ok = fMap[k] === 'OK';
          return '<span class="badge ' + (ok ? 'badge-emerald' : 'badge-amber') + '">' + escapeHtml(k) + ': ' + escapeHtml(fMap[k]) + '</span>';
        }).join('');
      }

      var leg = data.estado_legislativo || {};
      document.getElementById('rEtapaActual').textContent = leg.etapa_actual || '—';
      document.getElementById('rProximoHito').textContent = leg.proximo_hito || '—';
      var congEl = document.getElementById('rCongresoLive');
      if (congEl && leg.ultimo_registro_congreso && leg.ultimo_registro_congreso.titular) {
        var rc = leg.ultimo_registro_congreso;
        congEl.style.display = 'block';
        congEl.innerHTML = '<strong>Último documento oficial del Congreso (' + escapeHtml(rc.fecha || '') + '):</strong> <a href="' + escapeHtml(safeExternalUrl(rc.url)) + '" target="_blank" rel="noopener noreferrer" style="color:var(--navy); font-weight:700;">' + escapeHtml(rc.titular) + '</a>';
      }
      var gacWrap = document.getElementById('rGacetaWrap');
      var gacGrid = document.getElementById('rGacetaGrid');
      var gacItems = Array.isArray(data.gaceta_congreso) ? data.gaceta_congreso : [];
      if (gacWrap && gacGrid && gacItems.length) {
        gacWrap.style.display = 'block';
        gacGrid.innerHTML = gacItems.map(function (g) {
          return (
            '<article class="radar-news-card">' +
              '<div>' +
                '<div style="display:flex; flex-wrap:wrap; gap:6px; margin-bottom:6px;">' +
                  '<span class="badge badge-navy">Gaceta ' + escapeHtml(g.gaceta) + '</span>' +
                  '<span class="badge badge-emerald">' + escapeHtml(g.camara || 'Congreso') + ' · ' + escapeHtml(g.tipo || '') + '</span>' +
                '</div>' +
                '<a class="radar-news-title" href="' + escapeHtml(safeExternalUrl(g.url)) + '" target="_blank" rel="noopener noreferrer">' + escapeHtml(g.titulo) + '</a>' +
                (g.resumen ? '<div style="font-size:0.74rem; color:var(--text-muted); margin-top:4px; line-height:1.35;">' + escapeHtml(g.resumen) + '</div>' : '') +
              '</div>' +
              '<div class="radar-news-meta"><strong>Imprenta Nacional</strong><span>' + escapeHtml(g.fecha) + '</span></div>' +
            '</article>'
          );
        }).join('');
      }

      var alertas = Array.isArray(leg.alertas_verificacion) ? leg.alertas_verificacion : [];
      document.getElementById('rAlertasList').innerHTML = alertas.map(function (a) {
        return '<li class="radar-alert-item"><strong>Alerta de verificación:</strong> ' + escapeHtml(a) + '</li>';
      }).join('');

      renderTrm30dChart(data.historico_trm_30d);
      renderRadarOficiales();
      renderRadarNews();
      if (typeof onRadarLoaded === 'function') onRadarLoaded();
    }

    function loadRadar() {
      var errBox = document.getElementById('radarErrorBox');
      var updEl = document.getElementById('radarUpdatedTxt');
      updEl.textContent = 'Cargando datos de data/radar_diario.json...';
      fetch('data/radar_diario.json?t=' + Date.now(), { cache: 'no-store' })
        .then(function (resp) {
          if (!resp.ok) throw new Error('HTTP ' + resp.status);
          return resp.json();
        })
        .then(function (data) { renderRadar(data); })
        .catch(function (err) {
          updEl.textContent = 'No se pudo cargar data/radar_diario.json';
          errBox.style.display = 'block';
          errBox.innerHTML =
            '<strong>No se pudieron leer los datos del Radar Diario (' + escapeHtml(err.message) + ').</strong><br />' +
            'Si abriste <code>index.html</code> directamente desde el archivo local (<code>file://</code>), el navegador bloquea la lectura de JSON por seguridad. ' +
            'Ábrelo con un servidor local (<code>python3 -m http.server 8000</code> y entra a <code>http://localhost:8000</code>) o desde GitHub Pages.';
        });
    }

    var rOfPills = document.getElementById('rOficialPills');
    if (rOfPills) {
      rOfPills.addEventListener('click', function (e) {
        var b = e.target.closest('.r-of-btn');
        if (b) { state.radarOficialEnt = b.getAttribute('data-ent'); renderRadarOficiales(); }
      });
    }
    document.getElementById('rCatPills').addEventListener('click', function (e) {
      var b = e.target.closest('.r-cat-btn');
      if (b) { state.radarCat = b.getAttribute('data-cat'); renderRadarNews(); }
    });
    document.getElementById('rSearch').addEventListener('input', function () {
      state.radarSearch = this.value;
      renderRadarNews();
    });
    document.getElementById('radarReloadBtn').addEventListener('click', loadRadar);


    return { loadRadar: loadRadar };
  }

  global.ObsRadar = {
    escapeHtml: escapeHtml,
    init: initRadar
  };
})(window);
