# Trainings-App

Trainings- und Ernährungstagebuch für das Handy mit fünf Bereichen: Übersicht, Ernährung (Mahlzeiten, Nährwerte, Tagesbilanz aus Ziel, gegessen und verbrannt, Ziel Cut/Maintain/Bulk, Wasser mit eigenem Ziel, Körpergewicht mit Verlauf je Phase), Training (leeres Workout oder eigene Routinen, Gewichtsvorschlag nach doppelter Progression, gemerkte Aufwärmsätze), Skincare (Morgen- und Abendroutine mit Wochentagen, Abhaken und Wochenüberblick) und Profil (Steckbrief, Workout-Zähler, Einstellungen mit Design und Backup). Die Übersicht zeigt, die Woche mit Training und Ruhetagen und darunter als Kreise, ob Bewegung (Training oder Ruhetag), Protein, Supplements und Skincare heute erreicht sind, dazu Sätze, Volumen und geschätzte Kalorien (5 MET × Körpergewicht × Dauer) eines heutigen Trainings. Lebensmittel lassen sich suchen, per Barcode scannen, selbst anlegen, als Favorit merken und zu Rezepten zusammenstellen. Mengen gehen in g, kg, ml, L oder Portionen (1 ml zählt dabei als 1 g, außer beim Olivenöl mit hinterlegter Dichte). Dazu kommen gesättigte und ungesättigte Fettsäuren, Ballaststoffe und Supplements zum Abhaken. Die Nährwerte der Grundnahrungsmittel sind gerundete Richtwerte. Läuft ohne Internet, ohne Konto und ohne fremde Bausteine.

**Daten:** Alle Einträge bleiben im Speicher des Geräts. Die App sendet nichts. Backups gehören nicht in dieses Repository.

**Quelle:** `db/bls.txt` (7.137 Grundnahrungsmittel und Gerichte, Werte je 100 g) sowie Ballaststoffe, Zucker und gesättigte Fettsäuren der eingebauten Grundnahrungsmittel beruhen auf: Max Rubner-Institut (2025), Bundeslebensmittelschlüssel (BLS) 4.0, https://blsdb.de, Lizenz [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.de), ausgewählt, gerundet (Spuren als 0) und angepasst (siehe `logic.js`).

**Produktdaten:** Der Ordner `db` enthält außer `bls.txt` deutsche Produkte aus [Open Food Facts](https://de.openfoodfacts.org) (Stand siehe `db/stand.json`), ausgewählt, geprüft und gerundet. Diese Daten stehen unter der [Open Database License (ODbL) 1.0](https://opendatacommons.org/licenses/odbl/1-0/). Die App lädt sie nur von ihrer eigenen Adresse; Suchbegriffe bleiben auf dem Gerät.

**Übungsfiguren:** `figur.js` zeichnet für jede mitgelieferte Übung eine kleine Bewegung aus Gelenkpunkten. Kräftiges Orange sind die Hauptmuskeln, der helle Ton die Hilfsmuskeln. Zuordnung nach [ExRx.net](https://exrx.net) und [free-exercise-db](https://github.com/yuhonas/free-exercise-db), teils eigene Einordnung. Bei „Bewegung reduzieren“ steht das Bild still.

**Freunde:** `server/worker.js` ist der Vermittlungsdienst (Cloudflare Worker mit D1-Datenbank). Er speichert nur verschlüsselte Pakete, die Verschlüsselung steht in `kanal.js`. Anmelden kann sich nur, wer den Code von jemandem hat, der schon dabei ist.

**Tests:** `python3 -m http.server` im Ordner starten und `http://localhost:8000/tests/test.html` (Funktionen) und `layout.html` (Bildschirmgrößen) öffnen. Achtung: Die Tests leeren den Speicher der App unter dieser Adresse.

**Bestehende Daten:** Jede neue Version muss alle früheren Speicherstände vollständig lesen. Dafür steht je Version ein Beispiel in `tests/staende.js`. Ändert sich das Speicherformat, kommt dort ein neuer Stand dazu; alte Stände werden nie geändert.

**Neue Version:** `VERSION` in `app.js` und `CACHE` in `sw.js` hochzählen, sonst zeigen Geräte weiter die alte Fassung.
