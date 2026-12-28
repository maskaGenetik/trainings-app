# Trainings-App

Trainings- und Ernährungstagebuch für das Handy mit vier Bereichen: Übersicht, Ernährung (Mahlzeiten, Nährwerte, Tagesbilanz aus Ziel, gegessen und verbrannt, Ziel Cut/Maintain/Bulk, Körpergewicht mit Verlauf je Phase), Training (eigene Workouts, Steigerungshinweis nach doppelter Progression, Verlaufskurven) und Profil (Steckbrief, Workout-Zähler, Einstellungen mit Design und Sicherung). Die Nährwerte der Grundnahrungsmittel sind gerundete Richtwerte. Läuft ohne Internet, ohne Konto und ohne fremde Bausteine.

**Daten:** Alle Einträge bleiben im Speicher des Geräts. Die App sendet nichts. Sicherungen gehören nicht in dieses Repository.

**Tests:** `python3 -m http.server` im Ordner starten und `http://localhost:8000/tests/test.html` (Funktionen) und `layout.html` (Bildschirmgrößen) öffnen. Achtung: Die Tests leeren den Speicher der App unter dieser Adresse.

**Bestehende Daten:** Jede neue Version muss alle früheren Speicherstände vollständig lesen. Dafür steht je Version ein Beispiel in `tests/staende.js`. Ändert sich das Speicherformat, kommt dort ein neuer Stand dazu; alte Stände werden nie geändert.

**Neue Version:** `VERSION` in `app.js` und `CACHE` in `sw.js` hochzählen, sonst zeigen Geräte weiter die alte Fassung.
