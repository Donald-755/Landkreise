# Kreise Deutschlands – Lern-App

Web-App zum Lernen aller **400 Kreise** Deutschlands (294 Landkreise, 106 kreisfreie Städte), gestaltet im **Neobrutalismus** in Schwarz-Rot-Gold. Sie läuft im Browser, lässt sich auf dem iPhone wie eine App auf den Home-Bildschirm legen und funktioniert nach dem ersten Öffnen auch offline.

## Aufbau der App

Unten gibt es eine Tab-Leiste mit vier Bereichen:

| Tab | Inhalt |
|---|---|
| **Spielen** | Zeigt das gewählte Gebiet mit Mini-Karte und Lernfortschritt. Dazu kommen ein Filter (Alle / Landkreise / Städte), die Zahl der Versuche (1 / 2 / 3), die Rundenlänge (Alle / 10 / 25) und vier Modus-Kacheln mit dem jeweiligen Rekord. Ein Tipp auf eine Kachel startet das Spiel. |
| **Gebiete** | Kacheln mit Mini-Karte für ganz Deutschland, die 16 Bundesländer, die 19 Regierungsbezirke und die ehemaligen Bezirke. Jede Kachel zeigt einen Fortschrittsbalken. |
| **Statistik** | Lernstand für jeden der 400 Kreise (sicher / geübt / schwach / neu) als Kennzahlen und als Fortschrittskarte. Dazu die schwierigsten Kreise mit der Schaltfläche „Diese üben“ und eine Rekordliste. |
| **Info** | Spielanleitung, Farblegende, Anleitung für den Home-Bildschirm und die Datenquelle. |

**Intro:** Beim Start läuft eine Animation von etwa 5 Sekunden. Zuerst füllen die Flaggenstreifen den Bildschirm und rollen sich zu einer Leiste ein. Danach baut sich die Karte Kreis für Kreis mit einem Zähler bis 400 auf, und zum Schluss erscheint der Titel. Antippen überspringt das Intro. Unter *Info → Einstellungen* können Sie es abschalten oder erneut abspielen.

**Versuche:** Pro Frage gibt es 1, 2 oder 3 Versuche, einstellbar im Tab *Spielen*. Jeder falsche Tipp zählt, auch auf bereits gelöste Kreise. Die übrigen Versuche zeigt das gelbe Frage-Banner an. Sind alle verbraucht, wird die Lösung gezeigt und es geht weiter.

**Spielmodi** (angelehnt an Seterra): *Anklicken*, *Eintippen* (mit Vorschlägen), *Auswahl* (vier Antworten aus der Nachbarschaft) und *Erkunden* (ohne Wertung, mit Infokarte und einblendbaren Namen).

Nach jeder Runde öffnet sich ein Ergebnisblatt mit Prozentwert, Zeit und Fehlern sowie einer Liste der Kreise, die Sie nicht auf Anhieb wussten. Von dort können Sie mit „Fehler üben“ gezielt nachlernen.

## Veröffentlichen mit GitHub Pages

1. Legen Sie auf GitHub ein neues **öffentliches** Repository an, z. B. `kreise-lernen`.
2. Entpacken Sie die ZIP und laden Sie **alle Dateien** unter *Add file → Upload files* hoch. Es gibt keine Unterordner, `index.html` liegt also direkt im Hauptverzeichnis.
3. Öffnen Sie *Settings → Pages*, wählen Sie bei *Source* **Deploy from a branch** und stellen Sie den Branch auf **main** und den Ordner auf **/ (root)**. Klicken Sie dann auf *Save*.
4. Nach ein bis zwei Minuten ist die App erreichbar unter `https://<IHR-BENUTZERNAME>.github.io/kreise-lernen/`

**Prüfen, ob alles hochgeladen ist:** Im Repository müssen mindestens `index.html`, `style.css`, `app.js`, `geo.js`, `sw.js`, `manifest.webmanifest` und die `icon-*.png`-Dateien liegen. Fehlt eine Datei, zeigt die App unten einen roten Hinweis mit dem Dateinamen an.

## Auf den iPhone-Home-Bildschirm

1. Öffnen Sie die Adresse in **Safari**.
2. Tippen Sie auf **Teilen** und dann auf **„Zum Home-Bildschirm“**.

**Wenn die App schon installiert ist:** Löschen Sie die alte App und fügen Sie sie neu hinzu, damit das neue Icon erscheint.

## Updates

Wenn Sie Dateien ändern, erhöhen Sie in `sw.js` die Versionsnummer (z. B. `kreise-v5` → `kreise-v6`). Dann laden installierte Apps die neue Version.

## Dateien

```
index.html             Oberfläche (Tabs, Spiel, Ergebnisblatt)
style.css              Gestaltung (Neobrutalismus)
app.js                 Logik: Karte mit Zoom und Gesten, Spielmodi, Lernstand, Rekorde
geo.js                 Kartendaten (400 Kreise, Länder- und Bezirksgrenzen)
sw.js                  Service Worker (Offline)
manifest.webmanifest   App-Manifest
icon-*.png             App-Symbole
build-geo.sh           erzeugt geo.js neu (nutzt build_prep.py und build_gen.py)
```

## Datenquelle und Lizenz

- Verwaltungsgrenzen: **© EuroGeographics für die Verwaltungsgrenzen.** Die Daten stammen von Eurostat GISCO (NUTS 2024, NUTS-3-Ebene, Maßstab 1:3 Mio.) und wurden über [Nuts2json](https://github.com/eurostat/Nuts2json) bezogen. Bitte beachten Sie die [Nutzungsbedingungen von GISCO](https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units).
- Programmcode: MIT-Lizenz (siehe `LICENSE`).
- Lernstand und Rekorde werden nur lokal im Browser gespeichert.

Kein offizielles Angebot einer Behörde.
