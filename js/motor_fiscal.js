/* =========================================================================
   MOTOR FISCAL Y CONSTANTES TRIBUTARIAS (2026) — Observatorio Ciudadano
   ========================================================================= */
(function (global) {
  var UVT_2026 = 52374;
  var SMLMV_2026 = 1750905;
  var SMLMV_2027 = 1927746; // Acuerdo tripartito 15 dic 2026 (+10,10%)
  var AUX_TRANS_2026 = 249095;
  var AUX_TRANS_2027 = 294254; // Acuerdo tripartito 15 dic 2026 (+18,13%)

  var VERSION_META = {
    vigente: {
      name: 'Norma Vigente (Ley 2277/2022)',
      banner: 'Reglas actuales: renta desde 1.090 UVT ($57,1M), tope declarar 1.400 UVT ($73,3M), salud 4% dependientes, CDT con 55,43% exento y renta empresas 35%.'
    },
    radicado: {
      name: 'Radicado Gobierno (29 Oct 2026)',
      banner: 'Texto inicial (29 oct): tramo 9% desde 720 UVT ($37,7M), eliminaba componente inflacionario de CDT, subía salud desde 2 SMLMV y bajaba renta empresas al 33%/31%.'
    },
    ponencia: {
      name: 'Ponencia Positiva (2 Dic 2026)',
      banner: 'Ponencia 586 págs (2 dic): salvó canasta, suavizó salud (4,5% y 5%), bajó tope declarar a 1.040 UVT ($54,5M), fijó remesas 3%, sobretasa 40% (>=38.000 UVT) y descuento 50% ICA/GMF.'
    },
    debate1: {
      name: 'Ley Aprobada (Conciliación · 21 Dic 2026)',
      banner: 'APROBADA EN CONGRESO (21 dic 2026 · Senado 55-36, Cámara 111-42 · Gaceta 2042 · 166 arts. → sanción presidencial, rige 1 ene 2027): Renta desde 720 UVT (9%), declarar 1.040 UVT ($54,5M), 25% exenta baja a 630 UVT; salud 4%–6,5% dep. y 12,5%–15% indep.; empresas 35% + sobretasa 40% (>=38.000 UVT) y Art. 114-1 solo <=3 SMLMV. SE CAYERON: patrimonio/riqueza, SOAT motos, remesas 3% y boletas.'
    }
  };

  function safeNum(v) {
    var n = parseFloat(v);
    return isNaN(n) || !isFinite(n) || n < 0 ? 0 : n;
  }
  function fmtCOP(v) {
    var n = Math.round(isFinite(v) ? v : 0);
    return (n < 0 ? '-' : '') + '$' + Math.abs(n).toLocaleString('es-CO');
  }
  function fmtDec(v, d) {
    return (isFinite(v) ? v : 0).toLocaleString('es-CO', { minimumFractionDigits: d, maximumFractionDigits: d });
  }

  /* =====================================================================
     2. MOTORES TRIBUTARIOS EXACTOS
     ===================================================================== */
  function rentaArt241(rlgUVT, ver) {
    if (rlgUVT <= 0) return 0;
    if (ver === 'vigente') {
      if (rlgUVT <= 1090) return 0;
      if (rlgUVT <= 1700) return (rlgUVT - 1090) * 0.19;
      if (rlgUVT <= 4100) return (rlgUVT - 1700) * 0.28 + 116;
      if (rlgUVT <= 8670) return (rlgUVT - 4100) * 0.33 + 788;
      if (rlgUVT <= 18970) return (rlgUVT - 8670) * 0.35 + 2296;
      if (rlgUVT <= 31000) return (rlgUVT - 18970) * 0.37 + 5901;
      return (rlgUVT - 31000) * 0.39 + 10352;
    }
    if (rlgUVT <= 720) return 0;
    if (rlgUVT <= 1090) return (rlgUVT - 720) * 0.09;
    if (rlgUVT <= 1700) return (rlgUVT - 1090) * 0.19 + 33;
    if (rlgUVT <= 4100) return (rlgUVT - 1700) * 0.28 + 149;
    if (rlgUVT <= 8670) return (rlgUVT - 4100) * 0.33 + 821;
    return (rlgUVT - 8670) * 0.39 + 2329;
  }

  function tasaSalud(sm, vinc, ver) {
    if (vinc === 'asalariado') {
      if (ver === 'vigente') return 0.04;
      if (ver === 'radicado') {
        if (sm <= 2) return 0.04;
        if (sm <= 4) return 0.055;
        if (sm <= 5) return 0.06;
        if (sm <= 10) return 0.065;
        if (sm <= 15) return 0.07;
        if (sm <= 20) return 0.075;
        return 0.08;
      }
      if (ver === 'debate1') {
        if (sm <= 3) return 0.04;
        if (sm <= 4) return 0.045;
        if (sm <= 5) return 0.05;
        if (sm <= 10) return 0.055;
        if (sm <= 15) return 0.06;
        return 0.065;
      }
      if (sm <= 2) return 0.04;
      if (sm <= 3) return 0.045;
      if (sm <= 4) return 0.05;
      if (sm <= 5) return 0.06;
      if (sm <= 10) return 0.07;
      if (sm <= 15) return 0.08;
      if (sm <= 20) return 0.085;
      return 0.09;
    } else {
      if (ver === 'vigente') return 0.125;
      if (ver === 'debate1') {
        if (sm <= 3) return 0.125;
        if (sm <= 4) return 0.13;
        if (sm <= 5) return 0.135;
        if (sm <= 10) return 0.14;
        if (sm <= 15) return 0.145;
        return 0.15;
      }
      if (sm <= 2) return 0.125;
      if (sm <= 4) return 0.13;
      if (sm <= 5) return 0.135;
      if (sm <= 10) return 0.14;
      if (sm <= 15) return 0.145;
      if (sm <= 20) return 0.15;
      return 0.155;
    }
  }

  function calcularPersona(p, ver, uvtY, smlmvY) {
    var uvt = uvtY || UVT_2026;
    var smVal = smlmvY || SMLMV_2026;
    var sal = safeNum(p.sal);
    var meses = p.vinc === 'asalariado' ? 13 : 12;
    var ingLab = sal * meses;
    var ibc = p.vinc === 'asalariado' ? sal : Math.max(smVal, sal * 0.40);
    var sm = ibc / smVal;

    var tSal = tasaSalud(sm, p.vinc, ver);
    var saludMes = ibc * tSal;
    var saludAnual = saludMes * 12;
    var tPens = p.vinc === 'asalariado' ? 0.04 : 0.16;
    var fsp = (p.vinc === 'asalariado' && sm >= 4) ? 0.01 : 0;
    var pensAnual = ibc * (tPens + fsp) * 12;

    var cdtInt = safeNum(p.cdtInt);
    var cdtGrav = (ver === 'vigente' || ver === 'debate1') ? cdtInt * (1 - 0.5543) : cdtInt;
    var bruto = ingLab + cdtInt;
    var neto = Math.max(0, (ingLab + cdtGrav) - saludAnual - pensAnual);

    var ded = safeNum(p.ded);
    var tope25 = (ver === 'vigente' ? 790 : 630) * uvt;
    var ex25 = Math.min(Math.max(0, neto - ded) * 0.25, tope25);
    var topeGlob = Math.min(neto * 0.40, (ver === 'vigente' ? 1340 : 1180) * uvt);
    var benef = Math.min(ex25 + ded, topeGlob);
    var dedDep = ver === 'vigente' ? (p.dep || 0) * 72 * uvt : 0;

    var rlgCOP = Math.max(0, neto - benef - dedDep);
    var rlgUVT = rlgCOP / uvt;
    var rentaCOP = rentaArt241(rlgUVT, ver) * uvt;

    var remTax = (ver === 'ponencia') ? safeNum(p.remMes) * 12 * 0.03 : 0;
    var topeDeclUVT = (ver === 'ponencia' || ver === 'debate1') ? 1040 : 1400;
    var topeDeclCOP = topeDeclUVT * uvt;
    var declara = (bruto >= topeDeclCOP) || ((ver === 'ponencia' || ver === 'debate1') && rlgUVT > 720);

    return {
      bruto: bruto, ibc: ibc, sm: sm, tSal: tSal, saludMes: saludMes, saludAnual: saludAnual,
      pensAnual: pensAnual, neto: neto, benef: benef + dedDep, rlgCOP: rlgCOP, rlgUVT: rlgUVT,
      rentaCOP: rentaCOP, remTax: remTax, topeDeclCOP: topeDeclCOP, topeDeclUVT: topeDeclUVT, declara: declara
    };
  }


  global.ObsFiscal = {
    UVT_2026: UVT_2026,
    SMLMV_2026: SMLMV_2026,
    SMLMV_2027: SMLMV_2027,
    AUX_TRANS_2026: AUX_TRANS_2026,
    AUX_TRANS_2027: AUX_TRANS_2027,
    VERSION_META: VERSION_META,
    safeNum: safeNum,
    fmtCOP: fmtCOP,
    fmtDec: fmtDec,
    rentaArt241: rentaArt241,
    tasaSalud: tasaSalud,
    calcularPersona: calcularPersona
  };
})(window);
