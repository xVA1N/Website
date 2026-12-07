/* MeinKamerad – PowerPoint-Datei (.pptx) ohne fremde Bibliothek: ZIP (ohne Kompression) mit den nötigen
   Office-Open-XML-Teilen. Eine Folie je Bild (16:9) mit Titel, Unterzeile, Bild und Fußzeile.
   seiten: [{ jpeg: Uint8Array, w, h, titel, unter, fuss }] – dasselbe Format wie das PDF im Sandkasten.
   Teil von index.html, Reihenfolge der Skripte beachten. */
'use strict';

/* ----- ZIP (Methode „stored“) ----- */
var ZIP_CRC = (function () {
  var t = new Uint32Array(256);
  for (var n = 0; n < 256; n++) { var c = n; for (var k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
function zipCrc(u) { var c = 0xFFFFFFFF; for (var i = 0; i < u.length; i++) c = ZIP_CRC[(c ^ u[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; }
function zipUtf8(s) { return new TextEncoder().encode(s); }
// dateien: [{ name, daten: Uint8Array | string }] → Blob
function zipBauen(dateien, mime) {
  var teile = [], zentral = [], pos = 0;
  var le = function (n, b) { var a = []; for (var i = 0; i < b; i++) a.push((n >>> (8 * i)) & 255); return a; };
  dateien.forEach(function (d) {
    var daten = typeof d.daten === 'string' ? zipUtf8(d.daten) : d.daten, name = zipUtf8(d.name), crc = zipCrc(daten);
    // Version 2.0, Bit 11 = Namen in UTF-8, keine Kompression, feste Zeit 1.1.2024 0:00
    var kopf = [].concat([0x50, 0x4B, 0x03, 0x04], le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x5821, 2), le(crc, 4), le(daten.length, 4), le(daten.length, 4), le(name.length, 2), le(0, 2));
    teile.push(new Uint8Array(kopf), name, daten);
    zentral.push(new Uint8Array([].concat([0x50, 0x4B, 0x01, 0x02], le(20, 2), le(20, 2), le(0x0800, 2), le(0, 2), le(0, 2), le(0x5821, 2), le(crc, 4), le(daten.length, 4), le(daten.length, 4),
      le(name.length, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 2), le(0, 4), le(pos, 4))), name);
    pos += kopf.length + name.length + daten.length;
  });
  var zLaenge = zentral.reduce(function (a, u) { return a + u.length; }, 0);
  var ende = new Uint8Array([].concat([0x50, 0x4B, 0x05, 0x06], le(0, 2), le(0, 2), le(dateien.length, 2), le(dateien.length, 2), le(zLaenge, 4), le(pos, 4), le(0, 2)));
  return new Blob(teile.concat(zentral, [ende]), { type: mime || 'application/zip' });
}

/* ----- PowerPoint ----- */
var PX_NS = 'xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships" xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main"';
var PX_KOPF = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
var PX_REL = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/';
var PX_BREITE = 12192000, PX_HOEHE = 6858000;   // 16:9 in EMU
function pxEsc(t) { return String(t || '').replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, ''); }
function pxRels(liste) {
  return PX_KOPF + '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">' +
    liste.map(function (r, i) { return '<Relationship Id="rId' + (i + 1) + '" Type="' + (r[0].indexOf('http') === 0 ? r[0] : PX_REL + r[0]) + '" Target="' + r[1] + '"/>'; }).join('') + '</Relationships>';
}
var PX_BAUM_ANFANG = '<p:nvGrpSpPr><p:cNvPr id="1" name=""/><p:cNvGrpSpPr/><p:nvPr/></p:nvGrpSpPr><p:grpSpPr><a:xfrm><a:off x="0" y="0"/><a:ext cx="0" cy="0"/><a:chOff x="0" y="0"/><a:chExt cx="0" cy="0"/></a:xfrm></p:grpSpPr>';
function pxText(id, name, x, y, w, h, text, groesse, fett, farbe, anker) {
  return '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="' + name + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>' +
    '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
    '<p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="' + (anker || 't') + '"><a:noAutofit/></a:bodyPr><a:lstStyle/><a:p><a:r>' +
    '<a:rPr lang="de-DE" sz="' + groesse + '"' + (fett ? ' b="1"' : '') + ' dirty="0"><a:solidFill><a:srgbClr val="' + farbe + '"/></a:solidFill><a:latin typeface="+mn-lt"/></a:rPr>' +
    '<a:t>' + pxEsc(text) + '</a:t></a:r></a:p></p:txBody></p:sp>';
}
// Textfolie: s = { titel, unter, fuss, zeilen: [{ t, fett }] } (ohne Bild)
function pxTextFolie(s) {
  var rand = 457200, titelH = 560000, fussH = 260000, oben = rand + titelH + 160000, bw = PX_BREITE - 2 * rand;
  var laenge = s.zeilen.reduce(function (a, z) { return a + (z.t || '').length + 40; }, 0);
  var gr = laenge > 1400 ? 1100 : laenge > 900 ? 1300 : laenge > 500 ? 1500 : 1800;
  var absaetze = s.zeilen.map(function (z) {
    return '<a:p><a:pPr><a:spcBef><a:spcPts val="' + (z.fett ? 900 : 200) + '"/></a:spcBef></a:pPr><a:r><a:rPr lang="de-DE" sz="' + (z.fett ? gr + 100 : gr) + '"' + (z.fett ? ' b="1"' : '') + ' dirty="0"><a:solidFill><a:srgbClr val="' + (z.fett ? '3D5A3D' : '1F2A1F') + '"/></a:solidFill><a:latin typeface="+mn-lt"/></a:rPr><a:t>' + pxEsc(z.t) + '</a:t></a:r></a:p>';
  }).join('') || '<a:p><a:endParaRPr lang="de-DE"/></a:p>';
  return PX_KOPF + '<p:sld ' + PX_NS + '><p:cSld><p:spTree>' + PX_BAUM_ANFANG +
    pxText(2, 'Titel', rand, rand, bw, titelH, s.titel, 2800, true, '1F2A1F', 'b') +
    '<p:sp><p:nvSpPr><p:cNvPr id="3" name="Inhalt"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr><p:spPr><a:xfrm><a:off x="' + rand + '" y="' + oben + '"/><a:ext cx="' + bw + '" cy="' + (PX_HOEHE - oben - rand - fussH - 100000) + '"/></a:xfrm>' +
    '<a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr><p:txBody><a:bodyPr wrap="square" lIns="0" tIns="0" rIns="0" bIns="0" anchor="t"><a:noAutofit/></a:bodyPr><a:lstStyle/>' + absaetze + '</p:txBody></p:sp>' +
    pxText(4, 'Fußzeile', rand, PX_HOEHE - rand - fussH, bw, fussH, s.fuss, 1000, false, '737373', 'b') +
    '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}
function pxFolie(s) {
  if (!s.jpeg) return pxTextFolie(s);
  var rand = 457200, titelH = 560000, unterH = 300000, fussH = 260000;
  var oben = rand + titelH + 80000 + unterH + 120000, unten = PX_HOEHE - rand - fussH - 100000;
  var bw = PX_BREITE - 2 * rand, bh = unten - oben, f = Math.min(bw / s.w, bh / s.h);
  var w = Math.round(s.w * f), h = Math.round(s.h * f), x = Math.round((PX_BREITE - w) / 2), y = Math.round(oben + (bh - h) / 2);
  return PX_KOPF + '<p:sld ' + PX_NS + '><p:cSld><p:spTree>' + PX_BAUM_ANFANG +
    pxText(2, 'Titel', rand, rand, bw, titelH, s.titel, 2800, true, '1F2A1F', 'b') +
    pxText(3, 'Unterzeile', rand, rand + titelH + 80000, bw, unterH, s.unter, 1400, false, '595959', 't') +
    '<p:pic><p:nvPicPr><p:cNvPr id="4" name="Bild" descr="' + pxEsc(s.titel) + '"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>' +
    '<p:blipFill><a:blip r:embed="rId2"/><a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
    '<p:spPr><a:xfrm><a:off x="' + x + '" y="' + y + '"/><a:ext cx="' + w + '" cy="' + h + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom>' +
    '<a:ln w="6350"><a:solidFill><a:srgbClr val="BFBFBF"/></a:solidFill></a:ln></p:spPr></p:pic>' +
    pxText(5, 'Fußzeile', rand, PX_HOEHE - rand - fussH, bw, fussH, s.fuss, 1000, false, '737373', 'b') +
    '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sld>';
}
function pxTheme() {
  var farben = [['dk1', '<a:sysClr val="windowText" lastClr="000000"/>'], ['lt1', '<a:sysClr val="window" lastClr="FFFFFF"/>'], ['dk2', '<a:srgbClr val="1F2A1F"/>'], ['lt2', '<a:srgbClr val="EEF0EA"/>'],
    ['accent1', '<a:srgbClr val="3D5A3D"/>'], ['accent2', '<a:srgbClr val="0060C0"/>'], ['accent3', '<a:srgbClr val="D01818"/>'], ['accent4', '<a:srgbClr val="B8860B"/>'],
    ['accent5', '<a:srgbClr val="118833"/>'], ['accent6', '<a:srgbClr val="595959"/>'], ['hlink', '<a:srgbClr val="0060C0"/>'], ['folHlink', '<a:srgbClr val="7030A0"/>']];
  var fuell = '<a:solidFill><a:schemeClr val="phClr"/></a:solidFill>', linie = function (w) { return '<a:ln w="' + w + '"><a:solidFill><a:schemeClr val="phClr"/></a:solidFill></a:ln>'; };
  return PX_KOPF + '<a:theme xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" name="MeinKamerad"><a:themeElements>' +
    '<a:clrScheme name="MeinKamerad">' + farben.map(function (f) { return '<a:' + f[0] + '>' + f[1] + '</a:' + f[0] + '>'; }).join('') + '</a:clrScheme>' +
    '<a:fontScheme name="MeinKamerad"><a:majorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:majorFont><a:minorFont><a:latin typeface="Calibri"/><a:ea typeface=""/><a:cs typeface=""/></a:minorFont></a:fontScheme>' +
    '<a:fmtScheme name="MeinKamerad"><a:fillStyleLst>' + fuell + fuell + fuell + '</a:fillStyleLst><a:lnStyleLst>' + linie(6350) + linie(12700) + linie(19050) + '</a:lnStyleLst>' +
    '<a:effectStyleLst><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle><a:effectStyle><a:effectLst/></a:effectStyle></a:effectStyleLst>' +
    '<a:bgFillStyleLst>' + fuell + fuell + fuell + '</a:bgFillStyleLst></a:fmtScheme></a:themeElements><a:objectDefaults/><a:extraClrSchemeLst/></a:theme>';
}
function pptxBauen(seiten, titel) {
  var n = seiten.length, d = [], jetzt = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  var ct = '<Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Default Extension="jpeg" ContentType="image/jpeg"/>' +
    '<Override PartName="/ppt/presentation.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presentation.main+xml"/>' +
    '<Override PartName="/ppt/slideMasters/slideMaster1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideMaster+xml"/>' +
    '<Override PartName="/ppt/slideLayouts/slideLayout1.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slideLayout+xml"/>' +
    '<Override PartName="/ppt/theme/theme1.xml" ContentType="application/vnd.openxmlformats-officedocument.theme+xml"/>' +
    '<Override PartName="/ppt/presProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.presProps+xml"/>' +
    '<Override PartName="/ppt/viewProps.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.viewProps+xml"/>' +
    '<Override PartName="/ppt/tableStyles.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.tableStyles+xml"/>' +
    '<Override PartName="/docProps/core.xml" ContentType="application/vnd.openxmlformats-package.core-properties+xml"/>' +
    '<Override PartName="/docProps/app.xml" ContentType="application/vnd.openxmlformats-officedocument.extended-properties+xml"/>';
  for (var i = 1; i <= n; i++) ct += '<Override PartName="/ppt/slides/slide' + i + '.xml" ContentType="application/vnd.openxmlformats-officedocument.presentationml.slide+xml"/>';
  d.push({ name: '[Content_Types].xml', daten: PX_KOPF + '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">' + ct + '</Types>' });
  d.push({ name: '_rels/.rels', daten: pxRels([['officeDocument', 'ppt/presentation.xml'], ['http://schemas.openxmlformats.org/package/2006/relationships/metadata/core-properties', 'docProps/core.xml'], ['extended-properties', 'docProps/app.xml']]) });
  d.push({ name: 'docProps/core.xml', daten: PX_KOPF + '<cp:coreProperties xmlns:cp="http://schemas.openxmlformats.org/package/2006/metadata/core-properties" xmlns:dc="http://purl.org/dc/elements/1.1/" xmlns:dcterms="http://purl.org/dc/terms/" xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance">' +
    '<dc:title>' + pxEsc(titel) + '</dc:title><dc:creator>MeinKamerad</dc:creator><dcterms:created xsi:type="dcterms:W3CDTF">' + jetzt + '</dcterms:created><dcterms:modified xsi:type="dcterms:W3CDTF">' + jetzt + '</dcterms:modified></cp:coreProperties>' });
  d.push({ name: 'docProps/app.xml', daten: PX_KOPF + '<Properties xmlns="http://schemas.openxmlformats.org/officeDocument/2006/extended-properties"><Application>MeinKamerad</Application><Slides>' + n + '</Slides></Properties>' });
  var presRels = [['slideMaster', 'slideMasters/slideMaster1.xml']], ids = '';
  for (i = 1; i <= n; i++) { presRels.push(['slide', 'slides/slide' + i + '.xml']); ids += '<p:sldId id="' + (255 + i) + '" r:id="rId' + (i + 1) + '"/>'; }
  presRels.push(['presProps', 'presProps.xml'], ['viewProps', 'viewProps.xml'], ['theme', 'theme/theme1.xml'], ['tableStyles', 'tableStyles.xml']);
  d.push({ name: 'ppt/presentation.xml', daten: PX_KOPF + '<p:presentation ' + PX_NS + ' saveSubsetFonts="1"><p:sldMasterIdLst><p:sldMasterId id="2147483648" r:id="rId1"/></p:sldMasterIdLst>' +
    '<p:sldIdLst>' + ids + '</p:sldIdLst><p:sldSz cx="' + PX_BREITE + '" cy="' + PX_HOEHE + '"/><p:notesSz cx="6858000" cy="9144000"/></p:presentation>' });
  d.push({ name: 'ppt/_rels/presentation.xml.rels', daten: pxRels(presRels) });
  d.push({ name: 'ppt/presProps.xml', daten: PX_KOPF + '<p:presentationPr ' + PX_NS + '/>' });
  d.push({ name: 'ppt/viewProps.xml', daten: PX_KOPF + '<p:viewPr ' + PX_NS + '><p:gridSpacing cx="72008" cy="72008"/></p:viewPr>' });
  d.push({ name: 'ppt/tableStyles.xml', daten: PX_KOPF + '<a:tblStyleLst xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main" def="{5C22544A-7EE6-4342-B048-85BDC9FD1C3A}"/>' });
  d.push({ name: 'ppt/theme/theme1.xml', daten: pxTheme() });
  d.push({ name: 'ppt/slideMasters/slideMaster1.xml', daten: PX_KOPF + '<p:sldMaster ' + PX_NS + '><p:cSld><p:bg><p:bgRef idx="1001"><a:schemeClr val="bg1"/></p:bgRef></p:bg><p:spTree>' + PX_BAUM_ANFANG + '</p:spTree></p:cSld>' +
    '<p:clrMap bg1="lt1" tx1="dk1" bg2="lt2" tx2="dk2" accent1="accent1" accent2="accent2" accent3="accent3" accent4="accent4" accent5="accent5" accent6="accent6" hlink="hlink" folHlink="folHlink"/>' +
    '<p:sldLayoutIdLst><p:sldLayoutId id="2147483649" r:id="rId1"/></p:sldLayoutIdLst>' +
    '<p:txStyles><p:titleStyle><a:lvl1pPr><a:defRPr sz="4400"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mj-lt"/></a:defRPr></a:lvl1pPr></p:titleStyle>' +
    '<p:bodyStyle><a:lvl1pPr><a:defRPr sz="2000"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:bodyStyle>' +
    '<p:otherStyle><a:lvl1pPr><a:defRPr sz="1800"><a:solidFill><a:schemeClr val="tx1"/></a:solidFill><a:latin typeface="+mn-lt"/></a:defRPr></a:lvl1pPr></p:otherStyle></p:txStyles></p:sldMaster>' });
  d.push({ name: 'ppt/slideMasters/_rels/slideMaster1.xml.rels', daten: pxRels([['slideLayout', '../slideLayouts/slideLayout1.xml'], ['theme', '../theme/theme1.xml']]) });
  d.push({ name: 'ppt/slideLayouts/slideLayout1.xml', daten: PX_KOPF + '<p:sldLayout ' + PX_NS + ' type="blank" preserve="1"><p:cSld name="Leer"><p:spTree>' + PX_BAUM_ANFANG + '</p:spTree></p:cSld><p:clrMapOvr><a:masterClrMapping/></p:clrMapOvr></p:sldLayout>' });
  d.push({ name: 'ppt/slideLayouts/_rels/slideLayout1.xml.rels', daten: pxRels([['slideMaster', '../slideMasters/slideMaster1.xml']]) });
  seiten.forEach(function (s, k) {
    var nr = k + 1;
    d.push({ name: 'ppt/slides/slide' + nr + '.xml', daten: pxFolie(s) });
    d.push({ name: 'ppt/slides/_rels/slide' + nr + '.xml.rels', daten: pxRels(s.jpeg ? [['slideLayout', '../slideLayouts/slideLayout1.xml'], ['image', '../media/bild' + nr + '.jpeg']] : [['slideLayout', '../slideLayouts/slideLayout1.xml']]) });
    if (s.jpeg) d.push({ name: 'ppt/media/bild' + nr + '.jpeg', daten: s.jpeg });
  });
  return zipBauen(d, 'application/vnd.openxmlformats-officedocument.presentationml.presentation');
}
// Hilfe: Canvas als JPEG-Bytes mit weißem Hintergrund
function canvasAlsJpeg(q, qualitaet) {
  var c = document.createElement('canvas'); c.width = q.width; c.height = q.height;
  var k = c.getContext('2d'); k.fillStyle = '#FFFFFF'; k.fillRect(0, 0, c.width, c.height); k.drawImage(q, 0, 0);
  var d = atob(c.toDataURL('image/jpeg', qualitaet || 0.86).split(',')[1]), u = new Uint8Array(d.length);
  for (var j = 0; j < d.length; j++) u[j] = d.charCodeAt(j);
  return { jpeg: u, w: c.width, h: c.height };
}
