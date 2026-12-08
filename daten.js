/*
 * MeinKamerad – zentrale Daten
 * ============================
 * Alle Beträge und Stand-Angaben stehen nur hier. Die Seite (index.html) übernimmt sie
 * automatisch an jeder Stelle, an der sie vorkommen. Bei einer Besoldungsanpassung
 * reicht es, die Zahlen in dieser Datei zu ändern.
 *
 * Regeln zum Bearbeiten:
 *  - Beträge in Euro mit Punkt als Dezimalzeichen: 2706.99 (nicht 2.706,99).
 *  - Texte stehen in Anführungszeichen "…".
 *  - Nach jedem Eintrag ein Komma, außer nach dem letzten in einer Liste oder Klammer.
 *  - Besoldungsgruppen schreibt man wie im Gesetz, Bereiche mit Bindestrich und mehrere
 *    mit Komma, zum Beispiel "A3-A5" oder "A14, A15, B1" oder "A16, B2-B4".
 */
window.MK_DATEN = {

  /* ---------- Über „MeinKamerad“: erscheint auf der Seite Mehr ---------- */
  // Eigenen Text zwischen die Anführungszeichen schreiben. Ein neuer Absatz beginnt mit \n\n,
  // zum Beispiel: ueber: "Erster Absatz.\n\nZweiter Absatz.",
  // Solange der Text leer ist, steht dort „Text folgt.“
  ueber: "",

  /* ---------- Betreiber: für Impressum, Kontakt, Feedback und Datenschutz ---------- */
  // Eigene Angaben zwischen die Anführungszeichen schreiben. Solange name, anschrift oder email leer sind,
  // zeigen Impressum und Datenschutz einen Hinweis, und das Feedback-Formular bietet nur „Text kopieren“ an.
  // anschrift: ladungsfähige Anschrift, Zeilen mit \n trennen, z. B. "Musterstraße 1\n12345 Musterstadt"
  // telefon ist freiwillig.
  betreiber: {
    name: "",
    anschrift: "",
    email: "",
    telefon: ""
  },

  /* ---------- Stand und Quelle: erscheinen auf der ganzen Seite ---------- */
  stand: {
    gueltigAb: "1. März 2024",
    fundstelle: "BGBl. 2023 I Nr. 414",
    gesetz: "Gesetz zur Anpassung der Bundesbesoldung und -versorgung für die Jahre 2023 und 2024",
    hinweis: "Die Anpassung 2025/2026 war laut Recherche im Dezember 2026 noch nicht verkündet. Bis dahin zahlt der Bund vorläufige Abschläge unter Vorbehalt."
  },

  /* ---------- Vorläufige Abschläge 2025/2026 (bis das Anpassungsgesetz verkündet ist) ---------- */
  // Quelle: Rundschreiben des Bundesministeriums des Innern vom 3. September 2025, D3.30200/199,
  // „Abschlagszahlungen zur Besoldung 2025 und 2026“, Anlage 1 (ab 1. April 2025) und Anlage 7 (ab 1. Mai 2026).
  // Die Abschläge stehen unter Vorbehalt und werden mit dem späteren Gesetz verrechnet.
  // Erhöht werden nur: Grundgehalt (A und B) samt Erhöhungsbeträgen, Familienzuschlag Stufe 1 und Kinderbeträge
  // (nicht die Zusatzbeträge für A 3 bis A 5), Amtszulagen und die Sätze für Dienst zu ungünstigen Zeiten.
  // Stellenzulagen, Führungszulagen und Auslandsverwendungszuschlag bleiben gleich (so in Anlage 1 und 7).
  // Jeder Schritt erhöht den vorigen Betrag und wird auf volle Cent gerundet; geprüft an den Beträgen der Anlagen.
  // Wird das Gesetz verkündet: neue Tabellen oben eintragen, stand anpassen und hier aktiv: false setzen.
  abschlag: {
    aktiv: true,              // false: Schalter verschwindet, es gelten nur die Tabellen oben
    standardAn: true,         // so ist der Schalter beim ersten Besuch eingestellt
    quelle: "Rundschreiben des BMI vom 3. September 2025 (D3.30200/199), Anlagen 1 und 7",
    schritte: [
      { ab: "2025-04-01", text: "1. April 2025", faktor: 1.03 },
      { ab: "2026-05-01", text: "1. Mai 2026", faktor: 1.028 }
    ]
  },

  /* ---------- Anlage IV: Grundgehalt ---------- */
  // Besoldungsordnung A: Monatsbetrag je Erfahrungsstufe, beginnend mit stufeVon
  stufeVon: 1,
  grundgehaltA: {
    A3:  [2706.99, 2763.31, 2819.66, 2865.01, 2910.36, 2955.72, 3001.08, 3046.42],
    A4:  [2759.23, 2826.55, 2893.88, 2947.47, 3001.08, 3054.68, 3108.26, 3157.76],
    A5:  [2778.44, 2862.26, 2929.59, 2995.58, 3061.57, 3128.91, 3194.84, 3259.46],
    A6:  [2833.40, 2931.00, 3029.92, 3105.51, 3183.86, 3259.46, 3343.26, 3416.11],
    A7:  [2963.97, 3050.57, 3164.65, 3281.42, 3395.49, 3510.94, 3597.53, 3684.10],
    A8:  [3123.39, 3227.85, 3374.87, 3523.33, 3671.73, 3774.80, 3879.24, 3982.32],
    A9:  [3354.26, 3457.34, 3619.52, 3784.42, 3946.56, 4056.80, 4171.47, 4283.30],
    A10: [3575.51, 3717.07, 3921.86, 4127.55, 4337.08, 4482.89, 4628.67, 4774.53],
    A11: [4056.80, 4273.37, 4488.54, 4705.13, 4853.76, 5002.40, 5151.04, 5299.72],
    A12: [4334.26, 4590.49, 4848.12, 5104.32, 5282.70, 5458.23, 5635.18, 5814.97],
    A13: [5046.30, 5286.94, 5526.17, 5766.83, 5932.45, 6099.51, 6265.11, 6427.89],
    A14: [5183.60, 5493.61, 5805.05, 6115.06, 6328.80, 6544.01, 6757.73, 6972.92],
    A15: [6289.17, 6569.48, 6783.22, 6997.00, 7210.74, 7423.08, 7635.43, 7846.32],
    A16: [6916.29, 7241.90, 7488.19, 7734.52, 7979.41, 8227.16, 8473.46, 8716.97]
  },
  // Besoldungsordnung B: fester Monatsbetrag
  grundgehaltB: {
    B1: 7846.32, B2: 9080.76, B3: 9603.10, B4: 10149.51, B5: 10776.64, B6: 11372.63,
    B7: 11947.35, B8: 12548.95, B9: 13294.99, B10: 15612.33, B11: 16084.36
  },
  // Erhöhungsbeträge zum Grundgehalt. laufbahn: "Mannschaften", "Unteroffiziere" oder "Offiziere"
  // (Fahnenjunker und Seekadetten zählen hier zu den Unteroffizieren)
  erhoehungsbetraege: [
    { gruppen: "A5-A6", laufbahn: "Unteroffiziere", betrag: 25.15 },
    { gruppen: "A9-A10", laufbahn: "Offiziere", betrag: 10.97 }
  ],

  /* ---------- Anlage V: Familienzuschlag ---------- */
  familienzuschlag: {
    verheiratet: 171.28,      // Stufe 1
    erstesKind: 146.38,       // Stufe 2 minus Stufe 1
    zweitesKind: 146.38,
    jedesWeitereKind: 456.06,
    // Zusätzliche Beträge in den unteren Besoldungsgruppen
    plusErstesKind: { "A3-A5": 5.37 },
    plusWeiteresKind: { "A3": 26.84, "A4": 21.47, "A5": 16.10 },
    // Partner/in ebenfalls im öffentlichen Dienst (§ 40 Abs. 4 und 5 BBesG):
    // Stufe 1 gibt es dann nur anteilig, die Kinderbeträge bekommt, wer das Kindergeld erhält.
    anteilStufe1BeiPartnerImOeD: 0.5
  },

  /* ---------- Kindergeld (Familienkasse, nicht Teil der Besoldung) ---------- */
  kindergeld: {
    jeKind: 259,
    gueltigAb: "1. Januar 2026",
    fundstelle: "§ 6 BKGG, BGBl. 2024 I Nr. 449"
  },

  /* ---------- Lohnsteuer für den Netto-Rechner (Näherung, Steuerjahr 2026) ---------- */
  // Einkommensteuertarif § 32a EStG 2026. x = zu versteuerndes Einkommen in vollen Euro.
  //   bis grundfreibetrag: 0
  //   bis zone2Bis: (zone2[0] * y + zone2[1]) * y,             y = (x - grundfreibetrag) / 10000
  //   bis zone3Bis: (zone3[0] * z + zone3[1]) * z + zone3[2],  z = (x - zone2Bis) / 10000
  //   bis zone4Bis: 0.42 * x - zone4Abzug
  //   darüber:      0.45 * x - zone5Abzug
  steuer: {
    jahr: 2026,
    grundfreibetrag: 12348,
    zone2Bis: 17799,
    zone2: [914.51, 1400],
    zone3Bis: 69878,
    zone3: [173.10, 2397, 1034.87],
    zone4Bis: 277825,
    zone4Abzug: 11135.63,
    zone5Abzug: 19470.38,
    arbeitnehmerPauschbetrag: 1230,
    sonderausgabenPauschbetrag: 36,
    entlastungAlleinerziehende: 4260,
    // Kinderfreibetrag und Freibetrag für Betreuung, Erziehung oder Ausbildung je Kind (beide Eltern zusammen).
    // Wirkt nur auf Solidaritätszuschlag und Kirchensteuer, nicht auf die Lohnsteuer.
    kinderfreibetragJeKind: 9756,
    soliFreigrenze: 20350,
    soliSatz: 0.055,
    soliMilderung: 0.119,
    kirchensteuer: { standard: 0.09, BY: 0.08, BW: 0.08 },
    // Steuerklassen V und VI nach § 39b Abs. 2 Satz 7 EStG 2026: Zweifaches des Unterschieds zwischen der Steuer auf das 1,25-fache
    // und das 0,75-fache, mindestens 14 %; über w1 höchstens 42 %, über w2 genau 42 %, über w3 genau 45 %.
    stkl56: { w1: 14071, w2: 34939, w3: 222260, mindest: 0.14 },
    hinweis: "Näherung nach dem Einkommensteuertarif 2026. Persönliche Freibeträge sind nicht abgebildet. Maßgeblich ist die Bezügemitteilung."
  },

  // Laufzeit in Jahren, die man in einer Erfahrungsstufe verbringt, bevor die nächste erreicht ist (§ 27 Abs. 3 BBesG):
  // Stufe 1 → 2 nach 2 Jahren, 2 → 3, 3 → 4 und 4 → 5 nach je 3 Jahren, 5 → 6, 6 → 7 und 7 → 8 nach je 4 Jahren.
  stufenlaufzeit: { 1: 2, 2: 3, 3: 3, 4: 3, 5: 4, 6: 4, 7: 4 },

  /* ---------- Dienst zu ungünstigen Zeiten (Erschwerniszulagenverordnung §§ 3 bis 5) ---------- */
  duz: {
    gueltigAb: "1. März 2024",
    fundstelle: "§ 4 EZulV, BGBl. 2023 I Nr. 414",
    mindestStunden: 5,           // mehr als 5 Stunden im Kalendermonat (§ 3 Abs. 1)
    nurOrdnung: "A",             // nur Besoldungsgruppen mit aufsteigenden Gehältern (§ 3 Abs. 1)
    saetze: {
      sonnFeiertag: 6.31,        // Sonn- und Feiertage; Samstag vor Ostern und Pfingsten, 24. und 31.12. jeweils ab 12 Uhr
      samstag: 1.49,             // übrige Samstage 13 bis 20 Uhr
      nacht: 2.97                // im Übrigen 20 bis 6 Uhr
    }
  },

  /* ---------- Arbeitszeit und Mehrarbeit (Seite „Dienstzeit“) ---------- */
  arbeitszeit: {
    quelle: "Soldatenarbeitszeitverordnung (SAZV) §§ 7, 11, 12, 13, 15, zuletzt geändert durch Art. 5 V v. 6.3.2025, BGBl. 2025 I Nr. 78; § 30c Abs. 2 Soldatengesetz",
    abgerufen: "7. Dezember 2026 (gesetze-im-internet.de, buzer.de)",
    // § 7 Abs. 1 SAZV: nach spätestens 6 Std. mindestens 30 Min., bei mehr als 9 Std. mindestens 45 Min. Pause
    pausen: [[360, 30], [540, 45]],   // [mehr als Minuten Dienst, Minuten Pause]
    // § 7 SAZV i. V. m. § 17a EZulV: Pausen zählen als Arbeitszeit ab 35 Nachtdienststunden im Kalendermonat
    pauseNachtStunden: 35,
    // § 12 SAZV: Rufbereitschaft ist keine Arbeitszeit; über 10 Std. im Monat wird 1/8 ausgeglichen
    rufFreiStunden: 10,
    rufAnteil: 1 / 8,
    // § 11 SAZV: von der nicht anrechenbaren Reisezeit außerhalb der Dienstzeit 1/3 als Freizeitausgleich
    reiseAnteil: 1 / 3,
    // § 30c Abs. 2 SG: Dienstbefreiung, wenn Mehrarbeit mehr als 5 Std. im Monat beträgt, „für diese Mehrarbeit“
    mehrarbeitGrenze: 5,
    // § 30c Abs. 2 SG: Ausschlussfrist 1 Jahr, für Soldaten in den Streitkräften auf 6 Monate verkürzbar.
    // 6 Monate: Angabe des Nutzers für seine Einheit, gerechnet ab dem Tag, an dem die Stunden geleistet wurden (ebenfalls Angabe des Nutzers).
    fristMonate: 6,
    fristHerkunft: "Angabe des Nutzers"
  },

  /* ---------- Urlaubskartei ---------- */
  urlaub: {
    // Vorschlag für den Jahresanspruch in Arbeitstagen (5-Tage-Woche). Jeder Nutzer kann ihn in der
    // Urlaubskartei anpassen. Maßgeblich ist der eigene Urlaubsbescheid.
    standardAnspruch: 30,
    // Vorschlag für die Dienstzeiten je Wochentag: [Beginn, Ende, Pause in Minuten].
    // Ein Tag Dienstzeitausgleich zieht die Stunden dieses Wochentags vom Überstundenkonto ab.
    // Vorschlag ergibt 41 Stunden: Mo bis Do je 9 Stunden, Fr 5 Stunden.
    // Jeder Nutzer kann seine Zeiten in der Urlaubskartei ändern.
    dienstzeiten: {
      mo: ["07:00", "16:30", 30],
      di: ["07:00", "16:30", 30],
      mi: ["07:00", "16:30", 30],
      do: ["07:00", "16:30", 30],
      fr: ["07:00", "12:00", 0]
    },
    hinweis: "Grundlage ist die Soldatinnen- und Soldatenurlaubsverordnung. Anspruch, Resturlaub und Fristen bitte mit dem eigenen Urlaubsbescheid abgleichen.",
    bundeslaender: {
      BW: "Baden-Württemberg", BY: "Bayern", BE: "Berlin", BB: "Brandenburg", HB: "Bremen", HH: "Hamburg",
      HE: "Hessen", MV: "Mecklenburg-Vorpommern", NI: "Niedersachsen", NW: "Nordrhein-Westfalen",
      RP: "Rheinland-Pfalz", SL: "Saarland", SN: "Sachsen", ST: "Sachsen-Anhalt", SH: "Schleswig-Holstein", TH: "Thüringen"
    },
    // Gesetzliche Feiertage. regel: "fest" (datum MM-TT), "ostern" (tage nach Ostersonntag, negativ = davor),
    // "bussbettag" (Mittwoch vor dem 23. November). laender: "alle" oder Kürzel mit Komma.
    // Nur landesweite Feiertage; örtliche (z. B. Mariä Himmelfahrt in Teilen Bayerns) fehlen.
    feiertage: [
      { name: "Neujahr", regel: "fest", datum: "01-01", laender: "alle" },
      { name: "Heilige Drei Könige", regel: "fest", datum: "01-06", laender: "BW,BY,ST" },
      { name: "Internationaler Frauentag", regel: "fest", datum: "03-08", laender: "BE,MV" },
      { name: "Karfreitag", regel: "ostern", tage: -2, laender: "alle" },
      { name: "Ostersonntag", regel: "ostern", tage: 0, laender: "BB" },
      { name: "Ostermontag", regel: "ostern", tage: 1, laender: "alle" },
      { name: "Tag der Arbeit", regel: "fest", datum: "05-01", laender: "alle" },
      { name: "Christi Himmelfahrt", regel: "ostern", tage: 39, laender: "alle" },
      { name: "Pfingstsonntag", regel: "ostern", tage: 49, laender: "BB" },
      { name: "Pfingstmontag", regel: "ostern", tage: 50, laender: "alle" },
      { name: "Fronleichnam", regel: "ostern", tage: 60, laender: "BW,BY,HE,NW,RP,SL" },
      { name: "Mariä Himmelfahrt", regel: "fest", datum: "08-15", laender: "SL" },
      { name: "Weltkindertag", regel: "fest", datum: "09-20", laender: "TH" },
      { name: "Tag der Deutschen Einheit", regel: "fest", datum: "10-03", laender: "alle" },
      { name: "Reformationstag", regel: "fest", datum: "10-31", laender: "BB,HB,HH,MV,NI,SN,ST,SH,TH" },
      { name: "Allerheiligen", regel: "fest", datum: "11-01", laender: "BW,BY,NW,RP,SL" },
      { name: "Buß- und Bettag", regel: "bussbettag", laender: "SN" },
      { name: "1. Weihnachtstag", regel: "fest", datum: "12-25", laender: "alle" },
      { name: "2. Weihnachtstag", regel: "fest", datum: "12-26", laender: "alle" }
    ]
  },

  /* ---------- Eigene Texte zu einzelnen Dienstgraden ---------- */
  // Erscheinen auf der Seite Dienstgrade unter „Weitere Infos“. Schlüssel ist der Dienstgrad:
  // soldat, gefr, ogefr, hgefr, stgefr, ostgefr, korp, stkorp, uffz, stuffz, fw, ofw, hfw, stfw, ostfw,
  // schuetze_ua, gefr_ua, ogefr_ua, hgefr_ua, gefr_fa, uffz_fa, fj, faehnrich, ofaehnrich, lt, olt,
  // hptm, sthptm, maj, oberstlt, oberst, bgen, gmaj, glt, gen,
  // Sanitätsoffiziere: sa13, sa14, sa15, sa16, sb6, sb7, sb9.
  // Beispiel: hfw: "Häufig als Kompaniefeldwebel (Spieß) eingesetzt.",
  dienstgradInfos: {
  },

  /* ---------- Amtszulagen (Anlage I mit Fußnoten, Beträge aus Anlage IX) ---------- */
  // Schlüssel ist der Dienstgrad. art: "immer" = wird immer gezahlt,
  // "moeglich" = nur bei Funktionen, die sich abheben (im Rechner per Häkchen).
  amtszulagen: {
    gefr:       { betrag: 46.31,  art: "immer",    fussnote: "A 3 Fußnote 3" },
    gefr_ua:    { betrag: 46.31,  art: "immer",    fussnote: "A 3 Fußnote 3" },
    gefr_fa:    { betrag: 46.31,  art: "immer",    fussnote: "A 3 Fußnote 3" },
    hgefr:      { betrag: 9.99,   art: "immer",    fussnote: "A 4 Fußnote 4" },
    hgefr_ua:   { betrag: 9.99,   art: "immer",    fussnote: "A 4 Fußnote 4" },
    ostgefr:    { betrag: 49.73,  art: "immer",    fussnote: "A 5 Fußnote 1" },
    stkorp:     { betrag: 49.73,  art: "immer",    fussnote: "A 6 Fußnote 5" },
    ofw:        { betrag: 61.76,  art: "immer",    fussnote: "A 7 Fußnote 5" },
    hfw:        { betrag: 79.56,  art: "immer",    fussnote: "A 8 Fußnote 1" },
    ofaehnrich: { betrag: 79.56,  art: "immer",    fussnote: "A 8 Fußnote 1" },
    ostfw:      { betrag: 370.22, art: "moeglich", fussnote: "A 9 Fußnote 1" },
    sthptm:     { betrag: 376.24, art: "moeglich", fussnote: "A 13 Fußnote 1" }
  },

  /* ---------- Anlage IX: Zulagen für Führungsfunktionen ---------- */
  // Eigene Liste, im Rechner und im Reiter „Zulagen“ getrennt von den übrigen Stellenzulagen.
  // "gruppen": nur für diese Besoldungsgruppen.
  // "nebenAnderen": "differenz" = neben einer anderen Stellenzulage nur, soweit sie diese übersteigt.
  // "nichtNebenAmtszulageIn": wird neben einer Amtszulage in dieser Besoldungsgruppe nicht gezahlt.
  fuehrungszulagen: [
    { id: "chef", name: "Kompaniechef oder vergleichbare Führungs- oder Ausbildungsfunktion", nr: "4 Abs. 1 Nr. 1",
      betrag: 150, gruppen: "A3-A14", nebenAnderen: "differenz", nichtNebenAmtszulageIn: "A13" },
    { id: "zugfuehrer", name: "Zugführer oder vergleichbare Führungs- oder Ausbildungsfunktion", nr: "4 Abs. 1 Nr. 2",
      betrag: 130, gruppen: "A3-A14", nebenAnderen: "differenz", nichtNebenAmtszulageIn: "A13" },
    { id: "gruppenfuehrer", name: "Gruppenführer oder vergleichbare Führungs- oder Ausbildungsfunktion", nr: "4 Abs. 1 Nr. 3",
      betrag: 100, gruppen: "A3-A14", nebenAnderen: "differenz", nichtNebenAmtszulageIn: "A13" },
    { id: "truppfuehrer", name: "Truppführer oder vergleichbare Führungs- oder Ausbildungsfunktion", nr: "4 Abs. 1 Nr. 4",
      betrag: 100, gruppen: "A3-A14", nebenAnderen: "differenz", nichtNebenAmtszulageIn: "A13" },
    { id: "weisung", name: "Weisungsrecht gegenüber Zivilpersonen als Vertreter des Bundes als Arbeitgeber", nr: "4 Abs. 1 Nr. 5",
      betrag: 100, gruppen: "A3-A14", nebenAnderen: "differenz", nichtNebenAmtszulageIn: "A13" },
    { id: "kpfw", name: "Kompaniefeldwebel", nr: "4a", betrag: 135, gruppen: "A7-A9" }
  ],

  /* ---------- Anlage IX: Stellenzulagen für besondere Verwendungen ---------- */
  // Jede Zulage hat entweder "staffel" (Betrag je Besoldungsgruppe, optional je Laufbahn)
  // oder "dauer" (Auswahlliste, z. B. nach Dauer in der Verwendung; die Überschrift der
  // Auswahl steht in "auswahlLabel"). "quelle" ist optional, sonst gilt Anlage IX mit Stand oben.
  // Regeln aus Anlage I: "nurGruppen" (nur diese Besoldungsgruppen), "nebenAnderen": "differenz"
  // (neben anderen Stellenzulagen nur, soweit sie diese übersteigt), "differenzNeben": ["4"]
  // (nur neben diesen Nummern), "nichtNebenAVZ": true (nicht neben Auslandsverwendungszuschlag).
  stellenzulagen: [
    { id: "polizei", name: "Vollzugspolizeiliche Aufgaben (z. B. Feldjäger)", nr: "9", nurGruppen: "A3-A16",
      dauer: [ { label: "nach 1 Jahr", betrag: 95 }, { label: "nach 2 Jahren", betrag: 228 } ] },
    { id: "cyber", name: "Cyberverteidigung", nr: "16", nurGruppen: "A3-A16", nebenAnderen: "differenz",
      staffel: [ { gruppen: "A3-A5", betrag: 150 }, { gruppen: "A6-A9", betrag: 200 },
                 { gruppen: "A10-A13", betrag: 250 }, { gruppen: "A14-A16", betrag: 300 } ] },
    { id: "aufklaerung", name: "Fernmelde- und elektronische Aufklärung", nr: "8a",
      staffel: [ { gruppen: "A3-A5", betrag: 103 }, { gruppen: "A6-A9", betrag: 141 },
                 { gruppen: "A10-A13", betrag: 174 }, { gruppen: "A14-A16, B1-B11", betrag: 206 } ] },
    { id: "itbetrieb", name: "IT-Betrieb der Bundeswehr", nr: "18",
      staffel: [ { gruppen: "A3-A5", betrag: 96 }, { gruppen: "A6-A9", betrag: 128 },
                 { gruppen: "A10-A13", betrag: 160 }, { gruppen: "A14-A16, B1-B11", betrag: 192 } ] },
    { id: "nachrichten", name: "Nachrichtendienste (z. B. MAD)", nr: "8",
      staffel: [ { gruppen: "A3-A5", betrag: 150 }, { gruppen: "A6-A9", betrag: 200 },
                 { gruppen: "A10-A13", betrag: 250 }, { gruppen: "A14-A16, B1-B11", betrag: 300 } ] },
    { id: "oberste", name: "Oberste Bundesbehörde (z. B. BMVg)", nr: "7", nichtNebenAVZ: true,
      staffel: [ { gruppen: "A3-A5", betrag: 165 }, { gruppen: "A6-A9", betrag: 220 },
                 { gruppen: "A10-A13", betrag: 275 }, { gruppen: "A14, A15, B1", betrag: 330 },
                 { gruppen: "A16, B2-B4", betrag: 400 }, { gruppen: "B5-B7", betrag: 470 },
                 { gruppen: "B8-B10", betrag: 540 }, { gruppen: "B11", betrag: 610 } ] },
    { id: "combatcontroller", name: "Combat Controller (Luftlande- und Fernspähkräfte)", nr: "5b",
      quelle: "Anlage IX, eingefügt durch BGBl. 2025 I Nr. 72",
      auswahlLabel: "Qualifikation",
      dauer: [ { label: "bis zur Basisqualifikation Stufe B", betrag: 150 },
               { label: "nach Basisqualifikation Stufe B", betrag: 300 },
               { label: "nach Basisqualifikation Stufe C", betrag: 350 } ] },
    { id: "flieger", name: "Fliegerische Verwendung", nr: "6", nurGruppen: "A3-A16",
      auswahlLabel: "Verwendung",
      hinweis: "Die Erhöhung für Kommandanten gilt bis 31. Dezember 2027. Die Weitergewährung nach Ende der Verwendung (Nr. 6 Abs. 2) ist nicht abgebildet.",
      dauer: [ { label: "Luftfahrzeugführer oder Waffensystemoffizier auf strahlgetriebenen Kampf- oder Schulflugzeugen", betrag: 680 },
               { label: "Luftfahrzeugführer sonstiger Luftfahrzeuge oder Luftfahrzeugoperationsoffizier", betrag: 540 },
               { label: "Luftfahrzeugführer sonstiger Luftfahrzeuge als Kommandant (Mindestbesatzung zwei Luftfahrzeugführer)", betrag: 1155 },
               { label: "Steuerer oder Waffensystemoperateur unbemannter Luftfahrtgeräte (Instrumentenflug)", betrag: 475 },
               { label: "Sonstiger ständiger Luftfahrzeugbesatzungsangehöriger", betrag: 435 } ] },
    { id: "pruefpersonal", name: "Luftfahrttechnisches Prüfpersonal und freigabeberechtigtes Personal", nr: "6a",
      differenzNeben: ["4"], staffel: [ { betrag: 150 } ] },
    { id: "maritim", name: "Maritimer Bereich (Schiffe, U-Boote, Kampfschwimmer)", nr: "9a",
      nebenAnderen: "differenz", vollNeben: ["4a"], auswahlLabel: "Verwendung",
      dauer: [ { label: "Besatzung eines in Dienst gestellten seegehenden Schiffs der Marine", betrag: 350 },
               { label: "Besatzung eines in Dienst gestellten U-Boots der Marine", betrag: 700 },
               { label: "Kampfschwimmer oder Minentaucher", betrag: 225 },
               { label: "Besatzung anderer seegehender Schiffe, überwiegend seewärts der Grenzen der Seefahrt", betrag: 136 },
               { label: "Besatzung sonstiger seegehender Schiffe oder Taucher für den maritimen Einsatz", betrag: 76 } ] },
    { id: "feuerwehr", name: "Einsatzdienst der Feuerwehr", nr: "10", nurGruppen: "A3-A16",
      dauer: [ { label: "nach 1 Jahr", betrag: 95 }, { label: "nach 2 Jahren", betrag: 190 } ] },
    { id: "sanarzt", name: "Sanitätsoffizier als Rettungsmediziner oder Gebietsarzt", nr: "11", nurGruppen: "A13-A16",
      nurDienstgrade: ["sa13", "sa14", "sa15", "sa16"], nurDienstgradeText: "Sanitätsoffiziere (Arzt) in A 13 bis A 16",
      auswahlLabel: "Verwendung", hinweis: "Die Zulage gilt bis 31. Dezember 2027.",
      dauer: [ { label: "Rettungsmediziner oder Gebietsarzt", betrag: 615 },
               { label: "Rettungsmediziner oder Gebietsarzt an Bord eines seegehenden Schiffs der Marine", betrag: 835 } ] },
    { id: "flugtechnik", name: "Flugzeugtechnisches Personal", nr: "5", differenzNeben: ["4"],
      staffel: [ { laufbahn: "Mannschaften", betrag: 53 },
                 { laufbahn: "Unteroffiziere", gruppen: "A3-A6", betrag: 53 },
                 { laufbahn: "Unteroffiziere", gruppen: "A7-A9", betrag: 75 },
                 { laufbahn: "Offiziere", betrag: 113 } ] }
  ],

  /* ---------- Dienstzeitende Soldaten auf Zeit (Soldatenversorgungsgesetz) ---------- */
  // SVG in der Fassung ab 1. Januar 2026 (neu gefasst zum 1.1.2025 durch Art. 4 G. v. 20.08.2021, BGBl. I S. 3932,
  // zuletzt geändert durch Art. 7 G. v. 22.12.2025, BGBl. 2025 I Nr. 370). Die früheren §§ 5, 11, 12 heißen jetzt §§ 7, 16, 19.
  // Werte abgelesen auf buzer.de (konsolidierte Fassung, nicht amtlich), Stand 3./4. Dezember 2026.
  dienstzeitende: {
    gueltigAb: "1. Januar 2026",
    gesetz: "Soldatenversorgungsgesetz (SVG) in der Fassung ab 1. Januar 2026, zuletzt geändert durch Art. 7 G. v. 22.12.2025, BGBl. 2025 I Nr. 370",
    quelle: "buzer.de, konsolidierte Fassung (nicht amtlich), abgerufen am 3. und 4. Dezember 2026",
    // § 7 Abs. 5 (Förderungsdauer) und § 16 Abs. 2 Satz 1 (Bezugsdauer Übergangsgebührnisse): ab vollen Jahren Wehrdienstzeit, Monate
    monateNachJahren: { 1: 1, 2: 2, 3: 3, 4: 12, 5: 18, 6: 24, 7: 30, 8: 36, 9: 42, 10: 48, 11: 54, 12: 60 },
    // § 16 Abs. 3: 75 % der Dienstbezüge des letzten Monats, Familienzuschlag nur bis Stufe 1; Bildungszuschuss 25 %
    uegProzent: 75, bildungszuschussProzent: 25,
    // § 19 Abs. 2: Übergangsbeihilfe als Vielfaches der Dienstbezüge des letzten Monats
    // [ab Monaten Wehrdienstzeit, Faktor]; über 6 Monate Wehrdienstzeit nötig (§ 19 Abs. 1)
    uebFaktoren: [[6, 1.5], [18, 1.8], [24, 2], [48, 4], [60, 4.5], [72, 5], [84, 5.5], [96, 6], [108, 6.5], [120, 7], [132, 7.5], [144, 8], [156, 8.5], [168, 9],
                  [180, 9.5], [192, 10], [204, 10.5], [216, 11], [228, 11.5], [240, 12], [252, 12.5], [264, 13], [276, 13.5], [288, 14], [300, 15]],
    // § 7 Abs. 7 bis 9: Minderung der Förderungsdauer in Monaten; bei Gesamtdienstzeit ab 20 Jahren halbiert (§ 7 Abs. 6 Satz 2).
    // Sie verkürzt auch die Übergangsgebührnisse (§ 16 Abs. 2 Satz 4).
    minderungen: [
      { id: "beruf", text: "Berufsabschluss durch die militärfachliche Ausbildung (z. B. anerkannter Ausbildungsberuf)", monate: 9, fundstelle: "§ 7 Abs. 7",
        kurz: { text: "Die Ausbildung dazu dauerte nur 3 bis 12 Monate", monate: 3 } },
      { id: "fortbildung", text: "Abgeschlossene Fortbildung mit öffentlich-rechtlicher Prüfung (z. B. Meister)", monate: 6, fundstelle: "§ 7 Abs. 8" },
      { id: "fahrlehrer", text: "Fahrlehrerlaubnis durch die militärische Ausbildung", monate: 6, fundstelle: "§ 7 Abs. 9" }
    ],
    nutzungJahre: 7, nutzungJahre20: 8,   // § 7 Abs. 6 Satz 3: Förderung innerhalb von 7 (ab 20 Jahren Gesamtdienstzeit 8) Jahren nach Dienstzeitende
    aufschubMonate: 24                     // § 16 Abs. 6 Satz 2: Aufschub/Unterbrechung höchstens zweimal, zusammen längstens 24 Monate
  },

  /* ---------- DTG und Zeitzonen ---------- */
  // Zeitzonenbuchstaben: bundeswehr.de, „Greenwich, UTC oder Zulu? Warum die Luftwaffe nach Zulu-Zeit fliegt“ (15.08.2022):
  // Z = UTC; östlich A bis M je +1 Stunde (ohne J), westlich N bis Y je −1 Stunde; J = Ortszeit; MEZ = A, MESZ = B.
  // DTG-Schreibweise TTHHMM + Zone + Monat + Jahr (z. B. 212200Z MAY 24): navycs.com „How Military Time is Measured“, tpub.com „Time Conversion“.
  dtg: {
    quelle: "Zeitzonen: bundeswehr.de (Luftwaffe, 15.08.2022); Schreibweise der Datum-Zeit-Gruppe: NATO-/US-Fernmeldeunterlagen (navycs.com, tpub.com)",
    monate: ["JAN", "FEB", "MAR", "APR", "MAY", "JUN", "JUL", "AUG", "SEP", "OCT", "NOV", "DEC"],
    zonen: { Z: 0, A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7, H: 8, I: 9, K: 10, L: 11, M: 12,
             N: -1, O: -2, P: -3, Q: -4, R: -5, S: -6, T: -7, U: -8, V: -9, W: -10, X: -11, Y: -12 }
  },

  /* ---------- Marschzeit ---------- */
  // Deutscher Alpenverein, Gehzeitrechner (alpenverein.de/Gehzeitrechner, abgerufen 7.12.2026): 300 Hm/h Aufstieg, 500 Hm/h Abstieg, 4 km/h;
  // Zeit für Höhe und für Strecke getrennt rechnen, den kleineren Wert halbieren und zum größeren addieren; Pausen etwa alle zwei Stunden 15 Minuten.
  marsch: {
    quelle: "Deutscher Alpenverein, Gehzeitrechner (alpenverein.de)",
    aufProStunde: 300, abProStunde: 500, kmProStunde: 4, pauseAlleStunden: 2, pauseMinuten: 15
  },

  /* ---------- Befehlsausgabe ---------- */
  // Grundmuster Operationsbefehl nach J. Schnell (GenLt a. D.), „II.1 Führung in Streitkräften – Grundlagen und Überblick“,
  // Lehrunterlage Militärökonomie, Universität der Bundeswehr München (rz.unibw-muenchen.de/militaeroekonomie/ii-1.pdf), S. 14, abgerufen 7.12.2026
  befehl: {
    quelle: "Grundmuster Operationsbefehl nach J. Schnell (GenLt a. D.), Lehrunterlage „Führung in Streitkräften“, Universität der Bundeswehr München",
    punkte: [
      { nr: 1, titel: "Lage", felder: ["Feind", "Eigene Lage", "Unterstellungen und Abgaben"] },
      { nr: 2, titel: "Auftrag", felder: ["Auftrag"] },
      { nr: 3, titel: "Durchführung", felder: ["Eigene Absicht", "Einzelaufträge", "Organisatorische Regelungen"] },
      { nr: 4, titel: "Logistik", felder: ["Personelle und materielle Unterstützung"] },
      { nr: 5, titel: "Führung und Fernmeldewesen", felder: ["Führung und Fernmeldewesen"] }
    ]
  },

  /* ---------- Funk: NATO-Alphabet ---------- */
  // bundeswehr.de, „NATO-Alphabet: Bedeutungen und Buchstabiertafel“ vom 06.02.2026 (Tabelle; im Text „Alfa“)
  funk: {
    quelle: "bundeswehr.de, „NATO-Alphabet: Bedeutungen und Buchstabiertafel“, 06.02.2026",
    alphabet: [["A", "Alfa"], ["B", "Bravo"], ["C", "Charlie"], ["D", "Delta"], ["E", "Echo"], ["F", "Foxtrot"], ["G", "Golf"], ["H", "Hotel"], ["I", "India"],
      ["J", "Juliett"], ["K", "Kilo"], ["L", "Lima"], ["M", "Mike"], ["N", "November"], ["O", "Oscar"], ["P", "Papa"], ["Q", "Quebec"], ["R", "Romeo"], ["S", "Sierra"],
      ["T", "Tango"], ["U", "Uniform"], ["V", "Victor"], ["W", "Whiskey"], ["X", "X-Ray"], ["Y", "Yankee"], ["Z", "Zulu"]],
    hinweis: "In der Tabelle der Seite steht „Alpha“, im Text „Alfa“; beides ist gebräuchlich."
  },

  /* ---------- Basis-Fitness-Test ---------- */
  // Mindestanforderungen: bundeswehr.de, „Soldatengrundfitness“ (PDF): Pendellauf unter 60 s, Klimmhang länger als 5 s, 1000-m-Lauf unter 6:30 min.
  bft: {
    quelle: "bundeswehr.de, Merkblatt „Soldatengrundfitness“ (Mindestvoraussetzungen Basis-Fitness-Test)",
    sprintUnter: 60, klimmhangUeber: 5, laufUnter: 390
  },

  /* ---------- Reisekosten (Dienstreise) und Trennungsgeld ---------- */
  // BRKG v. 26.05.2005 (BGBl. I S. 1418), zuletzt geändert durch Art. 9 G. v. 28.06.2021 (BGBl. I S. 2250), gesetze-im-internet.de, abgerufen 7.12.2026
  // EStG § 9 Abs. 4a Satz 3 (Verpflegungspauschalen), gesetze-im-internet.de, abgerufen 7.12.2026
  // TGV (Neufassung 29.06.1999, zuletzt geändert V. v. 18.09.2024, BGBl. 2024 I Nr. 287), §§ 3, 6 auf buzer.de (nicht amtlich), abgerufen 7.12.2026
  // Merkblatt „Gewährung von Trennungsgeld“, KompZ Travel Management Bw, Stand 01.02.2021 (bundeswehr.de)
  reise: {
    quelle: "BRKG §§ 4–8 (zuletzt geändert 28.06.2021), EStG § 9 Abs. 4a, TGV §§ 3 und 6 (zuletzt geändert 18.09.2024), Merkblatt Trennungsgeld KompZ Travel Management Bw (Stand 01.02.2021)",
    tagegeldVoll: 28, tagegeldTeil: 14, tagegeldStunden: 8,          // EStG § 9 Abs. 4a Satz 3 Nr. 1 bis 3 (über BRKG § 6 Abs. 1)
    kuerzungFruehstueck: 20, kuerzungMittag: 40, kuerzungAbend: 40,   // BRKG § 6 Abs. 2, Prozent des vollen Tagegelds
    uebernachtungPauschal: 20,                                        // BRKG § 7 Abs. 1 Satz 1
    kmSatz: 0.20, kmSatzErheblich: 0.30, kmHoechst: 130, kmHoechstErhoeht: 150,   // BRKG § 5 Abs. 1 und 2
    langerAufenthaltTag: 15, langerAufenthaltProzent: 50,             // BRKG § 8 Satz 1: ab dem 15. Tag um 50 % ermäßigtes Tagegeld
    tgTrennungstagegeld: 14,                                          // Merkblatt TG: Trennungstagegeld ab dem 15. Tag 14 € je Tag (§ 3 Abs. 2 TGV i. V. m. § 8 BRKG)
    tgReisegeldTage: 14,                                              // TGV § 3 Abs. 1 Satz 1: Trennungsreisegeld für die ersten 14 Tage
    tgZumutbarStunden: 12, tgZumutbarFahrStunden: 3,                  // TGV § 3 Abs. 1 Satz 2
    tgEigenanteilKm: 0.08, tgEigenanteilAbKm: 5,                      // TGV § 6 Abs. 1 Satz 2 und 3
    tgVerpflegung: 2.05, tgVerpflegungStunden: 11,                    // TGV § 6 Abs. 2
    tgHeimfahrtTage: 14                                               // Merkblatt TG: eine Heimfahrt je 14 Tage (Reisebeihilfe, § 5 TGV)
  },

  /* ---------- Auslandsverwendungszuschlag ---------- */
  auslandsverwendung: {
    // Tagessätze nach § 3 Abs. 1 AuslVZV, Höchstsatz nach § 56 Abs. 3 BBesG
    gueltigAb: "6. März 2025",
    fundstelle: "§ 3 AuslVZV, BGBl. 2025 I Nr. 78",
    hoechstsatz: 153,
    tagessatzJeStufe: { 1: 54, 2: 77, 3: 93, 4: 111, 5: 131, 6: 153 },
    // Welche Stufe für einen Einsatz gilt, legt das Verteidigungsministerium fest und ist nicht
    // amtlich veröffentlicht. true, solange die Zuordnung unten nur ein Beispiel ist. Auf false
    // setzen, sobald sie geprüft ist: Dann verschwinden die Beispiel-Hinweise auf der ganzen Seite.
    gebieteBeispiel: true,
    gebiete: [
      { id: "kfor", name: "Kosovo (KFOR)", stufe: 3 },
      { id: "irak", name: "Irak", stufe: 5 },
      { id: "mittelmeer", name: "Mittelmeer (Marine)", stufe: 2 },
      { id: "sonst", name: "Anderes Einsatzgebiet", stufe: 1 }
    ]
  }
};
