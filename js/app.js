/* =========================================================================
   APLICACIÓN PRINCIPAL — Observatorio Ciudadano Colombia
   ========================================================================= */
document.addEventListener('DOMContentLoaded', function () {
  var F = window.ObsFiscal;
  var UVT_2026 = F.UVT_2026;
  var SMLMV_2026 = F.SMLMV_2026;
  var SMLMV_2027 = F.SMLMV_2027 || 1927746;
  var AUX_TRANS_2026 = F.AUX_TRANS_2026 || 249095;
  var AUX_TRANS_2027 = F.AUX_TRANS_2027 || 294254;
  var VERSION_META = F.VERSION_META;
  var safeNum = F.safeNum;
  var fmtCOP = F.fmtCOP;
  var fmtDec = F.fmtDec;
  var rentaArt241 = F.rentaArt241;
  var tasaSalud = F.tasaSalud;
  var calcularPersona = F.calcularPersona;
  var escapeHtml = window.ObsRadar.escapeHtml;

  var state = {
    version: 'debate1',
    tab: 'presupuesto',
    bVinc: 'asalariado',
    pVinc: 'asalariado',
    pDep: 0,
    vVinc: 'asalariado',
    vVeh: 'electrico',
    activeProf: 0,
    eSec: 'general',
    compCat: 'Todos',
    compSearch: '',
    labTab: 'politica',
    glossSearch: '',
    facturas: [],
    lastPersonaTotal: 0,
    lastFacturasTax: 0,
    radarData: null,
    radarCat: 'Todas',
    radarSearch: '',
    radarOficialEnt: 'Todas'
  };


  /* =====================================================================
     3. PESTAÑA 1: SIMULADOR PERSONAS (HOY)
     ===================================================================== */
  var SALUD_TRAMOS = [
    { min: 0, max: 2, lbl: 'Hasta $3.501.810', ref: '≤ 2 SMLMV', v: '4,0%', r: '4,0%', p: '4,0%' },
    { min: 2, max: 3, lbl: '$3.501.811 – $5.252.715', ref: '2 – 3 SMLMV', v: '4,0%', r: '5,5%', p: '4,0%' },
    { min: 3, max: 4, lbl: '$5.252.716 – $7.003.620', ref: '3 – 4 SMLMV', v: '4,0%', r: '5,5%', p: '4,5%' },
    { min: 4, max: 5, lbl: '$7.003.621 – $8.754.525', ref: '4 – 5 SMLMV', v: '4,0%', r: '6,0%', p: '5,0%' },
    { min: 5, max: 10, lbl: '$8.754.526 – $17.509.050', ref: '5 – 10 SMLMV', v: '4,0%', r: '6,5%', p: '5,5%' },
    { min: 10, max: 15, lbl: '$17.509.051 – $26.263.575', ref: '10 – 15 SMLMV', v: '4,0%', r: '7,0%', p: '6,0%' },
    { min: 15, max: 20, lbl: '$26.263.576 – $35.018.100', ref: '15 – 20 SMLMV', v: '4,0%', r: '7,5%', p: '6,5%' },
    { min: 20, max: Infinity, lbl: 'Más de $35.018.100', ref: '> 20 SMLMV', v: '4,0%', r: '8,0%', p: '6,5%' }
  ];
  var SALUD_TRAMOS_INDEP = [
    { min: 0, max: 2, lbl: 'IBC hasta $3.501.810', ref: '≤ 2 SMLMV', v: '12,5%', r: '12,5%', p: '12,5%' },
    { min: 2, max: 4, lbl: 'IBC $3.501.811 – $7.003.620', ref: '2 – 4 SMLMV', v: '12,5%', r: '13,0%', p: '13,0%' },
    { min: 4, max: 5, lbl: 'IBC $7.003.621 – $8.754.525', ref: '4 – 5 SMLMV', v: '12,5%', r: '13,5%', p: '13,5%' },
    { min: 5, max: 10, lbl: 'IBC $8.754.526 – $17.509.050', ref: '5 – 10 SMLMV', v: '12,5%', r: '14,0%', p: '14,0%' },
    { min: 10, max: 15, lbl: 'IBC $17.509.051 – $26.263.575', ref: '10 – 15 SMLMV', v: '12,5%', r: '14,5%', p: '14,5%' },
    { min: 15, max: 20, lbl: 'IBC $26.263.576 – $35.018.100', ref: '15 – 20 SMLMV', v: '12,5%', r: '15,0%', p: '15,0%' },
    { min: 20, max: Infinity, lbl: 'IBC más de $35.018.100', ref: '> 20 SMLMV', v: '12,5%', r: '15,5%', p: '15,5%' }
  ];
  var RESUMEN_SALARIOS = [1750905, 3500000, 4000000, 4500000, 6000000, 7000000, 10000000, 15000000];

  function renderPersonas() {
    var sal = safeNum(document.getElementById('pSalarioInput').value);
    var params = {
      sal: sal,
      vinc: state.pVinc,
      ded: safeNum(document.getElementById('pDedInput').value),
      dep: state.pDep,
      cdtInt: safeNum(document.getElementById('pCdtInput').value),
      remMes: safeNum(document.getElementById('pRemInput').value)
    };
    var rVig = calcularPersona(params, 'vigente');
    var rSel = calcularPersona(params, state.version);
    state.lastPersonaTotal = rSel.rentaCOP + rSel.saludAnual + rSel.remTax;

    document.getElementById('pSalarioEquiv').innerHTML =
      '<span>Bruto anual: <strong>' + fmtCOP(rSel.bruto) + '</strong></span>' +
      '<span>Ref: ' + fmtDec(sal / SMLMV_2026, 2) + ' SMLMV · ' + fmtDec(rSel.bruto / UVT_2026, 0) + ' UVT</span>';

    // Nota explicativa de Dependientes (evita confusión en escenarios de reforma)
    var depNoteEl = document.getElementById('pDepNote');
    if (depNoteEl) {
      if (state.version === 'vigente') {
        depNoteEl.innerHTML = '<span>En <strong>Norma Vigente</strong> cada dependiente descuenta 72 UVT (' + fmtCOP(72 * UVT_2026) + '/año).</span>';
      } else {
        depNoteEl.innerHTML = '<span style="color:#92400e;"><strong>Ojo:</strong> en el texto de la reforma (' + VERSION_META[state.version].name + ') se elimina la deducción adicional por dependientes; por eso al cambiar este número el impuesto no baja en este escenario.</span>';
      }
    }

    var dRenta = rSel.rentaCOP - rVig.rentaCOP;
    document.getElementById('pKpiRenta').textContent = fmtCOP(rSel.rentaCOP);
    var elDR = document.getElementById('pKpiRentaDiff');
    elDR.textContent = dRenta === 0 ? 'Sin cambio vs. Vigente' : (dRenta > 0 ? '+' : '') + fmtCOP(dRenta) + ' vs. Vigente';
    elDR.className = 'kpi-sub ' + (dRenta > 0 ? 'text-red' : dRenta < 0 ? 'text-emerald' : '');

    document.getElementById('pKpiSaludPct').textContent = fmtDec(rSel.tSal * 100, 1) + '%';
    document.getElementById('pKpiSalud').textContent = fmtCOP(rSel.saludMes) + '/mes';
    document.getElementById('pKpiSaludAnual').textContent = 'Anual: ' + fmtCOP(rSel.saludAnual);

    document.getElementById('pKpiDeclBadge').innerHTML = rSel.declara
      ? '<span class="badge badge-amber">SÍ debes declarar renta</span>'
      : '<span class="badge badge-emerald">NO estás obligado</span>';
    document.getElementById('pKpiDeclSub').textContent =
      'Tope: ' + fmtCOP(rSel.topeDeclCOP) + '/año (' + rSel.topeDeclUVT + ' UVT)';

    var impTot = dRenta + (rSel.saludAnual - rVig.saludAnual) + (rSel.remTax - rVig.remTax);
    var elImp = document.getElementById('pKpiImpacto');
    elImp.textContent = (impTot > 0 ? '+' : '') + fmtCOP(impTot);
    elImp.className = 'kpi-value ' + (impTot > 0 ? 'text-red' : impTot < 0 ? 'text-emerald' : '');

    // Resumen en palabras simples (traducción ciudadana)
    var plainBox = document.getElementById('pPlainBox');
    var plainList = document.getElementById('pPlainList');
    if (plainBox && plainList) {
      plainBox.classList.toggle('negative', impTot > 500);
      var pisoCOP = state.version === 'vigente' ? 1090 * UVT_2026 : 720 * UVT_2026;
      var txtDecl = rSel.declara
        ? '• <strong>Declaración:</strong> Sí te toca presentar declaración porque tus ingresos anuales (' + fmtCOP(rSel.bruto) + ') superan el tope de ' + fmtCOP(rSel.topeDeclCOP) + ' (recuerda: <em>declarar no siempre significa pagar</em>).'
        : '• <strong>Declaración:</strong> No estás obligado a declarar renta porque tus ingresos anuales (' + fmtCOP(rSel.bruto) + ') están por debajo del tope de ' + fmtCOP(rSel.topeDeclCOP) + '.';
      var txtRenta = rSel.rentaCOP > 0
        ? '• <strong>Impuesto de renta:</strong> Pagarías <strong>' + fmtCOP(rSel.rentaCOP) + ' al año</strong> (~' + fmtCOP(rSel.rentaCOP / 12) + '/mes). Solo se cobra sobre lo que excede el piso exento de ' + fmtCOP(pisoCOP) + ', nunca sobre todo tu salario.'
        : '• <strong>Impuesto de renta:</strong> Pagas <strong>$0 de renta</strong> porque después de restar salud, pensión y beneficios, tu base gravable (' + fmtCOP(rSel.rlgCOP) + ') queda por debajo del piso exento (' + fmtCOP(pisoCOP) + ').';
      var txtCambio = state.version === 'vigente'
        ? '• <strong>Escenario actual:</strong> Estás viendo las reglas que rigen hoy (Ley 2277). Cambia el escenario arriba para comparar con la reforma.'
        : (impTot > 500
          ? '• <strong>Diferencia frente a hoy:</strong> En <strong>' + VERSION_META[state.version].name + '</strong> pagarías <strong>' + fmtCOP(impTot) + ' más al año</strong> (~' + fmtCOP(impTot / 12) + '/mes) sumando renta, salud y remesas.'
          : '• <strong>Diferencia frente a hoy:</strong> En <strong>' + VERSION_META[state.version].name + '</strong> tu carga tributaria y de salud <strong>no sube</strong> frente a la ley actual.');
      plainList.innerHTML = '<li>' + txtDecl + '</li><li>' + txtRenta + '</li><li>' + txtCambio + '</li>';
    }

    // Barras CSS (incluyendo Renta + Salud + Remesas para consistencia total)
    document.getElementById('pChartBadge').textContent = VERSION_META[state.version].name;
    var cVig = rVig.rentaCOP + rVig.saludAnual + rVig.remTax;
    var cSel = rSel.rentaCOP + rSel.saludAnual + rSel.remTax;
    var mx = Math.max(cVig, cSel, 1);
    document.getElementById('pBarVigTxt').textContent = fmtCOP(cVig);
    document.getElementById('pBarSelTxt').textContent = fmtCOP(cSel);
    document.getElementById('pBarVig').style.width = Math.round((cVig / mx) * 100) + '%';
    document.getElementById('pBarSel').style.width = Math.round((cSel / mx) * 100) + '%';

    // Depuración en lenguaje claro
    document.getElementById('pPisoBadge').textContent =
      state.version === 'vigente' ? 'Piso exento: $57.087.660 (1.090 UVT)' : 'Piso exento: $37.709.280 (720 UVT)';
    var depRows = [
      { l: '1. Lo que ganas en el año <span class="text-muted" style="font-size:0.72rem;">(salarios' + (state.pVinc === 'asalariado' ? ' + prima' : '') + ' + CDT)</span>', v: rSel.bruto },
      { l: '2. (-) Descuentos obligatorios <span class="text-muted" style="font-size:0.72rem;">(salud y pensión)</span>', v: rSel.saludAnual + rSel.pensAnual, neg: true },
      { l: '3. (=) Ingreso neto anual', v: rSel.neto },
      { l: '4. (-) Beneficios de ley <span class="text-muted" style="font-size:0.72rem;">(25% exento + deducciones)</span>', v: rSel.benef, neg: true },
      { l: '5. (=) Base final gravable (RLG) <span class="text-muted" style="font-size:0.72rem;">(sobre esto se calcula el impuesto)</span>', v: rSel.rlgCOP, hl: true },
      { l: '6. Impuesto de Renta a pagar al año <span style="opacity:0.85; font-size:0.72rem;">(~' + fmtCOP(rSel.rentaCOP / 12) + '/mes)</span>', v: rSel.rentaCOP, tot: true }
    ];
    document.getElementById('pDepBody').innerHTML = depRows.map(function (r) {
      var cls = r.tot ? 'total-row' : r.hl ? 'highlight-row' : '';
      var pre = r.neg ? '-' : '';
      return '<tr class="' + cls + '"><td>' + r.l + '</td><td class="text-right font-mono">' + pre + fmtCOP(r.v) + '</td><td class="text-right font-mono" style="opacity:0.75;">' + pre + fmtDec(r.v / UVT_2026, 1) + '</td></tr>';
    }).join('');

    // Tabla Salud (dinámica según Asalariado vs Independiente)
    var tramosSalud = state.pVinc === 'independiente' ? SALUD_TRAMOS_INDEP : SALUD_TRAMOS;
    document.getElementById('pSaludIbcTxt').textContent = (state.pVinc === 'independiente' ? 'Independiente (40%) · ' : 'Asalariado · ') + 'Tu base (IBC): ' + fmtCOP(rSel.ibc);
    document.getElementById('pSaludBody').innerHTML = tramosSalud.map(function (t) {
      var act = (t.min === 0 && rSel.sm <= t.max) || (rSel.sm > t.min && rSel.sm <= t.max);
      return '<tr class="' + (act ? 'highlight-row' : '') + '"><td>' + t.lbl + ' <span class="text-muted">(' + t.ref + ')</span>' + (act ? ' <span class="badge badge-emerald">Tu tramo</span>' : '') + '</td><td class="text-center font-mono">' + t.v + '</td><td class="text-center font-mono">' + t.r + '</td><td class="text-center font-mono text-emerald"><strong>' + t.p + '</strong></td></tr>';
    }).join('');

    // Tabla Resumen Salarios
    var lista = RESUMEN_SALARIOS.map(function (s) { return { sal: s, isU: Math.round(sal) === s }; });
    if (!lista.some(function (x) { return x.isU; }) && sal > 0) {
      lista.push({ sal: Math.round(sal), isU: true });
      lista.sort(function (a, b) { return a.sal - b.sal; });
    }
    document.getElementById('pResumenBody').innerHTML = lista.map(function (it) {
      var pB = Object.assign({}, params, { sal: it.sal, cdtInt: 0, remMes: 0 });
      var h = calcularPersona(pB, 'vigente');
      var s = calcularPersona(pB, state.version);
      var diffRenta = s.rentaCOP - h.rentaCOP;
      var exSMes = s.saludMes - h.saludMes;
      var exSAnual = s.saludAnual - h.saludAnual;
      var impAnual = diffRenta + exSAnual;
      var impMes = impAnual / 12;
      var smRef = fmtDec(it.sal / SMLMV_2026, 1) + ' SMLMV';
      var rentaSub = diffRenta === 0
        ? '<div style="font-size:0.68rem; color:var(--text-light);">Sin cambio</div>'
        : '<div style="font-size:0.68rem; color:' + (diffRenta > 0 ? 'var(--red)' : 'var(--emerald-dark)') + ';">' + (diffRenta > 0 ? '+' : '') + fmtCOP(diffRenta) + '/año</div>';
      return '<tr class="clickable-row ' + (it.isU ? 'highlight-row' : '') + '" data-pick="' + it.sal + '">' +
        '<td><strong>' + fmtCOP(it.sal) + '</strong>' + (it.isU ? ' <span class="badge badge-navy">Tu salario</span>' : '') + '<div style="font-size:0.68rem; color:var(--text-light);">' + smRef + '</div></td>' +
        '<td class="text-center">' + (s.declara ? '<span class="badge badge-amber">Sí</span>' : '<span class="badge badge-emerald">No</span>') + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(h.rentaCOP) + ' → <strong>' + fmtCOP(s.rentaCOP) + '</strong>' + rentaSub + '</td>' +
        '<td class="text-right font-mono ' + (exSMes > 0 ? 'text-red' : '') + '"><strong>' + (exSMes > 0 ? '+' : '') + fmtCOP(exSMes) + '/mes</strong><div style="font-size:0.68rem; color:var(--text-light);">' + (exSAnual > 0 ? '+' : '') + fmtCOP(exSAnual) + '/año</div></td>' +
        '<td class="text-right font-mono ' + (impMes > 0 ? 'text-red' : 'text-emerald') + '"><strong>' + (impMes > 0 ? '+' : '') + fmtCOP(impMes) + '/mes</strong><div style="font-size:0.68rem; color:var(--text-light);">' + (impMes > 0 ? 'Más pago promedio' : 'Sin alza') + '</div></td>' +
        '<td class="text-right font-mono ' + (impAnual > 0 ? 'text-red' : 'text-emerald') + '"><strong>' + (impAnual > 0 ? '+' : '') + fmtCOP(impAnual) + '/año</strong><div style="font-size:0.68rem; color:var(--text-light);">Renta + 12m salud</div></td></tr>';
    }).join('');

    renderMicroMacro();
  }

  /* =====================================================================
     4. PESTAÑA 2: MI VIDA FISCAL 2027-2030
     ===================================================================== */
  var PROFILES = [
    { name: 'Joven Profesional', meta: '$3,5M · Eléctrico', sal: 3500000, vinc: 'asalariado', veh: 'electrico', ext: 1200000, ent: 600000, rem: 0 },
    { name: 'Familia Clase Media', meta: '$7,5M conjuntos · Gasolina', sal: 7500000, vinc: 'asalariado', veh: 'gasolina', ext: 1500000, ent: 800000, rem: 0 },
    { name: 'Contratista OPS', meta: '$5,0M · Indep IBC 40%', sal: 5000000, vinc: 'independiente', veh: 'ninguno', ext: 600000, ent: 400000, rem: 0 },
    { name: 'Medios-Altos', meta: '$8,5M · Asalariado', sal: 8500000, vinc: 'asalariado', veh: 'gasolina', ext: 2500000, ent: 1200000, rem: 0 },
    { name: 'Hogar Remesas', meta: '$2,5M + $1,2M remesas', sal: 2500000, vinc: 'asalariado', veh: 'ninguno', ext: 400000, ent: 0, rem: 1200000 },
    { name: 'Pequeño Comerciante', meta: '$4,5M · Independiente', sal: 4500000, vinc: 'independiente', veh: 'gasolina', ext: 1000000, ent: 300000, rem: 0 }
  ];

  function renderProfiles() {
    document.getElementById('profilesGrid').innerHTML = PROFILES.map(function (p, i) {
      return '<button type="button" class="profile-card ' + (state.activeProf === i ? 'active' : '') + '" data-prof="' + i + '">' +
        '<div class="profile-name">' + p.name + '</div><div class="profile-meta">' + p.meta + '</div></button>';
    }).join('');
  }

  function renderVida2030() {
    var sal0 = safeNum(document.getElementById('vSalInput').value);
    var inc27 = safeNum(document.getElementById('vInc2027').value) / 100;
    var inc28 = safeNum(document.getElementById('vInc2830').value) / 100;
    var ext = safeNum(document.getElementById('vExtInput').value);
    var ent = safeNum(document.getElementById('vEntInput').value);
    var rem = safeNum(document.getElementById('vRemInput').value);

    var years = [2027, 2028, 2029, 2030];
    function runProj(ver) {
      var uvt = UVT_2026, sm = SMLMV_2026, sal = sal0;
      return years.map(function (y, i) {
        var inf = y === 2027 ? 0.056 : 0.045;
        uvt *= (1 + inf);
        sm *= (1 + inf);
        sal *= (1 + (i === 0 ? inc27 : inc28));
        var r = calcularPersona({ sal: sal, vinc: state.vVinc, ded: 0, dep: 0, cdtInt: 0, remMes: rem }, ver, uvt, sm);
        var ivaCons = ver === 'vigente' ? 0 : (ver === 'debate1' ? ext * 0.19 : (ext + ent) * 0.19);
        var gas = (ver !== 'vigente' && state.vVeh === 'gasolina') ? (y === 2027 ? 240000 : 380000) : 0;
        return { y: y, renta: r.rentaCOP, salud: r.saludAnual, saludMes: r.saludMes, tSal: r.tSal, cons: ivaCons + gas + r.remTax, tot: r.rentaCOP + r.saludAnual + ivaCons + gas + r.remTax, decl: r.declara };
      });
    }

    var pVig = runProj('vigente');
    var pSel = runProj(state.version);
    var d27 = pSel[0].tot - pVig[0].tot;
    var dAc = 0;
    for (var i = 0; i < 4; i++) dAc += (pSel[i].tot - pVig[i].tot);

    var k27 = document.getElementById('vKpi2027');
    k27.textContent = (d27 > 0 ? '+' : '') + fmtCOP(d27);
    k27.className = 'kpi-value ' + (d27 > 0 ? 'text-red' : 'text-emerald');

    var kAc = document.getElementById('vKpiAcum');
    kAc.textContent = (dAc > 0 ? '+' : '') + fmtCOP(dAc);
    kAc.className = 'kpi-value ' + (dAc > 0 ? 'text-red' : 'text-emerald');

    document.getElementById('vKpiDecl').innerHTML = pSel[0].decl ? '<span class="badge badge-amber">Declaras en 2028</span>' : '<span class="badge badge-emerald">No obligado</span>';
    document.getElementById('vKpiSalud').textContent = fmtDec(pSel[0].tSal * 100, 1) + '%';
    document.getElementById('vKpiSaludMes').textContent = fmtCOP(pSel[0].saludMes) + '/mes';

    var alerts = [
      'Arranque (1 ene 2027): entra salud progresiva (4%–6,5% dep. / 12,5%–15% indep.), arancel/IVA en compras <US$200 sin TLC y licores/Airbnb en mayo–julio.',
      'En 2028 declaras renta AG 2027 con nuevas reglas (720 UVT / 630 UVT exenta 25%); sube IVA a eléctricos particulares.',
      'Consolidación: tope al gasto estatal y balance primario positivo.',
      'Último año de sobretasas empresariales; meta deuda 64,2% PIB.'
    ];
    document.getElementById('vTimeline').innerHTML = pSel.map(function (r, idx) {
      var d = r.tot - pVig[idx].tot;
      return '<div class="year-card"><div><div style="display:flex; justify-content:space-between; align-items:center;"><strong style="font-size:1.05rem;">' + r.y + '</strong><span class="badge ' + (d > 0 ? 'badge-red' : 'badge-emerald') + '">' + (d > 0 ? '+' : '') + fmtCOP(d) + '</span></div>' +
        '<div style="font-size:0.75rem; margin-top:8px; display:grid; gap:4px;">' +
        '<div style="display:flex; justify-content:space-between;"><span class="text-muted">Renta:</span><strong>' + fmtCOP(r.renta) + '</strong></div>' +
        '<div style="display:flex; justify-content:space-between;"><span class="text-muted">Salud:</span><strong>' + fmtCOP(r.salud) + '</strong></div>' +
        '<div style="display:flex; justify-content:space-between;"><span class="text-muted">Consumo:</span><strong>' + fmtCOP(r.cons) + '</strong></div></div></div>' +
        '<div class="year-alert">' + alerts[idx] + '</div></div>';
    }).join('');

    document.getElementById('vChartSelLbl').textContent = VERSION_META[state.version].name;
    var mx = 1;
    pSel.forEach(function (r, i) { mx = Math.max(mx, r.tot, pVig[i].tot); });
    document.getElementById('vCssChart').innerHTML = pSel.map(function (r, i) {
      var hV = Math.max(4, Math.round((pVig[i].tot / mx) * 120));
      var hS = Math.max(4, Math.round((r.tot / mx) * 120));
      return '<div class="css-bar-group"><div class="css-bars-pair">' +
        '<div class="css-bar-col vig" style="height:' + hV + 'px;"><span class="css-bar-val">' + fmtDec(pVig[i].tot / 1e6, 1) + 'M</span></div>' +
        '<div class="css-bar-col sel" style="height:' + hS + 'px;"><span class="css-bar-val">' + fmtDec(r.tot / 1e6, 1) + 'M</span></div></div>' +
        '<div style="font-size:0.78rem; font-weight:800;">' + r.y + '</div></div>';
    }).join('');
  }

  /* =====================================================================
     5. PESTAÑA 3: MIS FACTURAS Y COMPRAS
     ===================================================================== */
  var F_CATS = [
    { id: 'canasta', l: 'Canasta básica (0%)', v: 0, r: 0 },
    { id: 'rest', l: 'Restaurantes / Bares (INC 8%)', v: 0.08, r: 0.08 },
    { id: 'tech', l: 'Tecnología PC/Celular económico (0% → 19%)', v: 0, r: 0.19 },
    { id: 'ext', l: 'Compras exterior <US$200 Temu/Shein (0% → 19%)', v: 0, r: 0.19 },
    { id: 'gas', l: 'Gasolina (IVA + carbono ~24% → ~28%)', v: 0.24, r: 0.28 },
    { id: 'serv', l: 'Energía / Servicios públicos (0%)', v: 0, r: 0 },
    { id: 'prep', l: 'Medicina prepagada (5%)', v: 0.05, r: 0.05 },
    { id: 'cine', l: 'Cine / Eventos >4 UVT (0% → 19%)', v: 0, r: 0.19 },
    { id: 'airbnb', l: 'Alojamiento Airbnb/Plataforma (0% → 16%)', v: 0, r: 0.16 },
    { id: 'beb', l: 'Bebidas azucaradas / licores / cerveza (~25% → ~32%)', v: 0.25, r: 0.32 },
    { id: 'ropa', l: 'Ropa / Aseo / Otros gravados (19%)', v: 0.19, r: 0.19 }
  ];

  function initFacturas() {
    document.getElementById('fCat').innerHTML = F_CATS.map(function (c) { return '<option value="' + c.id + '">' + c.l + '</option>'; }).join('');
    document.getElementById('fFecha').value = '2026-12-04';
    try {
      var sv = localStorage.getItem('obs_facturas_v2');
      if (sv) state.facturas = JSON.parse(sv);
    } catch (e) {}
    renderFacturas();
  }

  function renderFacturas() {
    var tot = 0, tSel = 0, tVig = 0;
    var body = document.getElementById('fBody');
    if (!state.facturas.length) {
      body.innerHTML = '<tr><td colspan="6" class="text-center text-muted" style="padding:18px;">Sin compras registradas. Sube un XML DIAN o usa "Cargar mes de ejemplo".</td></tr>';
    } else {
      body.innerHTML = state.facturas.map(function (f, i) {
        var cat = F_CATS.find(function (c) { return c.id === f.cat; }) || F_CATS[10];
        var rate = state.version === 'vigente' ? cat.v : cat.r;
        var tx = f.monto - (f.monto / (1 + rate));
        var txV = f.monto - (f.monto / (1 + cat.v));
        tot += f.monto; tSel += tx; tVig += txV;
        return '<tr><td class="font-mono">' + f.fecha + '</td><td><strong>' + f.desc + '</strong><div style="font-size:0.7rem; color:var(--text-light);">' + cat.l + '</div></td>' +
          '<td class="text-right font-mono">' + fmtCOP(f.monto) + '</td><td class="text-right font-mono text-emerald">' + fmtCOP(f.monto - tx) + '</td>' +
          '<td class="text-right font-mono text-red"><strong>' + fmtCOP(tx) + '</strong></td>' +
          '<td class="text-center"><button type="button" class="btn btn-danger-soft f-del" data-i="' + i + '">X</button></td></tr>';
      }).join('');
    }
    var net = tot - tSel;
    var pTax = tot > 0 ? (tSel / tot) * 100 : 0;
    state.lastFacturasTax = tSel;
    document.getElementById('fKpiTot').textContent = fmtCOP(tot);
    document.getElementById('fKpiCnt').textContent = state.facturas.length + ' compras';
    document.getElementById('fKpiNet').textContent = fmtCOP(net);
    document.getElementById('fKpiNetPct').textContent = fmtDec(100 - pTax, 1) + '%';
    document.getElementById('fKpiTax').textContent = fmtCOP(tSel);
    document.getElementById('fKpiTaxPct').textContent = fmtDec(pTax, 1) + '%';
    var dT = tSel - tVig;
    document.getElementById('fKpiDiff').textContent = (dT > 0 ? '+' : '') + fmtCOP(dT);
    document.getElementById('fBarNet').style.width = (100 - pTax) + '%';
    document.getElementById('fBarTax').style.width = pTax + '%';
    renderMicroMacro();
  }

  function handleFile(file) {
    if (!file) return;
    var box = document.getElementById('fPreviewBox');
    var img = document.getElementById('fPreviewImg');
    var txt = document.getElementById('fPreviewTxt');
    box.classList.add('show');
    if (file.name.toLowerCase().endsWith('.xml')) {
      img.style.display = 'none';
      var rd = new FileReader();
      rd.onload = function (ev) {
        try {
          var xml = new DOMParser().parseFromString(ev.target.result, 'text/xml');
          function gt(ns) { for (var i = 0; i < ns.length; i++) { var el = xml.getElementsByTagName(ns[i])[0]; if (el && el.textContent) return el.textContent.trim(); } return ''; }
          var em = gt(['cbc:RegistrationName', 'RegistrationName', 'cbc:Name', 'Name']) || 'Factura XML DIAN';
          var tot = parseFloat(gt(['cbc:PayableAmount', 'PayableAmount'])) || 0;
          var iva = parseFloat(gt(['cbc:TaxAmount', 'TaxAmount'])) || 0;
          var fec = gt(['cbc:IssueDate', 'IssueDate']) || '2026-12-04';
          document.getElementById('fDesc').value = em;
          if (tot > 0) document.getElementById('fMonto').value = Math.round(tot);
          if (fec) document.getElementById('fFecha').value = fec.substring(0, 10);
          txt.innerHTML = '<strong>XML DIAN leído:</strong> ' + em + ' · Total: ' + fmtCOP(tot) + ' · IVA: ' + fmtCOP(iva);
        } catch (e) { txt.textContent = 'Error leyendo XML. Ingresa los datos manualmente.'; }
      };
      rd.readAsText(file);
    } else if (file.type.startsWith('image/')) {
      var ri = new FileReader();
      ri.onload = function (ev) { img.src = ev.target.result; img.style.display = 'block'; txt.textContent = 'Imagen cargada: ' + file.name; };
      ri.readAsDataURL(file);
    } else {
      img.style.display = 'none';
      txt.textContent = 'Archivo PDF cargado: ' + file.name;
    }
  }

  /* =====================================================================
     6. PESTAÑA 4: DÉFICIT FISCAL Y MACRO (SVG PURO)
     ===================================================================== */
  var PRIM_DATA = [
    { y: 2024, s: -2.4, c: -2.4 }, { y: 2025, s: -3.5, c: -3.5 }, { y: 2026, s: -3.7, c: -3.3 },
    { y: 2027, s: -4.5, c: -2.1 }, { y: 2028, s: -4.6, c: -0.3 }, { y: 2029, s: -4.5, c: 0.1 },
    { y: 2030, s: -4.4, c: 0.3 }, { y: 2031, s: -4.3, c: 0.5 }, { y: 2032, s: -4.4, c: 0.5 },
    { y: 2033, s: -4.4, c: 0.5 }, { y: 2034, s: -4.4, c: 0.5 }, { y: 2035, s: -4.4, c: 0.5 }
  ];
  var DEBT_DATA = [
    { y: 2024, s: 59.0, c: 59.0 }, { y: 2025, s: 58.6, c: 58.6 }, { y: 2026, s: 60.0, c: 60.0 },
    { y: 2027, s: 66.6, c: 64.4 }, { y: 2028, s: 70.5, c: 64.2 }, { y: 2029, s: 76.9, c: 63.7 },
    { y: 2030, s: 83.6, c: 64.1 }, { y: 2031, s: 94.1, c: 64.2 }, { y: 2032, s: 102.1, c: 64.3 },
    { y: 2033, s: 110.4, c: 64.3 }, { y: 2034, s: 119.3, c: 64.4 }, { y: 2035, s: 128.8, c: 64.5 },
    { y: 2036, s: 138.9, c: 64.3 }, { y: 2037, s: 149.5, c: 64.2 }
  ];

  function buildSVG(wrapId, detId, data, minY, maxY, refs) {
    var W = 540, H = 240, pL = 42, pR = 16, pT = 18, pB = 30;
    var pW = W - pL - pR, pH = H - pT - pB;
    function xp(i) { return pL + (i / (data.length - 1)) * pW; }
    function yp(v) { return pT + ((maxY - v) / (maxY - minY)) * pH; }
    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '">';
    refs.forEach(function (r) {
      var yy = yp(r.v);
      svg += '<line x1="' + pL + '" y1="' + yy + '" x2="' + (W - pR) + '" y2="' + yy + '" stroke="' + r.col + '" stroke-dasharray="4,4" stroke-width="1.3"/>';
      svg += '<text x="' + (pL + 4) + '" y="' + (yy - 4) + '" font-size="9" font-weight="700" fill="' + r.col + '">' + r.lbl + '</text>';
    });
    svg += '<polyline fill="none" stroke="#dc2626" stroke-width="2.5" points="' + data.map(function (d, i) { return xp(i) + ',' + yp(d.s); }).join(' ') + '"/>';
    svg += '<polyline fill="none" stroke="#0d9488" stroke-width="2.8" points="' + data.map(function (d, i) { return xp(i) + ',' + yp(d.c); }).join(' ') + '"/>';
    data.forEach(function (d, i) {
      var x = xp(i);
      if (i % 2 === 0 || i === data.length - 1) svg += '<text x="' + x + '" y="' + (H - 8) + '" text-anchor="middle" font-size="9" fill="#475569" font-weight="700">' + d.y + '</text>';
      svg += '<circle class="mpt" data-i="' + i + '" cx="' + x + '" cy="' + yp(d.s) + '" r="4" fill="#dc2626" stroke="#fff" stroke-width="1.2" style="cursor:pointer;"/>';
      svg += '<circle class="mpt" data-i="' + i + '" cx="' + x + '" cy="' + yp(d.c) + '" r="4" fill="#0d9488" stroke="#fff" stroke-width="1.2" style="cursor:pointer;"/>';
    });
    svg += '</svg>';
    var w = document.getElementById(wrapId);
    w.innerHTML = svg;
    function show(i) {
      var d = data[i];
      document.getElementById(detId).innerHTML = '<span><strong>Año ' + d.y + ':</strong></span><span class="text-red">Sin ajuste: <strong>' + d.s + '% PIB</strong></span><span class="text-emerald">Con ajuste: <strong>' + d.c + '% PIB</strong></span>';
    }
    show(6);
    w.querySelectorAll('.mpt').forEach(function (el) {
      el.addEventListener('mouseenter', function () { show(parseInt(this.getAttribute('data-i'), 10)); });
      el.addEventListener('click', function () { show(parseInt(this.getAttribute('data-i'), 10)); });
    });
  }

  function renderMicroMacro() {
    var tot = state.lastPersonaTotal + (state.lastFacturasTax * 12);
    var inter = tot * 0.286;
    document.getElementById('microMacroTxt').innerHTML =
      'Con tu perfil en el Simulador Personas, tu aporte anual estimado es de <strong>' + fmtCOP(state.lastPersonaTotal) + '</strong>' +
      (state.lastFacturasTax > 0 ? ' más <strong>' + fmtCOP(state.lastFacturasTax) + '</strong> en impuestos de tus facturas registradas.' : '.') +
      ' Hoy, el <strong>28,6%</strong> del recaudo nacional (casi 1 de cada 3 pesos, equivalente a <strong>' + fmtCOP(inter) + '</strong> de tu aporte anualizado) se destina solo a pagar intereses de la deuda pública. Estabilizar la deuda en 64,2% del PIB busca liberar recursos para salud, educación e infraestructura.';
  }

  /* =====================================================================
     7. PESTAÑA 5: SIMULADOR EMPRESAS (EN SMLMV)
     ===================================================================== */
  var EMP_PRESETS = {
    micro: { gan: 120, sec: 'mipyme', ica: 15, gmf: 6, emp: 5, salCop: 1750905, inc: 10.1, arl: '0.01044' },
    pyme: { gan: 450, sec: 'mipyme', ica: 45, gmf: 20, emp: 15, salCop: 2600000, inc: 10.1, arl: '0.00522' },
    grande: { gan: 1800, sec: 'general', ica: 120, gmf: 55, emp: 40, salCop: 7003620, inc: 10.1, arl: '0.00522' }
  };

  function nominaPatronal(smCount, ver, smBase) {
    var baseSm = smBase || SMLMV_2027;
    var sal = smCount * baseSm;
    if (ver === 'vigente') return smCount < 10 ? 0 : sal * 0.135;
    if (ver === 'radicado') {
      if (smCount <= 2) return 0;
      if (smCount <= 3) return sal * 0.06; // 1% SENA + 1% ICBF + 4% salud
      return sal * 0.135;
    }
    return smCount <= 3 ? 0 : (sal - 3 * baseSm) * 0.25; // 15% salud + 6% ICBF + 4% SENA sobre exceso >3 SM
  }

  function calcCostoEmpleado(salMes, smRef, auxRef, arlRate, ver) {
    var smCount = smRef > 0 ? (salMes / smRef) : 1;
    var aux = smCount <= 2.0001 ? auxRef : 0;
    var pensionEmp = salMes * 0.12;
    var arl = salMes * arlRate;
    var ccf = salMes * 0.04;
    var para114 = nominaPatronal(smCount, ver, smRef);
    var basePrest = salMes + aux;
    var cesantias = basePrest * (1 / 12);
    var intCes = cesantias * 0.12;
    var prima = basePrest * (1 / 12);
    var vacaciones = salMes * (1 / 24);
    var prestaciones = cesantias + intCes + prima + vacaciones;
    var totalMes = salMes + aux + pensionEmp + arl + ccf + para114 + prestaciones;
    return {
      sal: salMes, aux: aux, pensionEmp: pensionEmp, arl: arl, ccf: ccf,
      para114: para114, prestaciones: prestaciones, totalMes: totalMes,
      factor: salMes > 0 ? (totalMes / salMes) : 1
    };
  }

  function renderEmpresas() {
    var ganM = safeNum((document.getElementById('eGananciaInput') || {}).value);
    var icaM = safeNum(document.getElementById('eIcaInput').value);
    var gmfM = safeNum(document.getElementById('eGmfInput').value);
    var empCnt = Math.max(1, parseInt(document.getElementById('eEmpCount').value, 10) || 1);
    var sal2026 = Math.max(SMLMV_2026, safeNum((document.getElementById('eSalCopInput') || {}).value || SMLMV_2026));
    var salSm = sal2026 / SMLMV_2026;
    var incPct = safeNum((document.getElementById('eIncSalInput') || {}).value || 10.1);
    var arlRate = parseFloat((document.getElementById('eArlSelect') || {}).value || '0.00522') || 0.00522;

    // A partir de la Ganancia Neta 2026 (post-impuestos), reconstruimos la Utilidad Antes de Impuestos (RLG 2026)
    var ganNeta26 = ganM * 1e6;
    var tasaBase26 = (state.eSec === 'financiero' && (ganNeta26 / 0.60) >= 120000 * UVT_2026) ? 0.40 : 0.35;
    var uai26 = ganNeta26 / (1 - tasaBase26); // Utilidad antes de impuestos (RLG 2026)
    var renta26 = uai26 - ganNeta26;
    var rlgUVT26 = uai26 / UVT_2026;

    // Salario 2026 vs 2027 (mínimo sube 10,1% por ley; salarios >1 SM usan el % configurable)
    var sal2027 = Math.max(SMLMV_2027, sal2026 * (1 + incPct / 100));

    var c26 = calcCostoEmpleado(sal2026, SMLMV_2026, AUX_TRANS_2026, arlRate, 'vigente');
    var c27 = calcCostoEmpleado(sal2027, SMLMV_2027, AUX_TRANS_2027, arlRate, state.version);

    var nomAnual26 = c26.totalMes * 12 * empCnt;
    var nomAnual27 = c27.totalMes * 12 * empCnt;
    var sobrecostoNomAnual = nomAnual27 - nomAnual26;
    var pctAlzaEmp = c26.totalMes > 0 ? ((c27.totalMes - c26.totalMes) / c26.totalMes) * 100 : 0;

    // Utilidad operativa antes de nómina (constante para aislar el efecto real del SMLMV + Reforma)
    var utilAntesNomina = uai26 + nomAnual26;

    document.getElementById('eRlgEquiv').innerHTML =
      '<span>Mensual hoy: <strong>' + fmtCOP(ganNeta26 / 12) + '/mes</strong></span>' +
      '<span>Utilidad antes de impuestos (RLG 2026): <strong>' + fmtCOP(uai26) + '</strong> (' + fmtDec(rlgUVT26, 0) + ' UVT)</span>';
    document.getElementById('eNominaEquiv').innerHTML =
      '<span>2026: <strong>' + fmtCOP(sal2026) + '</strong> (' + fmtDec(salSm, 2) + ' SM) → 2027: <strong>' + fmtCOP(sal2027) + '/emp</strong></span>' +
      '<span><strong>' + empCnt + ' empleados</strong></span>';

    function calcE(ver, rlgBaseCOP) {
      var posRlg = Math.max(0, rlgBaseCOP);
      var uvtBase = posRlg / UVT_2026;
      var base = ver === 'radicado' ? 0.33 : 0.35;
      var sob = 0;
      if (ver === 'vigente' || ver === 'radicado') {
        if (state.eSec === 'financiero' && uvtBase >= 120000) sob = 0.05;
      } else {
        if ((state.eSec === 'financiero' && uvtBase >= 120000) || (state.eSec !== 'financiero' && uvtBase >= 38000)) sob = 0.05;
      }
      var desc = (ver === 'ponencia' || ver === 'debate1') ? (icaM * 0.5 + gmfM * 0.5) * 1e6 : 0;
      var tasa = base + sob;
      return { tarifa: tasa * 100, tasa: tasa, sob: sob, desc: desc, neto: Math.max(0, posRlg * tasa - desc) };
    }

    var gmfExtraNom = Math.max(0, sobrecostoNomAnual) * 0.004;
    var uai27 = uai26 - sobrecostoNomAnual - gmfExtraNom;
    var eSelSinAjuste = calcE(state.version, uai26);
    var eSel27 = calcE(state.version, uai27);
    var renta27 = eSel27.neto;
    var ganNeta27 = uai27 - renta27;
    var cambioGanancia = ganNeta27 - ganNeta26;
    var pctCambioGan = ganNeta26 > 0 ? (cambioGanancia / ganNeta26) * 100 : 0;

    var escudoFiscal = Math.max(0, eSelSinAjuste.neto - renta27);
    var diffRentaReforma = eSelSinAjuste.neto - renta26;

    // KPIs principales
    var elGan27 = document.getElementById('eKpiGan27');
    if (elGan27) {
      elGan27.textContent = fmtCOP(ganNeta27);
      elGan27.className = 'kpi-value ' + (ganNeta27 < 0 ? 'text-red' : 'text-emerald');
    }
    var elGanSub = document.getElementById('eKpiGan27Sub');
    if (elGanSub) {
      elGanSub.textContent = 'Mensual 2027: ' + fmtCOP(ganNeta27 / 12) + '/mes · En 2026: ' + fmtCOP(ganNeta26);
    }
    var elGanBadge = document.getElementById('eGanVarBadge');
    if (elGanBadge) {
      elGanBadge.textContent = (pctCambioGan >= 0 ? '+' : '') + fmtDec(pctCambioGan, 1) + '%';
      elGanBadge.className = 'badge ' + (cambioGanancia < 0 ? 'badge-red' : 'badge-emerald');
    }

    document.getElementById('eKpiCostoEmp').textContent = fmtCOP(c27.totalMes) + '/mes';
    document.getElementById('eKpiCostoEmpSub').textContent = 'En 2026: ' + fmtCOP(c26.totalMes) + '/mes (+' + fmtCOP(c27.totalMes - c26.totalMes) + ')';
    var empVarB = document.getElementById('eEmpVarBadge');
    if (empVarB) empVarB.textContent = (pctAlzaEmp >= 0 ? '+' : '') + fmtDec(pctAlzaEmp, 1) + '%';

    document.getElementById('eKpiSobrecostoNom').textContent = (sobrecostoNomAnual >= 0 ? '+' : '') + fmtCOP(sobrecostoNomAnual);
    document.getElementById('eKpiSobrecostoNomSub').textContent = 'Nómina total 2027: ' + fmtCOP(nomAnual27) + '/año';

    document.getElementById('eKpiTarifa').textContent = 'Renta ' + fmtDec(eSel27.tarifa, 0) + '%';
    document.getElementById('eKpiEscudo').textContent = '-' + fmtCOP(escudoFiscal);
    document.getElementById('eKpiTarifaSub').textContent = (eSel27.sob > 0 ? 'Incluye +5 pts sobretasa · ' : '') + 'Desc. ICA/GMF: -' + fmtCOP(eSel27.desc);

    var elImpNet = document.getElementById('eKpiImpactoNeto');
    if (elImpNet) {
      elImpNet.textContent = (cambioGanancia >= 0 ? '+' : '') + fmtCOP(cambioGanancia) + '/año';
      elImpNet.className = 'badge ' + (cambioGanancia < 0 ? 'badge-red' : 'badge-emerald');
    }

    // Tabla Estado de Resultados Simplificado (2026 vs 2027)
    var pnlBody = document.getElementById('ePnlBody');
    if (pnlBody) {
      var pnlRows = [
        { l: 'Utilidad operativa antes de nómina e impuestos', v26: utilAntesNomina, v27: utilAntesNomina },
        { l: '(-) Costo total nómina anual (' + empCnt + ' empleados)', v26: -nomAnual26, v27: -nomAnual27 },
        { l: '(-) 4x1000 adicional sobre mayor nómina', v26: 0, v27: -gmfExtraNom },
        { l: '(=) Utilidad antes de impuestos (RLG)', v26: uai26, v27: uai27, hl: true },
        { l: '(-) Impuesto de Renta Corporativa neta', v26: -renta26, v27: -renta27 },
        { l: '(=) GANANCIA NETA REAL DE LA EMPRESA (Anual)', v26: ganNeta26, v27: ganNeta27, tot: true }
      ];
      pnlBody.innerHTML = pnlRows.map(function (r) {
        var d = r.v27 - r.v26;
        var cls = r.tot ? 'total-row' : (r.hl ? 'highlight-row' : '');
        var dCls = r.tot ? '' : (d < -100 ? 'text-red' : (d > 100 ? 'text-emerald' : ''));
        return '<tr class="' + cls + '"><td>' + r.l + '</td>' +
          '<td class="text-right font-mono">' + fmtCOP(r.v26) + '</td>' +
          '<td class="text-right font-mono"><strong>' + fmtCOP(r.v27) + '</strong></td>' +
          '<td class="text-right font-mono ' + dCls + '">' + (d >= 0 ? '+' : '') + fmtCOP(d) + '</td></tr>';
      }).join('');
    }

    var factorEl = document.getElementById('eFactorPrestBadge');
    if (factorEl) factorEl.textContent = 'Factor real: ' + fmtDec(c27.factor, 2) + 'x salario';

    // Tabla desglose real por empleado (2026 vs 2027)
    var rowsEmp = [
      { l: 'Salario básico mensual', v26: c26.sal, v27: c27.sal },
      { l: 'Auxilio de transporte (si ≤ 2 SMLMV)', v26: c26.aux, v27: c27.aux },
      { l: 'Pensión empleador (12%) + ARL (' + fmtDec(arlRate * 100, 3) + '%)', v26: c26.pensionEmp + c26.arl, v27: c27.pensionEmp + c27.arl },
      { l: 'Caja de Compensación Familiar (CCF 4%)', v26: c26.ccf, v27: c27.ccf },
      { l: 'Salud/ICBF/SENA patronal (Art. 114-1 ET)', v26: c26.para114, v27: c27.para114 },
      { l: 'Prestaciones (Prima, Cesantías, Int., Vacaciones)', v26: c26.prestaciones, v27: c27.prestaciones },
      { l: 'COSTO TOTAL REAL / EMPLEADO', v26: c26.totalMes, v27: c27.totalMes, tot: true }
    ];
    document.getElementById('eEmpBreakdownBody').innerHTML = rowsEmp.map(function (r) {
      var d = r.v27 - r.v26;
      return '<tr class="' + (r.tot ? 'total-row' : '') + '"><td>' + r.l + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(r.v26) + '</td>' +
        '<td class="text-right font-mono"><strong>' + fmtCOP(r.v27) + '</strong></td>' +
        '<td class="text-right font-mono ' + (r.tot ? '' : (d > 0 ? 'text-red' : 'text-emerald')) + '">' + (d >= 0 ? '+' : '') + fmtCOP(d) + '</td></tr>';
    }).join('');

    // Matriz de repercusión en CADA impuesto de la empresa
    var diffParaAnual = (c27.para114 - c26.para114) * 12 * empCnt;
    var diffCcfAnual = (c27.ccf - c26.ccf) * 12 * empCnt;
    var diffRentaTotal = renta27 - renta26;
    var rippleRows = [
      {
        imp: 'Renta Corporativa (' + fmtDec(eSel27.tarifa, 0) + '%)',
        val: diffRentaTotal,
        txt: 'La mayor nómina es 100% deducible (Art. 107/108 ET), generando un <strong>escudo fiscal de -' + fmtCOP(escudoFiscal) + '</strong>. ' +
          (diffRentaReforma > 0 ? 'La sobretasa del 40% suma +' + fmtCOP(diffRentaReforma) + ' netos antes del escudo.' : 'Además el descuento del 50% en ICA y 4x1000 alivia tu renta neta.')
      },
      {
        imp: 'Parafiscales (Art. 114-1 + CCF 4%)',
        val: diffParaAnual + diffCcfAnual,
        txt: 'La CCF (4%) sube automáticamente con el salario (+' + fmtCOP(diffCcfAnual) + '/año). ' +
          (diffParaAnual > 0 ? 'Por la reforma (Art. 114-1), salarios >3 SMLMV generan +' + fmtCOP(diffParaAnual) + '/año adicionales en salud/ICBF/SENA.' : 'Salarios ≤3 SMLMV siguen exonerados de salud/ICBF/SENA patronal.')
      },
      {
        imp: 'GMF (4x1000)',
        val: gmfExtraNom,
        txt: 'Pagar +' + fmtCOP(sobrecostoNomAnual) + ' extra en nómina genera <strong>+' + fmtCOP(gmfExtraNom) + '/año</strong> adicionales en 4x1000 al dispersar pagos bancarios (50% descontable en renta si aplica la reforma).'
      },
      {
        imp: 'ICA (Industria y Comercio)',
        val: 0,
        txt: '<strong>No baja aunque caiga tu ganancia neta</strong>, porque el ICA grava ingresos brutos y no utilidades. Si trasladas el alza salarial a precios, tu ICA subirá proporcionalmente.'
      },
      {
        imp: 'IVA (19%)',
        val: 0,
        txt: 'La nómina <strong>no genera IVA descontable</strong>. Si subes precios para absorber el sobrecosto laboral, el IVA trasladado al cliente final también aumentará.'
      }
    ];
    document.getElementById('eTaxRippleBody').innerHTML = rippleRows.map(function (r) {
      var valTxt = r.val === 0 ? '<span class="badge badge-amber">Efecto indirecto</span>' : ('<strong class="' + (r.val > 0 ? 'text-red' : 'text-emerald') + '">' + (r.val > 0 ? '+' : '') + fmtCOP(r.val) + '</strong>');
      return '<tr><td><strong>' + r.imp + '</strong></td><td class="text-right font-mono">' + valTxt + '</td><td style="font-size:0.76rem; color:var(--text-muted); line-height:1.4;">' + r.txt + '</td></tr>';
    }).join('');

    var stratEl = document.getElementById('eStrategicAdvice');
    if (stratEl) {
      if (ganNeta27 < 0) {
        stratEl.style.background = 'var(--red-light)';
        stratEl.style.borderColor = 'var(--red-border)';
        stratEl.innerHTML = '<strong>Alerta de rentabilidad 2027:</strong> con una plantilla de ' + empCnt + ' empleados y el alza de nómina (' + fmtCOP(sobrecostoNomAnual) + '/año), tu ganancia neta pasaría de <strong>' + fmtCOP(ganNeta26) + '</strong> a <strong>pérdida de ' + fmtCOP(ganNeta27) + '</strong> si no ajustas precios o eficiencia.';
      } else {
        stratEl.style.background = 'var(--emerald-light)';
        stratEl.style.borderColor = 'var(--emerald-border)';
        stratEl.innerHTML = '<strong>Lectura gerencial 2027:</strong> partiendo de una ganancia neta de <strong>' + fmtCOP(ganNeta26) + '</strong> en 2026, el aumento laboral (' + fmtCOP(sobrecostoNomAnual) + '/año) menos el escudo fiscal en renta (' + fmtCOP(escudoFiscal) + ') deja tu ganancia neta proyectada en <strong>' + fmtCOP(ganNeta27) + '/año</strong> (' + (pctCambioGan >= 0 ? '+' : '') + fmtDec(pctCambioGan, 1) + '%).';
      }
    }

    var fSM = [1, 2, 2.5, 3, 4, 6, 8, 10];
    document.getElementById('eNomBody').innerHTML = fSM.map(function (s) {
      return '<tr class="' + (Math.abs(s - salSm) < 0.15 ? 'highlight-row' : '') + '"><td><strong>' + s + ' SMLMV</strong></td>' +
        '<td class="text-right font-mono">' + fmtCOP(s * SMLMV_2027) + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(nominaPatronal(s, 'vigente', SMLMV_2027)) + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(nominaPatronal(s, 'radicado', SMLMV_2027)) + '</td>' +
        '<td class="text-right font-mono text-emerald"><strong>' + fmtCOP(nominaPatronal(s, 'debate1', SMLMV_2027)) + '</strong></td></tr>';
    }).join('');
  }

  /* =====================================================================
     8. PESTAÑAS 6, 7 Y 8: COMPARADOR, LABORATORIO Y GLOSARIO
     ===================================================================== */
  var C_CATS = ['Todos', 'Canasta', 'Renta/Salud', 'Tecnología', 'Movilidad', 'Energía/Ambiente', 'Empresas', 'Estado', 'Territorios'];
  var C_DATA = [
    { t: 'Canasta familiar y Programa IVA Cero', c: 'Canasta', v: 'Excluidos/exentos de IVA.', r: 'Gravaba básicos y agroinsumos.', p: 'Eliminado IVA; piloto IVA Cero.', d: 'APROBADO: canasta sin IVA nuevo + piloto IVA Cero (hasta 3 UVT/mes por 12 meses para población vulnerable).' },
    { t: 'Renta personas naturales (Art. 241)', c: 'Renta/Salud', v: 'Desde 1.090 UVT ($57,1M). Declara 1.400 UVT. 25% exenta tope 790 UVT.', r: 'Tramo 9% desde 720 UVT ($37,7M).', p: 'Tramo 9% + tope declarar 1.040 UVT ($54,5M).', d: 'APROBADO: 9% desde 720 UVT, declarar desde 1.040 UVT (~$54,5M), 25% exenta baja a 630 UVT, tope global 1.180 UVT, 50% GMF deducible (Fuerza Pública exenta hasta 1.090 UVT).' },
    { t: 'Aportes progresivos a salud (4%–6,5% / 12,5%–15%)', c: 'Renta/Salud', v: '4% plano dependientes; 12,5% indep.', r: '4% a 8% (5,5% desde >2 SM).', p: 'Suaviza 2–4 SM (4,5% y 5%); tope 9%.', d: 'APROBADO (rige 1 ene 2027): 4% protegido hasta 3 SMLMV y tope 6,5% en dependientes; 12,5% a 15% en independientes + retención PILA por contratantes y saneamiento con FOSFEC.' },
    { t: 'Impuesto al Patrimonio / Riqueza', c: 'Renta/Salud', v: 'Vigente en 2026.', r: 'Eliminaba patrimonio desde 2027.', p: 'Cámara intentó revivir impuesto a la riqueza.', d: 'ELIMINADO DEFINITIVAMENTE: en conciliación se cayó el impuesto a la riqueza y muere el patrimonio desde el 1 ene 2027.' },
    { t: 'CDT y componente inflacionario', c: 'Renta/Salud', v: '55,43% de intereses exento.', r: 'Eliminaba exención (100% gravado).', p: 'Mantenía eliminación.', d: 'SALVADO: se mantiene el 55,43% de intereses exento de renta.' },
    { t: 'Remesas del exterior (3%)', c: 'Renta/Salud', v: 'Exentas.', r: 'Proponía gravarlas.', p: 'Tarifa 3% sobre valor bruto.', d: 'CAÍDO: no pasó el impuesto del 3% a las remesas familiares.' },
    { t: 'Licores, vinos, cerveza y vapeadores', c: 'Canasta', v: 'IVA 5% licores; impoconsumo vigente.', r: 'Subía gravámenes a licores y cerveza.', p: 'Alzas a licores, vinos, cerveza y tabaco.', d: 'APROBADO: licores/vinos con IVA 5% transitorio 4 meses → 19% desde 1 may 2027; alzas graduales a cerveza, cigarrillos y vapeadores.' },
    { t: 'Boletas espectáculos culturales y deportivos', c: 'Canasta', v: 'Excluidos de IVA; 10% parafiscal cultural >=3 UVT (Ley 1493).', r: 'Proponía gravar boletería.', p: 'IVA 19% a boletas >4 UVT ($209k).', d: 'SALVADO EN CONCILIACIÓN: se cayeron las sobretasas e impuestos adicionales a boletas de eventos culturales y deportivos.' },
    { t: 'Celulares y PCs de gama baja/media', c: 'Tecnología', v: 'Excluidos de IVA (<22 / <50 UVT).', r: 'Pasaban a IVA 19%.', p: 'IVA 19% desde promulgación.', d: 'MODERADO EN CONCILIACIÓN: se protegieron dispositivos básicos de un salto generalizado al 19% para no ampliar la brecha digital.' },
    { t: 'Compras <US$200 (Temu / Shein sin TLC)', c: 'Tecnología', v: 'Exentas de arancel e IVA (<US$200).', r: 'Eliminaba exención.', p: 'IVA 19% inmediato.', d: 'APROBADO: faculta eliminar arancel 0% y equiparar IVA 19% a envíos <US$200 desde países sin TLC (ej. China).' },
    { t: 'Alojamiento plataformas (Airbnb / Booking)', c: 'Tecnología', v: 'Sin INCAT; IVA 5% / excluidos <3.500 UVT.', r: 'Creaba gravamen digital.', p: 'INCAT 16% sobre hospedaje.', d: 'APROBADO CON GRACIA: nuevas reglas (INCAT 16% / IVA 19% en plataformas de corta estancia) rigen desde el 1 de julio de 2027.' },
    { t: 'Vehículos eléctricos e híbridos', c: 'Movilidad', v: 'IVA 5% + deducción 50% renta.', r: 'Sin cambios drásticos.', p: 'Elimina deducción 50% y sube IVA a 19%.', d: 'APROBADO: sube tributación/IVA pleno a particulares; mantiene alivios a motos/patinetas eléctricas económicas (<500 UVT) y carga.' },
    { t: 'SOAT motos <=200 cc', c: 'Movilidad', v: 'Descuento del 50% vigente.', r: 'Eliminaba descuento.', p: 'Mantiene desmonte gradual.', d: 'SALVADO EN CONCILIACIÓN: se cayó el desmonte; se mantiene el descuento del 50% en SOAT para motos de bajo cilindraje.' },
    { t: 'Impuesto al Carbono y paneles solares', c: 'Energía/Ambiente', v: 'Paneles excluidos; carbono gradual.', r: 'Alza carbono y plásticos.', p: 'Paneles 5% en 2027 (5% fijo en ZNI).', d: 'APROBADO: carbono con 5% destinado a fauna silvestre y esquema gradual en paneles.' },
    { t: 'Renta empresas y sobretasa 40%', c: 'Empresas', v: '35% general; 40% bancos.', r: 'Bajaba a 33% (2027) y 31% (2028).', p: '35% + 5 pts (40%) >=38.000 UVT.', d: 'APROBADO: tarifa general 35% + sobretasa de 5 pts (40%) para grandes empresas y sector financiero (>=38.000 UVT).' },
    { t: 'Descuento 50% ICA y 4x1000', c: 'Empresas', v: 'Sin descuento tributario del 50%.', r: 'No incluido.', p: 'Descuento 50% ICA y 50% GMF.', d: 'APROBADO: alivio en renta empresarial y 50% de GMF deducible.' },
    { t: 'Parafiscales patronales (Art. 114-1)', c: 'Empresas', v: 'Exonerado <10 SMLMV.', r: 'Exonerado <=2 SM; parcial 2–3 SM.', p: 'Exonerado <=3 SM; 25% sobre exceso >3 SM.', d: 'APROBADO (rige 1 ene 2027): exoneración de salud/SENA/ICBF patronal queda restringida a salarios <=3 SMLMV.' },
    { t: 'Facultades extraordinarias y austeridad', c: 'Estado', v: 'Sin facultades vigentes.', r: '6 meses para recortar entidades y gasto.', p: 'Mantiene facultades y recortes.', d: 'APROBADO: 6 meses al Presidente en 2027 para suprimir/fusionar entidades + recorte de arriendos estatales (10% en 2027, 20% en 2028, 30% en 2029). Se cayó rebaja salarial a estatales.' },
    { t: 'FONPET y salvaguardas regionales', c: 'Territorios', v: 'Reglas actuales.', r: 'Sin salvaguardas específicas.', p: 'San Andrés, Guaviare y La Guajira.', d: 'APROBADO con reglas de salvaguarda; se cayeron exención a tiquetes fronterizos e IVA 5% turismo a extranjeros.' }
  ];

  function renderComparador() {
    document.getElementById('cPills').innerHTML = C_CATS.map(function (c) {
      return '<button type="button" class="pill-btn c-cat-btn ' + (state.compCat === c ? 'active' : '') + '" data-cat="' + c + '">' + c + '</button>';
    }).join('');
    var q = state.compSearch.toLowerCase();
    var list = C_DATA.filter(function (x) {
      return (state.compCat === 'Todos' || x.c === state.compCat) && (!q || (x.t + x.v + x.r + x.p + x.d).toLowerCase().indexOf(q) !== -1);
    });
    document.getElementById('cList').innerHTML = list.map(function (x, i) {
      return '<div class="comp-card"><div class="comp-head"><strong>' + (i + 1) + '. ' + x.t + '</strong><span class="badge badge-navy">' + x.c + '</span></div>' +
        '<div class="comp-cols"><div class="comp-col"><div class="comp-col-title">Vigente (Ley 2277)</div>' + x.v + '</div>' +
        '<div class="comp-col"><div class="comp-col-title">Radicado 29 Oct</div>' + x.r + '</div>' +
        '<div class="comp-col"><div class="comp-col-title">Ponencia 2 Dic</div>' + x.p + '</div>' +
        '<div class="comp-col" style="background:var(--emerald-light);"><div class="comp-col-title text-emerald">Ley Aprobada (21 Dic 2026)</div><strong>' + x.d + '</strong></div></div></div>';
    }).join('') || '<div class="card">No se encontraron temas.</div>';
  }

  var LAB_DATA = {
    politica: [
      { tag: 'Prop. 754 · Sentencia C-481/2019', t: 'Vicios de publicidad y déficit deliberativo', d: 'Ponencia de 586 páginas y 152 artículos enviada por correo a las 4:11 p. m. del 2 dic sin publicación previa en Gaceta, reviviendo el precedente que tumbó la Ley de Financiamiento.' },
      { tag: 'Art. 7 · Separación de poderes', t: 'Facultades extraordinarias al Ejecutivo', d: 'Otorga 6 meses para fusionar entidades y recortar 50% OPS y 20% nómina; sindicatos y oposición alertan un "cheque en blanco".' },
      { tag: 'Audiencias Públicas · 97 actores', t: 'Presión gremial y coaliciones', d: 'SAC, Acopi, Fedecajas, Oxfam, CUT y Fecode disputaron el ajuste; una coalición cruzada logró salvar los CDT y la canasta.' }
    ],
    sociocultural: [
      { tag: 'Prop. 967 · Cifras DANE', t: 'Brecha digital rural y urbana', d: 'Solo el 37,2% de hogares tiene computador (11% en zona rural) y el 97% se conecta por celular; gravar equipos económicos al 19% afecta educación y teletrabajo.' },
      { tag: 'Art. 20 · Economía popular', t: 'SOAT en motos <=200 cc', d: 'El 95,1% pertenece a estratos 1–3 y casi la mitad son herramienta diaria de trabajo; eliminar el descuento eleva el riesgo de evasión.' },
      { tag: 'Prop. 572 · Patrimonio cultural', t: 'Bebidas artesanales tradicionales', d: 'Protección a viche, chirrinchi, tapetusa y sabajón frente a alzas diseñadas para licores industriales.' },
      { tag: 'Props. 968 y 970 · Bienestar animal', t: 'Veterinarias y seres sintientes', d: 'Exclusión de IVA a servicios veterinarios y debate para no incluir mascotas en el patrimonio bruto.' }
    ],
    territorial: [
      { tag: 'Props. 551–578 · Autonomía fiscal', t: 'FONPET y desahorro regional', d: 'Gobernaciones y alcaldías exigieron reconocimiento de deudas de la Nación con el FONPET para financiar planes de desarrollo locales.' },
      { tag: 'Art. 310 CP · Regiones', t: 'Salvaguardas San Andrés, Guaviare y La Guajira', d: 'Protección explícita al régimen especial insular y reincorporación de Guaviare y La Guajira en exclusiones de IVA.' },
      { tag: 'Prop. 585 y Props. 590–594', t: 'ZESE Tolima y crisis eléctrica Caribe', d: 'Propuesta de ZESE para reconstrucción del Tolima tras el terremoto de 2026 y paquete de normalización tarifaria eléctrica en el Caribe y ZNI.' }
    ]
  };

  function renderLab() {
    document.getElementById('labGrid').innerHTML = (LAB_DATA[state.labTab] || []).map(function (c, i) {
      return '<div class="acc-card"><button type="button" class="acc-trigger"><div><span class="badge badge-emerald" style="margin-bottom:5px;">' + c.tag + '</span><div style="font-weight:800; font-size:0.9rem; color:var(--navy);">' + c.t + '</div></div><span style="font-size:0.76rem; color:var(--text-light);">' + (i === 0 ? '▲' : '▼') + '</span></button><div class="acc-body ' + (i === 0 ? 'open' : '') + '">' + c.d + '</div></div>';
    }).join('');
  }

  var GLOSS = [
    { t: 'UVT ($52.374 en 2026)', d: 'Unidad de Valor Tributario fijada anualmente por la DIAN para expresar impuestos sin depender de la inflación.', e: '720 UVT = $37.709.280; 1.040 UVT = $54.468.960.' },
    { t: 'SMLMV ($1.750.905 en 2026)', d: 'Salario Mínimo Legal Mensual Vigente en Colombia.', e: '2 SMLMV = $3.501.810; 3 SMLMV = $5.252.715.' },
    { t: 'Tarifa Marginal', d: 'Porcentaje que se aplica solo al excedente dentro de cada tramo, nunca a todo tu salario.', e: 'Si tu RLG es $38,7M, solo pagas 9% sobre $1.000.000 ($90.000).' },
    { t: 'Renta Líquida Gravable (RLG)', d: 'Base final sobre la que pagas renta tras restar salud, pensión, 25% exento y deducciones.', e: 'De $60M brutos, tras restar $20M de ley, tu RLG es $40M.' },
    { t: 'IBC (Ingreso Base de Cotización)', d: 'Base mensual para liquidar salud y pensión.', e: 'Un independiente que factura $5M cotiza sobre el 40%: $2.000.000.' },
    { t: 'Componente Inflacionario', d: 'Parte de los intereses de un CDT (55,43%) que solo compensa inflación y queda exenta de renta.', e: 'De $1.000.000 de intereses, $554.300 no pagan impuesto (salvado en 1er debate).' },
    { t: 'Sobretasa Corporativa', d: '5 puntos adicionales (35% → 40%) entre 2027 y 2030 para grandes empresas.', e: 'Aplica a empresas con RLG >= 38.000 UVT ($1.990 millones).' },
    { t: 'Regla Fiscal', d: 'Límite legal de endeudamiento del Gobierno (techo 71% PIB, ancla 55% PIB).', e: 'Sin ajuste la deuda subiría a 83,6% en 2030; con ajuste se estabiliza en 64,2%.' },
    { t: 'FONPET', d: 'Fondo Nacional de Pensiones de las Entidades Territoriales donde ahorran departamentos y municipios.', e: 'Sus excedentes desahorrados financian planes de desarrollo regionales.' },
    { t: 'Vigencias Futuras', d: 'Autorización para comprometer presupuesto de años venideros en obras de infraestructura.', e: 'Permite financiar vías, metros o hospitales durante varios gobiernos.' }
  ];

  function renderGlosario() {
    var q = state.glossSearch.toLowerCase();
    var list = GLOSS.filter(function (g) { return !q || (g.t + g.d + g.e).toLowerCase().indexOf(q) !== -1; });
    document.getElementById('glossGrid').innerHTML = list.map(function (g) {
      return '<div class="card"><div style="font-weight:800; color:var(--navy); margin-bottom:5px;">' + g.t + '</div><div style="font-size:0.8rem; color:var(--text-muted); margin-bottom:10px;">' + g.d + '</div><div style="background:var(--bg); border:1px solid var(--border); border-radius:8px; padding:8px 10px; font-size:0.78rem;"><strong>Ejemplo 2026:</strong> ' + g.e + '</div></div>';
    }).join('');
  }

  /* =====================================================================
     9. EVENTOS GLOBALES Y PRESUPUESTO MENSUAL INTUITIVO
     ===================================================================== */
  var BUDGET_PRESETS = {
    minimo: { sal: 1750905, vinc: 'asalariado', rem: 0, cdt: 0, deudas: 150000, viv: 600000, mer: 450000, gas: 120000, ext: 40000, ocio: 40000, otros: 150000 },
    profesional: { sal: 4000000, vinc: 'asalariado', rem: 0, cdt: 0, deudas: 450000, viv: 1200000, mer: 750000, gas: 250000, ext: 150000, ocio: 150000, otros: 400000 },
    media: { sal: 7000000, vinc: 'asalariado', rem: 0, cdt: 1200000, deudas: 1100000, viv: 1900000, mer: 1100000, gas: 400000, ext: 250000, ocio: 300000, otros: 700000 },
    indep: { sal: 10000000, vinc: 'independiente', rem: 300000, cdt: 2000000, deudas: 1600000, viv: 2400000, mer: 1300000, gas: 500000, ext: 300000, ocio: 400000, otros: 1000000 }
  };

  var budgetHistory = [];
  try {
    var rawHist = localStorage.getItem('obs_presupuesto_hist_v1');
    if (rawHist) budgetHistory = JSON.parse(rawHist) || [];
  } catch (e) { budgetHistory = []; }
  var lastBudgetSnapshot = null;

  function saveBudgetHistory() {
    try { localStorage.setItem('obs_presupuesto_hist_v1', JSON.stringify(budgetHistory)); } catch (e) {}
  }

  function getBudgetValues() {
    return {
      sal: safeNum(document.getElementById('bIngresoInput').value),
      vinc: state.bVinc,
      rem: safeNum(document.getElementById('bRemInput').value),
      cdt: safeNum(document.getElementById('bCdtInput').value),
      deudas: safeNum(document.getElementById('bGastoDeudas').value),
      viv: safeNum(document.getElementById('bGastoVivienda').value),
      mer: safeNum(document.getElementById('bGastoMercado').value),
      gas: safeNum(document.getElementById('bGastoGas').value),
      ext: safeNum(document.getElementById('bGastoExt').value),
      ocio: safeNum(document.getElementById('bGastoOcio').value),
      otros: safeNum(document.getElementById('bGastoOtros').value)
    };
  }

  function saveBudgetValues(v) {
    try { localStorage.setItem('obs_presupuesto_v1', JSON.stringify(v)); } catch (e) {}
  }

  function applyBudgetValues(v) {
    document.getElementById('bIngresoInput').value = Math.round(safeNum(v.sal));
    document.getElementById('bIngresoSlider').value = Math.min(25000000, Math.max(SMLMV_2026, Math.round(safeNum(v.sal))));
    state.bVinc = v.vinc === 'independiente' ? 'independiente' : 'asalariado';
    document.querySelectorAll('.b-vinc-btn').forEach(function (x) {
      x.classList.toggle('active', x.getAttribute('data-vinc') === state.bVinc);
    });
    document.getElementById('bRemInput').value = Math.round(safeNum(v.rem));
    document.getElementById('bCdtInput').value = Math.round(safeNum(v.cdt));
    document.getElementById('bGastoDeudas').value = Math.round(safeNum(v.deudas));
    document.getElementById('bGastoVivienda').value = Math.round(safeNum(v.viv));
    document.getElementById('bGastoMercado').value = Math.round(safeNum(v.mer));
    document.getElementById('bGastoGas').value = Math.round(safeNum(v.gas));
    document.getElementById('bGastoExt').value = Math.round(safeNum(v.ext));
    document.getElementById('bGastoOcio').value = Math.round(safeNum(v.ocio));
    document.getElementById('bGastoOtros').value = Math.round(safeNum(v.otros));
  }

  function renderBudgetHistoryChart() {
    var box = document.getElementById('bHistChartBox');
    var wrap = document.getElementById('bHistSvgWrap');
    var detail = document.getElementById('bHistChartDetail');
    if (!box || !wrap || !detail) return;

    if (!budgetHistory.length) {
      box.style.display = 'none';
      return;
    }
    box.style.display = 'block';

    var W = 680, H = 215, padL = 62, padR = 18, padT = 18, padB = 32;
    var plotW = W - padL - padR;
    var plotH = H - padT - padB;
    var maxV = 100000;
    budgetHistory.forEach(function (r) {
      maxV = Math.max(maxV, r.gastos || 0, r.impuestos || 0, Math.max(0, r.libre || 0));
    });
    maxV = Math.ceil(maxV / 250000) * 250000;

    function yPos(val) { return padT + plotH - (Math.max(0, val) / maxV) * plotH; }

    var svg = '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Evolución mensual del presupuesto">';
    // Líneas guía horizontales
    for (var g = 0; g <= 4; g++) {
      var gv = (maxV / 4) * g;
      var gy = yPos(gv);
      svg += '<line x1="' + padL + '" y1="' + gy + '" x2="' + (W - padR) + '" y2="' + gy + '" stroke="#e2e8f0" stroke-width="1" />';
      var lbl = gv >= 1000000 ? ('$' + (gv / 1000000).toFixed(1) + 'M') : ('$' + Math.round(gv / 1000) + 'k');
      svg += '<text x="' + (padL - 8) + '" y="' + (gy + 4) + '" text-anchor="end" font-size="10" fill="#64748b">' + lbl + '</text>';
    }

    var n = budgetHistory.length;
    var groupW = plotW / Math.max(n, 1);
    var barW = Math.min(26, Math.max(10, (groupW - 18) / 3));

    budgetHistory.forEach(function (r, idx) {
      var cx = padL + groupW * idx + groupW / 2;
      var x0 = cx - (barW * 1.5 + 3);
      var x1 = cx - (barW * 0.5);
      var x2 = cx + (barW * 0.5 + 3);

      var hG = Math.max(2, plotH - (yPos(r.gastos) - padT));
      var hT = Math.max(2, plotH - (yPos(r.impuestos) - padT));
      var hL = Math.max(2, plotH - (yPos(Math.max(0, r.libre)) - padT));

      svg += '<g class="bh-group" data-idx="' + idx + '" style="cursor:pointer;">';
      svg += '<rect x="' + (padL + groupW * idx + 2) + '" y="' + padT + '" width="' + Math.max(10, groupW - 4) + '" height="' + plotH + '" fill="transparent" />';
      svg += '<rect x="' + x0 + '" y="' + yPos(r.gastos) + '" width="' + barW + '" height="' + hG + '" rx="3" fill="#d97706" />';
      svg += '<rect x="' + x1 + '" y="' + yPos(r.impuestos) + '" width="' + barW + '" height="' + hT + '" rx="3" fill="#dc2626" />';
      svg += '<rect x="' + x2 + '" y="' + yPos(Math.max(0, r.libre)) + '" width="' + barW + '" height="' + hL + '" rx="3" fill="' + (r.libre < 0 ? '#94a3b8' : '#0d9488') + '" />';
      svg += '<text x="' + cx + '" y="' + (H - 10) + '" text-anchor="middle" font-size="10.5" font-weight="700" fill="#0f2942">' + escapeHtml(r.mes) + '</text>';
      svg += '</g>';
    });
    svg += '</svg>';
    wrap.innerHTML = svg;

    function showHistIdx(i) {
      var r = budgetHistory[i];
      if (!r) return;
      var prev = i > 0 ? budgetHistory[i - 1] : null;
      var varTxt = prev ? (' · Variación gastos: ' + (r.gastos - prev.gastos >= 0 ? '+' : '') + fmtCOP(r.gastos - prev.gastos)) : ' · Mes inicial';
      detail.innerHTML =
        '<span><strong>' + escapeHtml(r.mes) + '</strong>' + varTxt + '</span>' +
        '<span>Gastos+Deudas: <strong>' + fmtCOP(r.gastos) + '</strong> · Impuestos: <strong>' + fmtCOP(r.impuestos) + '</strong> · Libre: <strong>' + fmtCOP(r.libre) + '</strong></span>';
    }

    wrap.querySelectorAll('.bh-group').forEach(function (gEl) {
      var idx = parseInt(gEl.getAttribute('data-idx'), 10);
      gEl.addEventListener('mouseenter', function () { showHistIdx(idx); });
      gEl.addEventListener('click', function () { showHistIdx(idx); });
    });
    showHistIdx(budgetHistory.length - 1);
  }

  function renderBudgetHistory() {
    var body = document.getElementById('bHistBody');
    var alertEl = document.getElementById('bHistTrendAlert');
    if (!body) return;
    budgetHistory.sort(function (a, b) { return String(a.mes).localeCompare(String(b.mes)); });
    renderBudgetHistoryChart();

    if (!budgetHistory.length) {
      if (alertEl) alertEl.style.display = 'none';
      body.innerHTML = '<tr><td colspan="7" class="text-center text-muted" style="padding:14px;">Aún no has guardado meses. Elige un mes arriba y haz clic en <strong>Guardar mes</strong> (o prueba <strong>Ejemplo 4 meses</strong>) para seguir cómo evolucionan tus gastos e impuestos.</td></tr>';
      return;
    }

    if (alertEl && budgetHistory.length >= 2) {
      var prev = budgetHistory[budgetHistory.length - 2];
      var curr = budgetHistory[budgetHistory.length - 1];
      var dGasto = curr.gastos - prev.gastos;
      var dTax = curr.impuestos - prev.impuestos;
      alertEl.style.display = 'block';
      if (dGasto > 5000 || dTax > 3000) {
        alertEl.style.background = 'var(--amber-light)';
        alertEl.style.border = '1px solid var(--amber-border)';
        alertEl.style.color = '#92400e';
        alertEl.innerHTML = '<strong>Tendencia detectada (' + prev.mes + ' → ' + curr.mes + '):</strong> tus gastos y deudas cambiaron <strong>' + (dGasto >= 0 ? '+' : '') + fmtCOP(dGasto) + '</strong> y tus impuestos al Estado <strong>' + (dTax >= 0 ? '+' : '') + fmtCOP(dTax) + '</strong>. Revisa el plan de acción arriba para compensar esta subida.';
      } else {
        alertEl.style.background = 'var(--emerald-light)';
        alertEl.style.border = '1px solid var(--emerald-border)';
        alertEl.style.color = 'var(--emerald-dark)';
        alertEl.innerHTML = '<strong>Buena tendencia (' + prev.mes + ' → ' + curr.mes + '):</strong> lograste controlar tus gastos (' + (dGasto >= 0 ? '+' : '') + fmtCOP(dGasto) + ') y mantener estable tu presupuesto mensual.';
      }
    } else if (alertEl) {
      alertEl.style.display = 'none';
    }

    body.innerHTML = budgetHistory.map(function (row, idx) {
      var prev = idx > 0 ? budgetHistory[idx - 1] : null;
      var diffHtml = '<span class="text-muted">Mes base</span>';
      if (prev) {
        var dG = row.gastos - prev.gastos;
        var cls = dG > 1000 ? 'text-red' : (dG < -1000 ? 'text-emerald' : 'text-muted');
        var arrow = dG > 1000 ? '↑ ' : (dG < -1000 ? '↓ ' : '= ');
        diffHtml = '<strong class="' + cls + '">' + arrow + (dG > 0 ? '+' : '') + fmtCOP(dG) + '</strong><div style="font-size:0.67rem; color:var(--text-light);">en gastos/deudas</div>';
      }
      return '<tr>' +
        '<td><strong>' + escapeHtml(row.mes) + '</strong></td>' +
        '<td class="text-right font-mono">' + fmtCOP(row.neto) + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(row.gastos) + '</td>' +
        '<td class="text-right font-mono">' + fmtCOP(row.impuestos) + '</td>' +
        '<td class="text-right font-mono ' + (row.libre < 0 ? 'text-red' : 'text-emerald') + '"><strong>' + fmtCOP(row.libre) + '</strong></td>' +
        '<td class="text-right font-mono">' + diffHtml + '</td>' +
        '<td class="text-center"><button type="button" class="pill-btn b-hist-del" data-i="' + idx + '" style="padding:3px 8px;">×</button></td>' +
      '</tr>';
    }).join('');
  }

  function renderPresupuesto() {
    var v = getBudgetValues();
    saveBudgetValues(v);

    var smMult = v.sal / SMLMV_2026;
    var uvtMes = v.sal / UVT_2026;
    document.getElementById('bIngresoEquiv').innerHTML =
      '<span>Equivale a <strong>' + fmtDec(smMult, 2) + ' SMLMV</strong></span>' +
      '<span><strong>' + fmtDec(uvtMes, 1) + ' UVT</strong> / mes</span>';

    var params = { sal: v.sal, vinc: v.vinc, ded: 0, dep: 0, cdtInt: v.cdt, remMes: v.rem };
    var rVig = calcularPersona(params, 'vigente');
    var rSel = calcularPersona(params, state.version);

    // Descuentos mensuales (salud + pensión + renta mensualizada + impuesto remesas)
    var descVigMes = rVig.saludMes + (rVig.pensAnual / 12) + (rVig.rentaCOP / 12) + (rVig.remTax / 12);
    var descSelMes = rSel.saludMes + (rSel.pensAnual / 12) + (rSel.rentaCOP / 12) + (rSel.remTax / 12);

    var netoVigMes = Math.max(0, v.sal + v.rem + (v.cdt / 12) - descVigMes);
    var netoSelMes = Math.max(0, v.sal + v.rem + (v.cdt / 12) - descSelMes);

    // Alzas en gastos de consumo según escenario legislativo
    var isReforma = state.version !== 'vigente';
    var umbral3UVT = 3 * UVT_2026; // $157.122 (Ley 1493/2011 Art. 7: 10% parafiscal cultural)
    var umbral4UVT = 4 * UVT_2026; // $209.496 (PL 477/2026C: IVA 19% solo > 4 UVT)
    var alzaMer = state.version === 'radicado' ? v.mer * 0.05 : 0;
    var alzaGas = isReforma ? v.gas * 0.05 : 0;
    var alzaExt = isReforma ? v.ext * 0.19 : 0;
    var ocioGravaIVA = (state.version === 'radicado' || state.version === 'ponencia');
    var ocioSupera4UVT = v.ocio > umbral4UVT;
    var alzaOcio = (ocioGravaIVA && ocioSupera4UVT) ? v.ocio * 0.19 : 0;

    // Actualizar badges visuales de cada rubro de gasto
    var tagMer = document.getElementById('bTagMercado');
    if (state.version === 'radicado') {
      tagMer.className = 'budget-tag up'; tagMer.textContent = 'Subía ~5% en Radicado';
    } else {
      tagMer.className = 'budget-tag ok'; tagMer.textContent = 'Salvada · Sin IVA nuevo';
    }
    var tagGas = document.getElementById('bTagGas');
    tagGas.className = isReforma ? 'budget-tag warn' : 'budget-tag ok';
    tagGas.textContent = isReforma ? 'Sube ~5% en reforma' : 'Tarifa actual';

    var tagExt = document.getElementById('bTagExt');
    tagExt.className = isReforma ? 'budget-tag up' : 'budget-tag ok';
    tagExt.textContent = isReforma ? 'Sube +19% IVA (sin TLC)' : 'Exento (<US$200)';

    var tagOcio = document.getElementById('bTagOcio');
    if (ocioGravaIVA && ocioSupera4UVT) {
      tagOcio.className = 'budget-tag up';
      tagOcio.textContent = 'Subía +19% IVA en Ponencia (>4 UVT)';
    } else if (state.version === 'debate1') {
      tagOcio.className = 'budget-tag ok';
      tagOcio.textContent = 'Salvado en conciliación (21 dic) · Sin IVA nuevo';
    } else {
      tagOcio.className = 'budget-tag ok';
      tagOcio.textContent = 'Excluido de IVA (Ley 1493/2011)';
    }

    var gastosBase = v.deudas + v.viv + v.mer + v.gas + v.ext + v.ocio + v.otros;
    var alzaConsumoMes = alzaMer + alzaGas + alzaExt + alzaOcio;
    var gastosSel = gastosBase + alzaConsumoMes;

    // Transparencia tributaria por rubro (Impuestos Indirectos diarios al Estado)
    var taxDeudas = v.deudas * 0.004; // 4x1000 estimado en movimientos bancarios
    var taxViv = v.viv * 0.015;       // Contribución / impuestos menores en servicios
    var taxMer = (v.mer * 0.04) + alzaMer; // ~4% IVA promedio en cesta mixta (alimentos procesados/aseo)
    var taxGas = (v.gas * 0.25) + alzaGas; // Impuesto nacional + sobretasa + IVA en combustibles
    var taxExt = isReforma ? (v.ext * 0.19) : 0;
    var taxParafiscalOcio = v.ocio >= umbral3UVT ? (v.ocio * 0.10) : 0; // Ley 1493/2011 Art. 7 (>= 3 UVT)
    var taxOcio = taxParafiscalOcio + alzaOcio;
    var taxOtros = v.otros * (0.12 / 1.12);   // Promedio restaurantes (8% impoconsumo) y ropa/otros (19% IVA)
    var taxGmf = (gastosBase - v.deudas) * 0.004;

    document.getElementById('bTaxDeudas').textContent = '4x1000 est. en pagos: ' + fmtCOP(taxDeudas) + '/mes';
    document.getElementById('bTaxVivienda').textContent = 'Impuestos indirectos est.: ' + fmtCOP(taxViv) + '/mes';
    document.getElementById('bTaxMercado').textContent = 'IVA implícito canasta mixta: ' + fmtCOP(taxMer) + '/mes';
    document.getElementById('bTaxGas').textContent = 'Impuestos en combustible: ' + fmtCOP(taxGas) + '/mes';
    document.getElementById('bTaxExt').textContent = 'IVA al Estado: ' + fmtCOP(taxExt) + '/mes';
    if (ocioGravaIVA && ocioSupera4UVT) {
      document.getElementById('bTaxOcio').textContent = '10% parafiscal Ley 1493 (' + fmtCOP(taxParafiscalOcio) + ') + 19% IVA ponencia (' + fmtCOP(alzaOcio) + ') = ' + fmtCOP(taxOcio) + '/mes.';
    } else if (v.ocio >= umbral3UVT) {
      document.getElementById('bTaxOcio').textContent = 'Parafiscal cultural 10% (Ley 1493 ≥3 UVT): ' + fmtCOP(taxParafiscalOcio) + '/mes · Sobretasa en boletas se cayó en conciliación.';
    } else {
      document.getElementById('bTaxOcio').textContent = 'Sin IVA ni parafiscal cultural (<3 UVT = ' + fmtCOP(umbral3UVT) + '): $0/mes';
    }
    document.getElementById('bTaxOtros').textContent = 'IVA / Impoconsumo est. (~12%): ' + fmtCOP(taxOtros) + '/mes';

    // Nivel de endeudamiento sobre ingreso neto
    var deudaPct = netoSelMes > 0 ? (v.deudas / netoSelMes) * 100 : 0;
    var tagDeudas = document.getElementById('bTagDeudas');
    if (deudaPct > 35) {
      tagDeudas.className = 'budget-tag up'; tagDeudas.textContent = fmtDec(deudaPct, 0) + '% de tu neto · Alto riesgo';
    } else if (deudaPct > 25) {
      tagDeudas.className = 'budget-tag warn'; tagDeudas.textContent = fmtDec(deudaPct, 0) + '% de tu neto · Precaución';
    } else {
      tagDeudas.className = 'budget-tag ok'; tagDeudas.textContent = fmtDec(deudaPct, 0) + '% de tu neto · Saludable';
    }

    // Totales de aporte al Estado: Directos vs Indirectos
    var taxDirectosMes = (rSel.rentaCOP / 12) + (rSel.remTax / 12);
    var taxIndirectosMes = taxDeudas + taxViv + taxMer + taxGas + taxExt + taxOcio + taxOtros + taxGmf;
    var taxTotalMes = taxDirectosMes + taxIndirectosMes;
    var segSocialMes = rSel.saludMes + (rSel.pensAnual / 12);
    var ingTotalMes = Math.max(1, v.sal + v.rem + (v.cdt / 12));
    var taxPctIng = (taxTotalMes / ingTotalMes) * 100;
    var diasImpuestos = (taxTotalMes / ingTotalMes) * 30;

    document.getElementById('bTaxDirectosVal').textContent = fmtCOP(taxDirectosMes);
    document.getElementById('bTaxIndirectosVal').textContent = fmtCOP(taxIndirectosMes);
    document.getElementById('bTaxDaysBadge').textContent = fmtDec(diasImpuestos, 1) + ' días de trabajo/mes';
    document.getElementById('bTaxSummaryLine').innerHTML =
      'En total aportas <strong>' + fmtCOP(taxTotalMes) + '/mes</strong> (<strong>' + fmtCOP(taxTotalMes * 12) + '/año</strong>, equivalente al <strong>' + fmtDec(taxPctIng, 1) + '%</strong> de tus ingresos) en impuestos directos e indirectos. ' +
      '<span class="text-muted">Adicionalmente aportas ' + fmtCOP(segSocialMes) + '/mes en seguridad social obligatoria (salud y pensión).</span>';

    var libreVig = netoVigMes - gastosBase;
    var libreSel = netoSelMes - gastosSel;

    // Impacto neto mensual (negativo = pierdes plata / te sube el costo)
    var impactoMes = libreSel - libreVig;
    var impactoAnual = impactoMes * 12;

    var vBox = document.getElementById('bVerdictBox');
    var vBadge = document.getElementById('bVerdictBadge');
    var isNeg = impactoMes < -500;
    vBox.classList.toggle('negative', isNeg);

    document.getElementById('bVerdictLabel').textContent = 'Impacto mensual (' + VERSION_META[state.version].name + ')';
    document.getElementById('bVerdictMes').textContent = (impactoMes > 0 ? '+' : '') + fmtCOP(impactoMes) + ' / mes';
    document.getElementById('bVerdictAnual').textContent = (impactoAnual > 0 ? '+' : '') + fmtCOP(impactoAnual) + ' al año comparado con Norma Vigente';

    if (state.version === 'vigente') {
      vBadge.className = 'badge badge-emerald'; vBadge.textContent = 'Escenario base (Hoy)';
    } else if (isNeg) {
      vBadge.className = 'badge badge-red'; vBadge.textContent = 'Te cuesta más';
    } else if (impactoMes > 500) {
      vBadge.className = 'badge badge-emerald'; vBadge.textContent = 'Ahorro mensual';
    } else {
      vBadge.className = 'badge badge-emerald'; vBadge.textContent = 'Sin impacto adicional';
    }

    document.getElementById('bNetoSel').textContent = fmtCOP(netoSelMes);
    document.getElementById('bNetoComp').textContent = 'Hoy (Vigente): ' + fmtCOP(netoVigMes);

    var libreEl = document.getElementById('bLibreSel');
    libreEl.textContent = fmtCOP(libreSel);
    libreEl.className = 'kpi-value ' + (libreSel < 0 ? 'text-red' : 'text-emerald');
    document.getElementById('bLibreComp').textContent = 'Hoy (Vigente): ' + fmtCOP(libreVig);
    var libreBadge = document.getElementById('bLibreBadge');
    libreBadge.className = 'badge ' + (libreSel < 0 ? 'badge-red' : 'badge-emerald');
    libreBadge.textContent = libreSel < 0 ? 'Déficit mensual' : 'Disponible / Ahorro';

    document.getElementById('bGastoTotalBadge').textContent = 'Gastos: ' + fmtCOP(gastosSel);

    // Barras visuales del presupuesto mensual
    var baseBar = Math.max(v.sal + v.rem + (v.cdt / 12), gastosSel + descSelMes, 1);
    var pctDesc = Math.min(100, (descSelMes / baseBar) * 100);
    var pctGastos = Math.min(100, (gastosSel / baseBar) * 100);
    var pctLibre = Math.min(100, (Math.max(0, libreSel) / baseBar) * 100);

    document.getElementById('bBarsWrap').innerHTML =
      '<div><div class="bar-row-head"><span>Descuentos de ley (salud, pensión, renta)</span><strong>' + fmtCOP(descSelMes) + ' (' + fmtDec(pctDesc, 1) + '%)</strong></div><div class="bar-track"><div class="bar-fill navy" style="width:' + pctDesc + '%"></div></div></div>' +
      '<div><div class="bar-row-head"><span>Tus gastos del mes (con alzas del escenario)</span><strong>' + fmtCOP(gastosSel) + ' (' + fmtDec(pctGastos, 1) + '%)</strong></div><div class="bar-track"><div class="bar-fill amber" style="width:' + pctGastos + '%"></div></div></div>' +
      '<div><div class="bar-row-head"><span>Te queda libre para ahorro o imprevistos</span><strong class="' + (libreSel < 0 ? 'text-red' : 'text-emerald') + '">' + fmtCOP(libreSel) + ' (' + fmtDec(pctLibre, 1) + '%)</strong></div><div class="bar-track"><div class="bar-fill emerald" style="width:' + pctLibre + '%"></div></div></div>';

    // Lista de Alzas vs Lo que se mantiene / se salvó
    var alzas = [];
    var diffSalud = rSel.saludMes - rVig.saludMes;
    var diffRenta = (rSel.rentaCOP - rVig.rentaCOP) / 12;
    var diffRem = (rSel.remTax - rVig.remTax) / 12;
    if (diffSalud > 100) alzas.push({ lbl: 'Aporte a salud (' + fmtDec(rSel.tSal * 100, 1) + '%)', val: diffSalud });
    if (diffRenta > 100) alzas.push({ lbl: 'Impuesto de renta (mensualizado)', val: diffRenta });
    if (diffRem > 100) alzas.push({ lbl: 'Impuesto a remesas (3%)', val: diffRem });
    if (alzaExt > 100) alzas.push({ lbl: 'IVA 19% compras exterior <US$200', val: alzaExt });
    if (alzaOcio > 100) alzas.push({ lbl: 'IVA 19% eventos y ocio', val: alzaOcio });
    if (alzaGas > 100) alzas.push({ lbl: 'Alza estimada gasolina/transporte', val: alzaGas });
    if (alzaMer > 100) alzas.push({ lbl: 'Impacto canasta (Radicado)', val: alzaMer });

    var totalAlzas = alzas.reduce(function (acc, it) { return acc + it.val; }, 0);
    document.getElementById('bTotalAlzas').textContent = '+' + fmtCOP(totalAlzas) + '/mes';
    document.getElementById('bAlzasList').innerHTML = alzas.length
      ? alzas.map(function (it) { return '<li><span>' + it.lbl + '</span><strong class="text-red">+' + fmtCOP(it.val) + '</strong></li>'; }).join('')
      : '<li><span class="text-muted">Sin alzas adicionales en este escenario.</span><strong class="text-emerald">$0</strong></li>';

    var alivios = [];
    if (state.version !== 'radicado') alivios.push('Canasta básica familiar protegida sin IVA nuevo');
    if (state.version === 'debate1' || state.version === 'vigente') {
      alivios.push('CDT mantiene 55,43% exento (componente inflacionario)');
      alivios.push('Remesas (3%), boletas de espectáculos, SOAT motos y patrimonio se cayeron en conciliación');
    }
    if (diffSalud <= 100) alivios.push('Tu aporte de salud se mantiene sin subir (' + fmtDec(rSel.tSal * 100, 1) + '%)');
    if (diffRenta <= 100) alivios.push('Sin aumento adicional en tu impuesto de renta');
    alivios.push('Arriendo y vivienda sin impuesto directo nuevo');

    document.getElementById('bAliviosList').innerHTML = alivios.map(function (txt) {
      return '<li><span>' + txt + '</span><strong class="text-emerald">✓</strong></li>';
    }).join('');

    // Diagnóstico de Salud Financiera y Plan de Acción (Macro + Político en vivo)
    var ahorroPct = netoSelMes > 0 ? (libreSel / netoSelMes) * 100 : 0;
    var score = 100;
    if (libreSel < 0) score -= 45;
    else if (ahorroPct < 10) score -= 22;
    else if (ahorroPct < 20) score -= 10;
    if (deudaPct > 40) score -= 35;
    else if (deudaPct > 30) score -= 20;
    else if (deudaPct > 20) score -= 8;
    if (taxPctIng > 22) score -= 10;
    score = Math.max(5, Math.min(100, Math.round(score)));

    var hPill = document.getElementById('bHealthPill');
    hPill.className = 'health-score-pill ' + (score >= 75 ? 'good' : (score >= 50 ? 'warn' : 'bad'));
    hPill.textContent = 'Puntaje: ' + score + '/100 · ' + (score >= 75 ? 'Saludable' : (score >= 50 ? 'En vigilancia' : 'Zona de riesgo'));

    document.getElementById('bHealthMetrics').innerHTML =
      '<span>Ahorro: <strong>' + fmtDec(ahorroPct, 1) + '%</strong> (meta ≥20%)</span>' +
      '<span>Deudas: <strong>' + fmtDec(deudaPct, 1) + '%</strong> (sano ≤30%)</span>' +
      '<span>Impuestos: <strong>' + fmtDec(taxPctIng, 1) + '%</strong> de tu ingreso</span>';

    // Leer indicadores macro reales del Radar Diario para contextualizar los consejos
    var rMacro = (state.radarData && state.radarData.indicadores_macro) ? state.radarData.indicadores_macro : {};
    var rSdmx = (state.radarData && state.radarData.indicadores_banrep_sdmx) ? state.radarData.indicadores_banrep_sdmx : {};
    var tpmVal = (rMacro.tasa_banrep && rMacro.tasa_banrep.valor) ? rMacro.tasa_banrep.valor : 12.25;
    var ipcVal = (rMacro.inflacion_anual_ipc && rMacro.inflacion_anual_ipc.valor) ? rMacro.inflacion_anual_ipc.valor : 6.24;
    var dtfVal = (rSdmx.dtf && rSdmx.dtf.valor) ? rSdmx.dtf.valor : 10.7;
    var trmVal = (rMacro.trm && rMacro.trm.valor) ? rMacro.trm.valor : 3517;

    var advices = [];
    if (libreSel < 0) {
      advices.push({ cls: 'danger', txt: '<strong>Frena el déficit de ' + fmtCOP(Math.abs(libreSel)) + '/mes:</strong> hoy gastas más de lo que te entra neto. Recorta primero rubros no esenciales (compras exterior, ocio) o refinancia cuotas antes de usar tarjetas con tasa BanRep en ' + fmtDec(tpmVal, 2) + '%.' });
    }
    if (deudaPct > 30) {
      advices.push({ cls: 'danger', txt: '<strong>Prioridad 1 — Bajar deudas (' + fmtDec(deudaPct, 0) + '% de tu neto):</strong> con la tasa de política monetaria del BanRep en <strong>' + fmtDec(tpmVal, 2) + '%</strong>, el crédito de consumo y las tarjetas son muy costosos. Evita diferir compras diarias a cuotas, usa el método avalancha (abona extra a la deuda de mayor tasa) y cotiza compra de cartera.' });
    } else if (v.deudas > 0) {
      advices.push({ cls: 'warn', txt: '<strong>Controla tus deudas (' + fmtDec(deudaPct, 0) + '% de tu neto):</strong> están en rango manejable, pero mientras la tasa BanRep siga en ' + fmtDec(tpmVal, 2) + '% conviene no adquirir nuevos créditos de consumo y abonar a capital si recibes prima.' });
    }
    if (isReforma && v.ext > 0) {
      advices.push({ cls: 'warn', txt: '<strong>Optimiza compras en el exterior (TRM ' + fmtCOP(trmVal) + ' + IVA 19%):</strong> en este escenario pagarías ' + fmtCOP(alzaExt * 12) + '/año adicionales en IVA por pedidos &lt;US$200. Evalúa reemplazar parte por proveedores locales o reducir compras impulsivas.' });
    }
    if (libreSel > 150000) {
      advices.push({ cls: '', txt: '<strong>Protege tu ahorro (' + fmtCOP(libreSel) + '/mes) contra la inflación (' + fmtDec(ipcVal, 2) + '%):</strong> no dejes ese excedente quieto en cuenta de ahorros al 0%. Con la DTF en <strong>' + fmtDec(dtfVal, 2) + '% E.A.</strong> y el beneficio del <strong>55,43% exento de CDT salvado en 1er Debate</strong>, un CDT o cuenta remunerada te genera rendimiento real positivo.' });
    } else if (libreSel >= 0) {
      advices.push({ cls: 'warn', txt: '<strong>Crea un colchón de emergencia:</strong> tu margen libre (' + fmtCOP(libreSel) + '/mes) es estrecho frente a una inflación de ' + fmtDec(ipcVal, 2) + '%. Intenta liberar al menos el 10% (' + fmtCOP(netoSelMes * 0.10) + '/mes) reduciendo gastos gravados.' });
    }
    if (rSel.declara && rSel.rentaCOP > 0) {
      advices.push({ cls: '', txt: '<strong>Planeación tributaria (Declaración):</strong> reserva ' + fmtCOP(rSel.rentaCOP / 12) + '/mes para tu impuesto de renta anual y pide siempre factura electrónica en medicina prepagada o intereses de vivienda para aprovechar tus deducciones de ley.' });
    }

    document.getElementById('bAdviceList').innerHTML = advices.map(function (a) {
      return '<li class="advice-item ' + a.cls + '">' + a.txt + '</li>';
    }).join('');

    // Actualizar barra viva superior de Mi Presupuesto (siempre visible en móvil)
    var bStripLibre = document.getElementById('bStripLibre');
    if (bStripLibre) {
      bStripLibre.textContent = fmtCOP(libreSel);
      bStripLibre.className = 'bls-val ' + (libreSel < 0 ? 'text-red' : 'text-emerald');
    }
    var bStripImpacto = document.getElementById('bStripImpacto');
    if (bStripImpacto) {
      bStripImpacto.textContent = (impactoMes > 0 ? '+' : '') + fmtCOP(impactoMes) + '/m';
      bStripImpacto.className = 'bls-val ' + (impactoMes < -500 ? 'text-red' : 'text-emerald');
    }
    var bStripTax = document.getElementById('bStripTax');
    if (bStripTax) {
      bStripTax.textContent = fmtCOP(taxTotalMes);
    }

    // Guardar snapshot actual para el botón "Guardar mes"
    lastBudgetSnapshot = {
      neto: Math.round(netoSelMes),
      gastos: Math.round(gastosSel),
      impuestos: Math.round(taxTotalMes),
      libre: Math.round(libreSel)
    };
    renderDebtSimulator();
  }

  // Simulador de Salida de Deudas (tasa efectiva mensual exacta + compra de cartera)
  var DEBT_PRESETS = {
    tc: { saldo: 4000000, tasa: 26, cuota: 220000, extra: 100000 },
    consumo: { saldo: 12000000, tasa: 21, cuota: 480000, extra: 150000 },
    vehiculo: { saldo: 25000000, tasa: 18, cuota: 820000, extra: 250000 }
  };

  function simulateLoan(saldo, eaPct, cuotaMensual) {
    if (saldo <= 0) return { ok: true, meses: 0, intereses: 0, minInt: 0 };
    var tem = Math.pow(1 + (eaPct / 100), 1 / 12) - 1;
    var primerInt = saldo * tem;
    if (cuotaMensual <= primerInt + 1) {
      return { ok: false, meses: Infinity, intereses: Infinity, minInt: primerInt };
    }
    var rem = saldo;
    var meses = 0;
    var totInt = 0;
    while (rem > 1 && meses < 600) {
      var intMes = rem * tem;
      var pago = Math.min(cuotaMensual, rem + intMes);
      var abono = pago - intMes;
      rem -= abono;
      totInt += intMes;
      meses++;
    }
    return { ok: true, meses: meses, intereses: totInt, minInt: primerInt };
  }

  function renderDebtSimulator() {
    var saldoEl = document.getElementById('dSaldoInput');
    if (!saldoEl) return;
    var saldo = safeNum(saldoEl.value);
    var tasa = Math.min(80, safeNum(document.getElementById('dTasaInput').value));
    var cuota = safeNum(document.getElementById('dCuotaInput').value);
    var extra = safeNum(document.getElementById('dExtraInput').value);

    var rMacro = (state.radarData && state.radarData.indicadores_macro) ? state.radarData.indicadores_macro : {};
    var tpmVal = (rMacro.tasa_banrep && rMacro.tasa_banrep.valor) ? rMacro.tasa_banrep.valor : 12.25;
    var macroRefEl = document.getElementById('dMacroRef');
    if (macroRefEl) {
      macroRefEl.textContent = 'Referencia BanRep vigente: ' + fmtDec(tpmVal, 2) + '% E.A. · Tasa efectiva mensual de tu deuda: ' + fmtDec((Math.pow(1 + tasa / 100, 1 / 12) - 1) * 100, 2) + '%';
    }

    var base = simulateLoan(saldo, tasa, cuota);
    var accel = simulateLoan(saldo, tasa, cuota + extra);

    var warnBox = document.getElementById('dWarnBox');
    var mesesVal = document.getElementById('dMesesVal');
    var mesesSub = document.getElementById('dMesesSub');
    var mesesAhorro = document.getElementById('dMesesAhorro');
    var intAhorro = document.getElementById('dIntAhorro');
    var intSub = document.getElementById('dIntSub');
    var saveBadge = document.getElementById('dSaveBadge');
    var barsWrap = document.getElementById('dBarsWrap');
    var carteraTip = document.getElementById('dCarteraTip');

    if (!accel.ok) {
      warnBox.style.display = 'block';
      warnBox.innerHTML = '<strong>Alerta: cuota insuficiente.</strong> Solo los intereses del primer mes son <strong>' + fmtCOP(accel.minInt) + '</strong>. Con tu pago actual (' + fmtCOP(cuota + extra) + '), la deuda nunca baja y crece cada mes. Debes subir la cuota por encima de ' + fmtCOP(accel.minInt + 20000) + '.';
      mesesVal.textContent = 'No baja';
      mesesSub.textContent = 'Interés mensual: ' + fmtCOP(accel.minInt);
      mesesAhorro.textContent = 'Riesgo alto';
      mesesAhorro.className = 'badge badge-red';
      intAhorro.textContent = '$0';
      intSub.textContent = 'Aumenta la cuota para simular';
      barsWrap.innerHTML = '';
      carteraTip.textContent = 'Prioridad inmediata: renegocia tasa o consolida la deuda para que tu cuota mensual supere los intereses.';
      return;
    }

    warnBox.style.display = 'none';
    var anosAcc = accel.meses >= 12 ? (' (' + fmtDec(accel.meses / 12, 1) + ' años)') : '';
    mesesVal.textContent = accel.meses + ' meses' + anosAcc;

    if (!base.ok) {
      mesesSub.textContent = 'Sin abono extra tu deuda crecía cada mes';
      mesesAhorro.textContent = '¡Sales de deuda!';
      mesesAhorro.className = 'badge badge-emerald';
      intAhorro.textContent = 'Enorme';
      intSub.textContent = 'Intereses con abono extra: ' + fmtCOP(accel.intereses);
      saveBadge.textContent = 'Plan viable';
      barsWrap.innerHTML = '';
    } else {
      var diffMeses = Math.max(0, base.meses - accel.meses);
      var diffInt = Math.max(0, base.intereses - accel.intereses);
      mesesSub.textContent = 'Sin abono extra: ' + base.meses + ' meses';
      mesesAhorro.textContent = diffMeses > 0 ? ('-' + diffMeses + ' meses') : 'Igual plazo';
      mesesAhorro.className = 'badge ' + (diffMeses > 0 ? 'badge-emerald' : 'badge-navy');
      intAhorro.textContent = fmtCOP(diffInt);
      intSub.textContent = 'Pagas ' + fmtCOP(accel.intereses) + ' en intereses (vs. ' + fmtCOP(base.intereses) + ')';
      saveBadge.textContent = diffInt > 0 ? ('Ahorras ' + fmtCOP(diffInt)) : 'Agrega un abono extra';

      var mxInt = Math.max(base.intereses, accel.intereses, 1);
      barsWrap.innerHTML =
        '<div><div class="bar-row-head"><span>Intereses pagando solo tu cuota actual</span><strong>' + fmtCOP(base.intereses) + '</strong></div><div class="bar-track"><div class="bar-fill amber" style="width:' + Math.round((base.intereses / mxInt) * 100) + '%"></div></div></div>' +
        '<div><div class="bar-row-head"><span>Intereses con abono extra de ' + fmtCOP(extra) + '/mes</span><strong class="text-emerald">' + fmtCOP(accel.intereses) + '</strong></div><div class="bar-track"><div class="bar-fill emerald" style="width:' + Math.round((accel.intereses / mxInt) * 100) + '%"></div></div></div>';
    }

    // Simulación de Compra de Cartera si la tasa está cara frente a BanRep
    if (tasa > tpmVal + 5 && saldo > 0) {
      var tasaNueva = Math.max(tpmVal + 3, tasa - 5);
      var simCart = simulateLoan(saldo, tasaNueva, cuota + extra);
      var ahorroCart = (simCart.ok && accel.ok) ? Math.max(0, accel.intereses - simCart.intereses) : 0;
      carteraTip.innerHTML = '<strong>Oportunidad de Compra de Cartera:</strong> tu tasa (' + fmtDec(tasa, 1) + '% E.A.) está ' + fmtDec(tasa - tpmVal, 1) + ' puntos por encima de la tasa BanRep (' + fmtDec(tpmVal, 2) + '%). Si negocias bajarla a <strong>' + fmtDec(tasaNueva, 1) + '% E.A.</strong>, te ahorrarías <strong>' + fmtCOP(ahorroCart) + ' adicionales</strong> en intereses.';
    } else {
      carteraTip.innerHTML = '<strong>Buena tasa relativa:</strong> tu tasa (' + fmtDec(tasa, 1) + '% E.A.) está cerca de la referencia del Banco de la República (' + fmtDec(tpmVal, 2) + '%). Tu mejor palanca ahora es mantener abonos constantes a capital.';
    }
  }

  function updateAll() {
    var bannerEl = document.getElementById('versionBannerText');
    if (bannerEl && VERSION_META[state.version]) bannerEl.textContent = VERSION_META[state.version].banner;
    [renderPresupuesto, renderPersonas, renderVida2030, renderFacturas, renderEmpresas].forEach(function (fn) {
      try { fn(); } catch (err) { if (window.console && console.error) console.error(err); }
    });
  }

  var mobileSheet = document.getElementById('mobileSheet');
  var mobileSheetBackdrop = document.getElementById('mobileSheetBackdrop');
  var mMenuBtn = document.getElementById('mMenuBtn');
  var quickMobileTabs = ['presupuesto', 'personas', 'macro', 'radar'];

  function setMobileSheetOpen(open) {
    if (!mobileSheet || !mobileSheetBackdrop) return;
    mobileSheet.classList.toggle('open', open);
    mobileSheetBackdrop.classList.toggle('open', open);
    if (mMenuBtn) mMenuBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
  }

  function selectVersion(ver) {
    state.version = ver;
    document.querySelectorAll('.version-btn, .m-sheet-ver').forEach(function (x) {
      x.classList.toggle('active', x.getAttribute('data-version') === ver);
    });
    updateAll();
  }

  function selectTab(tab) {
    state.tab = tab;
    document.querySelectorAll('.tab-btn').forEach(function (x) {
      var isAct = x.getAttribute('data-tab') === tab;
      x.classList.toggle('active', isAct);
      if (isAct && x.scrollIntoView) {
        try { x.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' }); } catch (e) {}
      }
    });
    document.querySelectorAll('.m-sheet-tab').forEach(function (x) {
      x.classList.toggle('active', x.getAttribute('data-tab') === tab);
    });
    document.querySelectorAll('.m-nav-btn[data-tab]').forEach(function (x) {
      x.classList.toggle('active', x.getAttribute('data-tab') === tab);
    });
    if (mMenuBtn) {
      mMenuBtn.classList.toggle('active', quickMobileTabs.indexOf(tab) === -1);
    }
    document.querySelectorAll('.tab-panel').forEach(function (p) { p.classList.remove('active'); });
    var panel = document.getElementById('tab-' + state.tab);
    if (panel) panel.classList.add('active');
    setMobileSheetOpen(false);
    if (window.innerWidth <= 768) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }

  document.querySelectorAll('.version-btn, .m-sheet-ver').forEach(function (b) {
    b.addEventListener('click', function () {
      selectVersion(this.getAttribute('data-version'));
    });
  });

  document.querySelectorAll('.tab-btn, .m-nav-btn[data-tab], .m-sheet-tab').forEach(function (b) {
    b.addEventListener('click', function () {
      selectTab(this.getAttribute('data-tab'));
    });
  });

  if (mMenuBtn) {
    mMenuBtn.addEventListener('click', function () {
      setMobileSheetOpen(!mobileSheet.classList.contains('open'));
    });
  }
  if (mobileSheetBackdrop) {
    mobileSheetBackdrop.addEventListener('click', function () { setMobileSheetOpen(false); });
  }
  var mobileSheetClose = document.getElementById('mobileSheetClose');
  if (mobileSheetClose) {
    mobileSheetClose.addEventListener('click', function () { setMobileSheetOpen(false); });
  }

  // Pasos guiados de Mi Presupuesto en móvil (1. Mis Datos -> 2. Diagnóstico -> 3. Histórico)
  function setBudgetStep(step) {
    var sec = document.getElementById('tab-presupuesto');
    if (!sec) return;
    sec.setAttribute('data-bstep', step);
    document.querySelectorAll('.bm-step-btn').forEach(function (b) {
      b.classList.toggle('active', b.getAttribute('data-bstep') === step);
    });
    if (window.innerWidth <= 1080) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }
  document.querySelectorAll('.bm-step-btn, .bm-next-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      setBudgetStep(this.getAttribute('data-bstep'));
    });
  });

  // Eventos de Mi Presupuesto (Alzas y Bajas)
  document.querySelectorAll('.b-preset').forEach(function (b) {
    b.addEventListener('click', function () {
      var key = this.getAttribute('data-preset');
      if (!BUDGET_PRESETS[key]) return;
      document.querySelectorAll('.b-preset').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      applyBudgetValues(BUDGET_PRESETS[key]);
      renderPresupuesto();
    });
  });

  document.getElementById('bIngresoInput').addEventListener('input', function () {
    document.getElementById('bIngresoSlider').value = Math.min(25000000, Math.max(SMLMV_2026, safeNum(this.value)));
    renderPresupuesto();
  });
  document.getElementById('bIngresoSlider').addEventListener('input', function () {
    document.getElementById('bIngresoInput').value = Math.round(safeNum(this.value));
    renderPresupuesto();
  });
  document.querySelectorAll('.b-vinc-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.bVinc = this.getAttribute('data-vinc');
      document.querySelectorAll('.b-vinc-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderPresupuesto();
    });
  });
  ['bRemInput', 'bCdtInput', 'bGastoDeudas', 'bGastoVivienda', 'bGastoMercado', 'bGastoGas', 'bGastoExt', 'bGastoOcio', 'bGastoOtros'].forEach(function (id) {
    document.getElementById(id).addEventListener('input', renderPresupuesto);
  });

  // Eventos del Simulador de Salida de Deudas
  document.querySelectorAll('.d-input').forEach(function (el) {
    el.addEventListener('input', renderDebtSimulator);
  });
  document.querySelectorAll('.d-preset').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var p = DEBT_PRESETS[this.getAttribute('data-dpreset')];
      if (!p) return;
      document.querySelectorAll('.d-preset').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      document.getElementById('dSaldoInput').value = p.saldo;
      document.getElementById('dTasaInput').value = p.tasa;
      document.getElementById('dCuotaInput').value = p.cuota;
      document.getElementById('dExtraInput').value = p.extra;
      renderDebtSimulator();
    });
  });
  var dUseLibreBtn = document.getElementById('dUseLibreBtn');
  if (dUseLibreBtn) {
    dUseLibreBtn.addEventListener('click', function () {
      var libre = lastBudgetSnapshot ? Math.max(0, lastBudgetSnapshot.libre) : 0;
      document.getElementById('dExtraInput').value = Math.round((libre * 0.5) / 10000) * 10000;
      renderDebtSimulator();
    });
  }

  // Eventos del Histórico Mes a Mes
  var bHistSaveBtn = document.getElementById('bHistSaveBtn');
  if (bHistSaveBtn) {
    bHistSaveBtn.addEventListener('click', function () {
      if (!lastBudgetSnapshot) renderPresupuesto();
      var mes = (document.getElementById('bHistMonth').value || '2026-12').trim();
      var entry = Object.assign({ mes: mes }, lastBudgetSnapshot);
      var idx = budgetHistory.findIndex(function (x) { return x.mes === mes; });
      if (idx >= 0) budgetHistory[idx] = entry;
      else budgetHistory.push(entry);
      saveBudgetHistory();
      renderBudgetHistory();
      bHistSaveBtn.textContent = '¡Guardado!';
      setTimeout(function () { bHistSaveBtn.textContent = 'Guardar mes'; }, 1600);
    });
  }
  var bHistSampleBtn = document.getElementById('bHistSampleBtn');
  if (bHistSampleBtn) {
    bHistSampleBtn.addEventListener('click', function () {
      budgetHistory = [
        { mes: '2026-09', neto: 3680000, gastos: 3150000, impuestos: 295000, libre: 530000 },
        { mes: '2026-10', neto: 3680000, gastos: 3260000, impuestos: 318000, libre: 420000 },
        { mes: '2026-11', neto: 3680000, gastos: 3340000, impuestos: 342000, libre: 340000 },
        { mes: '2026-12', neto: lastBudgetSnapshot ? lastBudgetSnapshot.neto : 3620000, gastos: lastBudgetSnapshot ? lastBudgetSnapshot.gastos : 3419500, impuestos: lastBudgetSnapshot ? lastBudgetSnapshot.impuestos : 405000, libre: lastBudgetSnapshot ? lastBudgetSnapshot.libre : 200500 }
      ];
      saveBudgetHistory();
      renderBudgetHistory();
    });
  }
  var bHistClearBtn = document.getElementById('bHistClearBtn');
  if (bHistClearBtn) {
    bHistClearBtn.addEventListener('click', function () {
      budgetHistory = [];
      saveBudgetHistory();
      renderBudgetHistory();
    });
  }
  var bHistCsvBtn = document.getElementById('bHistCsvBtn');
  if (bHistCsvBtn) {
    bHistCsvBtn.addEventListener('click', function () {
      if (!budgetHistory.length) return;
      var rows = ['Mes,Ingreso_Neto_COP,Gastos_y_Deudas_COP,Impuestos_Estado_COP,Saldo_Libre_COP'].concat(
        budgetHistory.map(function (r) { return [r.mes, r.neto, r.gastos, r.impuestos, r.libre].join(','); })
      );
      var url = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' }));
      var a = document.createElement('a'); a.href = url; a.download = 'historico_presupuesto_colombia.csv'; a.click(); URL.revokeObjectURL(url);
    });
  }
  var bPdfBtn = document.getElementById('bPdfBtn');
  if (bPdfBtn) {
    bPdfBtn.addEventListener('click', function () {
      window.print();
    });
  }

  var bBackupExportBtn = document.getElementById('bBackupExportBtn');
  if (bBackupExportBtn) {
    bBackupExportBtn.addEventListener('click', function () {
      var payload = {
        app: 'Observatorio Economico Colombia',
        version: 1,
        fecha_respaldo: new Date().toISOString(),
        presupuesto: getBudgetValues(),
        historico: budgetHistory,
        deuda_sim: {
          saldo: safeNum(document.getElementById('dSaldoInput').value),
          tasa: safeNum(document.getElementById('dTasaInput').value),
          cuota: safeNum(document.getElementById('dCuotaInput').value),
          extra: safeNum(document.getElementById('dExtraInput').value)
        },
        facturas: state.facturas || []
      };
      var fechaTag = new Date().toISOString().slice(0, 10);
      var url = URL.createObjectURL(new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8;' }));
      var a = document.createElement('a');
      a.href = url;
      a.download = 'respaldo_observatorio_' + fechaTag + '.json';
      a.click();
      URL.revokeObjectURL(url);
      bBackupExportBtn.textContent = '¡Descargado!';
      setTimeout(function () { bBackupExportBtn.textContent = 'Respaldo JSON'; }, 1800);
    });
  }

  var bBackupImportBtn = document.getElementById('bBackupImportBtn');
  var bBackupFile = document.getElementById('bBackupFile');
  if (bBackupImportBtn && bBackupFile) {
    bBackupImportBtn.addEventListener('click', function () { bBackupFile.click(); });
    bBackupFile.addEventListener('change', function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function (ev) {
        try {
          var obj = JSON.parse(String(ev.target.result || ''));
          if (obj.presupuesto) {
            applyBudgetValues(obj.presupuesto);
            saveBudgetValues(obj.presupuesto);
          }
          if (Array.isArray(obj.historico)) {
            budgetHistory = obj.historico;
            saveBudgetHistory();
          }
          if (obj.deuda_sim) {
            document.getElementById('dSaldoInput').value = Math.round(safeNum(obj.deuda_sim.saldo));
            document.getElementById('dTasaInput').value = safeNum(obj.deuda_sim.tasa);
            document.getElementById('dCuotaInput').value = Math.round(safeNum(obj.deuda_sim.cuota));
            document.getElementById('dExtraInput').value = Math.round(safeNum(obj.deuda_sim.extra));
          }
          if (Array.isArray(obj.facturas)) {
            state.facturas = obj.facturas;
            try { localStorage.setItem('obs_facturas_v2', JSON.stringify(state.facturas)); } catch (err) {}
            renderFacturas();
          }
          renderPresupuesto();
          renderBudgetHistory();
          bBackupImportBtn.textContent = '¡Restaurado!';
          setTimeout(function () { bBackupImportBtn.textContent = 'Restaurar JSON'; }, 2000);
        } catch (err) {
          alert('El archivo seleccionado no es un respaldo válido del Observatorio.');
        }
        bBackupFile.value = '';
      };
      reader.readAsText(file);
    });
  }

  var bHistBody = document.getElementById('bHistBody');
  if (bHistBody) {
    bHistBody.addEventListener('click', function (e) {
      var btn = e.target.closest('.b-hist-del');
      if (btn) {
        budgetHistory.splice(parseInt(btn.getAttribute('data-i'), 10), 1);
        saveBudgetHistory();
        renderBudgetHistory();
      }
    });
  }
  renderBudgetHistory();

  document.getElementById('bGoRentaBtn').addEventListener('click', function () {
    var sal = safeNum(document.getElementById('bIngresoInput').value);
    document.getElementById('pSalarioInput').value = Math.round(sal);
    document.getElementById('pSalarioSlider').value = Math.min(25000000, Math.max(SMLMV_2026, Math.round(sal)));
    renderPersonas();
    selectTab('personas');
  });

  document.getElementById('bShareBtn').addEventListener('click', function () {
    var btn = this;
    var mes = document.getElementById('bVerdictMes').textContent;
    var libre = document.getElementById('bLibreSel').textContent;
    var txt = 'Mi presupuesto en el Observatorio Económico Colombia (' + VERSION_META[state.version].name + '):\n' +
      '• Impacto mensual: ' + mes + '\n' +
      '• Saldo libre estimado: ' + libre + '/mes\n' +
      'Simula el tuyo aquí: https://juanquimbayo311.github.io/observatorio-economico-colombia/';
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(txt).then(function () {
        btn.textContent = '¡Copiado!';
        setTimeout(function () { btn.textContent = 'Copiar resumen'; }, 2000);
      });
    }
  });

  try {
    var savedBudget = localStorage.getItem('obs_presupuesto_v1');
    if (savedBudget) applyBudgetValues(JSON.parse(savedBudget));
  } catch (e) {}

  // Guía + Conversor
  document.getElementById('guideToggleBtn').addEventListener('click', function () {
    var open = document.getElementById('guideContent').classList.toggle('open');
    document.getElementById('guideArrow').textContent = open ? '▲' : '▼';
  });
  document.getElementById('convUvtInput').addEventListener('input', function () {
    document.getElementById('convCopInput').value = this.value === '' ? '' : Math.round(safeNum(this.value) * UVT_2026);
  });
  document.getElementById('convCopInput').addEventListener('input', function () {
    document.getElementById('convUvtInput').value = this.value === '' ? '' : (safeNum(this.value) / UVT_2026).toFixed(2);
  });
  document.querySelectorAll('.conv-preset').forEach(function (b) {
    b.addEventListener('click', function () {
      var u = parseInt(this.getAttribute('data-uvt'), 10);
      document.getElementById('convUvtInput').value = u;
      document.getElementById('convCopInput').value = Math.round(u * UVT_2026);
    });
  });

  // Personas (Hoy)
  function setSal(v) {
    var n = Math.round(safeNum(v));
    document.getElementById('pSalarioInput').value = n;
    document.getElementById('pSalarioSlider').value = Math.min(25000000, Math.max(SMLMV_2026, n));
    document.querySelectorAll('.salary-preset').forEach(function (b) { b.classList.toggle('active', parseInt(b.getAttribute('data-sal'), 10) === n); });
    renderPersonas();
  }
  document.getElementById('pSalarioInput').addEventListener('input', function () {
    document.getElementById('pSalarioSlider').value = Math.min(25000000, Math.max(SMLMV_2026, safeNum(this.value)));
    renderPersonas();
  });
  document.getElementById('pSalarioSlider').addEventListener('input', function () { setSal(this.value); });
  document.querySelectorAll('.salary-preset').forEach(function (b) { b.addEventListener('click', function () { setSal(this.getAttribute('data-sal')); }); });
  document.getElementById('pResumenBody').addEventListener('click', function (e) {
    var tr = e.target.closest('tr[data-pick]');
    if (tr) setSal(tr.getAttribute('data-pick'));
  });
  document.querySelectorAll('.p-vinc-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.pVinc = this.getAttribute('data-vinc');
      document.querySelectorAll('.p-vinc-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderPersonas();
    });
  });
  document.querySelectorAll('.p-dep-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.pDep = parseInt(this.getAttribute('data-dep'), 10) || 0;
      document.querySelectorAll('.p-dep-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderPersonas();
    });
  });
  ['pDedInput', 'pCdtInput', 'pRemInput'].forEach(function (id) { document.getElementById(id).addEventListener('input', renderPersonas); });

  // Vida 2027-2030
  document.getElementById('profilesGrid').addEventListener('click', function (e) {
    var c = e.target.closest('.profile-card');
    if (!c) return;
    var idx = parseInt(c.getAttribute('data-prof'), 10);
    var p = PROFILES[idx];
    state.activeProf = idx; state.vVinc = p.vinc; state.vVeh = p.veh;
    document.getElementById('vSalInput').value = p.sal;
    document.getElementById('vExtInput').value = p.ext;
    document.getElementById('vEntInput').value = p.ent;
    document.getElementById('vRemInput').value = p.rem;
    document.querySelectorAll('.v-vinc-btn').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-vinc') === p.vinc); });
    document.querySelectorAll('.v-veh-btn').forEach(function (x) { x.classList.toggle('active', x.getAttribute('data-veh') === p.veh); });
    renderProfiles(); renderVida2030();
  });
  ['vSalInput', 'vInc2027', 'vInc2830', 'vExtInput', 'vEntInput', 'vRemInput'].forEach(function (id) { document.getElementById(id).addEventListener('input', renderVida2030); });
  document.querySelectorAll('.v-vinc-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.vVinc = this.getAttribute('data-vinc');
      document.querySelectorAll('.v-vinc-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderVida2030();
    });
  });
  document.querySelectorAll('.v-veh-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.vVeh = this.getAttribute('data-veh');
      document.querySelectorAll('.v-veh-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderVida2030();
    });
  });
  document.getElementById('printPdfBtn').addEventListener('click', function () { window.print(); });

  // Facturas
  var dz = document.getElementById('fDropzone'), fi = document.getElementById('fFileInput');
  dz.addEventListener('click', function () { fi.click(); });
  dz.addEventListener('dragover', function (e) { e.preventDefault(); dz.classList.add('dragover'); });
  dz.addEventListener('dragleave', function () { dz.classList.remove('dragover'); });
  dz.addEventListener('drop', function (e) { e.preventDefault(); dz.classList.remove('dragover'); if (e.dataTransfer.files[0]) handleFile(e.dataTransfer.files[0]); });
  fi.addEventListener('change', function () { if (this.files[0]) handleFile(this.files[0]); });
  document.getElementById('fForm').addEventListener('submit', function (e) {
    e.preventDefault();
    var d = document.getElementById('fDesc').value.trim(), f = document.getElementById('fFecha').value, m = safeNum(document.getElementById('fMonto').value), c = document.getElementById('fCat').value;
    if (!d || m <= 0) return;
    state.facturas.unshift({ desc: d, fecha: f, monto: m, cat: c });
    try { localStorage.setItem('obs_facturas_v2', JSON.stringify(state.facturas)); } catch (err) {}
    document.getElementById('fDesc').value = ''; document.getElementById('fMonto').value = '';
    document.getElementById('fPreviewBox').classList.remove('show');
    renderFacturas();
  });
  document.getElementById('fBody').addEventListener('click', function (e) {
    var b = e.target.closest('.f-del');
    if (b) { state.facturas.splice(parseInt(b.getAttribute('data-i'), 10), 1); try { localStorage.setItem('obs_facturas_v2', JSON.stringify(state.facturas)); } catch (err) {} renderFacturas(); }
  });
  document.getElementById('fSampleBtn').addEventListener('click', function () {
    state.facturas = [
      { desc: 'Supermercado (Canasta Básica)', fecha: '2026-12-01', monto: 260000, cat: 'canasta' },
      { desc: 'Pedido Temu (<US$200)', fecha: '2026-12-02', monto: 220000, cat: 'ext' },
      { desc: 'Gasolina Corriente', fecha: '2026-12-02', monto: 150000, cat: 'gas' },
      { desc: 'Almuerzo Restaurante', fecha: '2026-12-03', monto: 90000, cat: 'rest' },
      { desc: 'Boleta Concierto', fecha: '2026-12-03', monto: 300000, cat: 'cine' },
      { desc: 'Aseo y Ropa', fecha: '2026-12-04', monto: 340000, cat: 'ropa' }
    ];
    try { localStorage.setItem('obs_facturas_v2', JSON.stringify(state.facturas)); } catch (err) {}
    renderFacturas();
  });
  document.getElementById('fClearBtn').addEventListener('click', function () {
    state.facturas = [];
    try { localStorage.setItem('obs_facturas_v2', '[]'); } catch (err) {}
    renderFacturas();
  });
  document.getElementById('fCsvBtn').addEventListener('click', function () {
    if (!state.facturas.length) return;
    var rows = ['Fecha,Descripcion,Categoria,Monto_COP'].concat(state.facturas.map(function (f) { return [f.fecha, '"' + f.desc.replace(/"/g, '""') + '"', f.cat, f.monto].join(','); }));
    var url = URL.createObjectURL(new Blob([rows.join('\n')], { type: 'text/csv;charset=utf-8;' }));
    var a = document.createElement('a'); a.href = url; a.download = 'mis_facturas_2026.csv'; a.click(); URL.revokeObjectURL(url);
  });

  // Empresas
  ['eGananciaInput', 'eIcaInput', 'eGmfInput', 'eEmpCount', 'eSalCopInput', 'eIncSalInput'].forEach(function (id) {
    var el = document.getElementById(id);
    if (el) el.addEventListener('input', renderEmpresas);
  });
  var eArlSel = document.getElementById('eArlSelect');
  if (eArlSel) eArlSel.addEventListener('change', renderEmpresas);
  document.querySelectorAll('.e-sal-pill').forEach(function (b) {
    b.addEventListener('click', function () {
      var sm = parseFloat(this.getAttribute('data-sm')) || 1;
      document.getElementById('eSalCopInput').value = Math.round(sm * SMLMV_2026);
      renderEmpresas();
    });
  });
  document.querySelectorAll('.e-preset').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = EMP_PRESETS[this.getAttribute('data-epreset')];
      if (!p) return;
      document.querySelectorAll('.e-preset').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      document.getElementById('eGananciaInput').value = p.gan;
      document.getElementById('eIcaInput').value = p.ica;
      document.getElementById('eGmfInput').value = p.gmf;
      document.getElementById('eEmpCount').value = p.emp;
      document.getElementById('eSalCopInput').value = p.salCop;
      document.getElementById('eIncSalInput').value = p.inc;
      document.getElementById('eArlSelect').value = p.arl;
      state.eSec = p.sec;
      document.querySelectorAll('.e-sec-btn').forEach(function (x) {
        x.classList.toggle('active', x.getAttribute('data-sec') === state.eSec);
      });
      renderEmpresas();
    });
  });
  document.querySelectorAll('.e-sec-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.eSec = this.getAttribute('data-sec');
      document.querySelectorAll('.e-sec-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderEmpresas();
    });
  });

  // Comparador, Lab, Glosario, Tooltips
  document.getElementById('cSearch').addEventListener('input', function () { state.compSearch = this.value; renderComparador(); });
  document.getElementById('cPills').addEventListener('click', function (e) { var b = e.target.closest('.c-cat-btn'); if (b) { state.compCat = b.getAttribute('data-cat'); renderComparador(); } });
  document.querySelectorAll('.subtab-btn').forEach(function (b) {
    b.addEventListener('click', function () {
      state.labTab = this.getAttribute('data-lab');
      document.querySelectorAll('.subtab-btn').forEach(function (x) { x.classList.remove('active'); });
      this.classList.add('active');
      renderLab();
    });
  });
  document.getElementById('labGrid').addEventListener('click', function (e) {
    var t = e.target.closest('.acc-trigger');
    if (t) { var o = t.nextElementSibling.classList.toggle('open'); t.lastElementChild.textContent = o ? '▲' : '▼'; }
  });
  document.getElementById('gSearch').addEventListener('input', function () { state.glossSearch = this.value; renderGlosario(); });
  document.addEventListener('click', function (e) {
    var btn = e.target.closest('.tip-btn');
    document.querySelectorAll('.tip-wrap.open').forEach(function (w) { if (!btn || !w.contains(btn)) w.classList.remove('open'); });
    if (btn) btn.parentElement.classList.toggle('open');
  });


  // Inicialización
  renderProfiles();
  initFacturas();
  buildSVG('svgPrimWrap', 'macroPrimDetail', PRIM_DATA, -5.2, 1.2, [{ v: 0, lbl: 'Equilibrio 0%', col: '#0f2942' }]);
  buildSVG('svgDebtWrap', 'macroDebtDetail', DEBT_DATA, 50, 155, [{ v: 71, lbl: 'Límite Regla Fiscal (71%)', col: '#d97706' }, { v: 55, lbl: 'Ancla (55%)', col: '#0d9488' }]);
  renderComparador();
  renderLab();
  renderGlosario();
  updateAll();
  var radarCtrl = window.ObsRadar.init(state, renderPresupuesto);
  radarCtrl.loadRadar();

  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    navigator.serviceWorker.register('sw.js').catch(function () {});
  }
});
