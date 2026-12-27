# Trainings-App

Trainings- und Ernährungstagebuch für das Handy mit vier Bereichen: Übersicht, Ernährung (Mahlzeiten, Nährwerte, Tagesziele), Training (eigene Workouts, Steigerungshinweis nach doppelter Progression, Verlaufskurven) und Profil (Körpergewicht, Ziele, Sicherung). Die Nährwerte der Grundnahrungsmittel sind gerundete Richtwerte. Läuft ohne Internet, ohne Konto und ohne fremde Bausteine.

**Daten:** Alle Einträge bleiben im Speicher des Geräts. Die App sendet nichts. Sicherungen gehören nicht in dieses Repository.

**Tests:** `python3 -m http.server` im Ordner starten und `http://localhost:8000/tests/test.html` (Funktionen) und `layout.html` (Bildschirmgrößen) öffnen. Achtung: Die Tests leeren den Speicher der App unter dieser Adresse.

**Neue Version:** `VERSION` in `app.js` und `CACHE` in `sw.js` hochzählen, sonst zeigen Geräte weiter die alte Fassung.
