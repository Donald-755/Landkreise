# Kreise Deutschlands – Lernanwendung

Web-App zum Lernen aller **400 Kreise** Deutschlands (294 Landkreise, 106 kreisfreie Städte). Sie läuft im Browser und lässt sich auf dem iPhone wie eine App auf den Home-Bildschirm legen. Nach dem ersten Öffnen funktioniert sie auch offline.

## Funktionen

**Spielmodi** (angelehnt an Seterra)

| Modus | Ablauf |
|---|---|
| Anklicken | Ein Name wird genannt, Sie tippen auf den passenden Kreis. Sie haben drei Versuche, danach wird die Lösung gezeigt. |
| Eintippen | Ein Kreis ist markiert und Sie geben seinen Namen ein. Vorschläge erscheinen während der Eingabe, auch Kurzformen wie „Lindau“ oder „Halle“ werden erkannt. |
| Auswahl | Ein Kreis ist markiert und Sie wählen aus vier Namen. Die falschen Antworten stammen aus der Nachbarschaft. |
| Erkunden | Freies Erkunden der Karte ohne Wertung, mit Infokarte und einblendbaren Namen. |

**Lerngebiete**
- Ganz Deutschland
- 16 Bundesländer
- 19 Regierungsbezirke (Baden-Württemberg, Bayern, Hessen, Nordrhein-Westfalen)
- zusätzlich die ehemaligen Bezirke in Niedersachsen, Rheinland-Pfalz und Sachsen als statistische Regionen
- jeweils filterbar nach *Alle*, *Landkreise* oder *Kreisfreie Städte*

**Weitere Funktionen**
- Farben wie bei Seterra: grün = beim 1. Versuch richtig, gelb = beim 2., orange = beim 3., rot = nicht gelöst
- „Fehler wiederholen“ nach jeder Runde
- Bestleistung (Prozent und Zeit) für jede Kombination aus Modus, Gebiet und Filter, nur lokal auf dem Gerät gespeichert
- Zoomen per Fingerbewegung (Pinch), Verschieben und Zoom-Knöpfe
- Offline-Nutzung über einen Service Worker

## Veröffentlichen mit GitHub Pages

1. Legen Sie auf GitHub ein neues **öffentliches** Repository an, z. B. `kreise-lernen`.
2. Entpacken Sie die ZIP und laden Sie alle Dateien hoch. Sie können sie unter *Add file → Upload files* auf einmal per Drag & Drop hochladen.
   Da es keine Unterordner gibt, liegt `index.html` automatisch im Hauptverzeichnis.
   *Hinweis:* Die Datei `.nojekyll` ist auf dem Mac versteckt. Sie ist nicht zwingend nötig, die App funktioniert auch ohne sie.
3. Öffnen Sie *Settings → Pages* und wählen Sie unter *Build and deployment* bei *Source* den Eintrag **Deploy from a branch**. Stellen Sie dann den Branch auf **main** und den Ordner auf **/ (root)** und klicken Sie auf *Save*.
4. Nach ein bis zwei Minuten ist die App erreichbar unter
   `https://<IHR-BENUTZERNAME>.github.io/kreise-lernen/`

Mit der Kommandozeile geht es so:
```bash
git init && git add . && git commit -m "Kreise Deutschlands – Lernanwendung"
git branch -M main
git remote add origin https://github.com/<IHR-BENUTZERNAME>/kreise-lernen.git
git push -u origin main
```

## Auf den iPhone-Home-Bildschirm legen

1. Öffnen Sie die GitHub-Pages-Adresse in **Safari**.
2. Tippen Sie auf das Teilen-Symbol (Quadrat mit Pfeil) und dann auf **„Zum Home-Bildschirm“**.
3. Die App startet danach im Vollbild ohne Browserleiste und funktioniert auch offline.

## Updates

Wenn Sie Dateien ändern, erhöhen Sie in `sw.js` die Versionsnummer (z. B. `kreise-v2` → `kreise-v3`). So laden installierte Apps die neue Version. Danach müssen Sie die App ein- bis zweimal öffnen.

## Aufbau

Alle Dateien liegen direkt im Hauptverzeichnis, es gibt keine Unterordner:

```
index.html             Oberfläche
style.css              Gestaltung (schlichter Behördenstil)
app.js                 Spiellogik, Karte, Gesten, Bestzeiten
geo.js                 Kartendaten (400 Kreise als SVG-Pfade, Länder- und Bezirksgrenzen)
sw.js                  Service Worker (Offline)
manifest.webmanifest   App-Manifest
icon-*.png             App-Symbole
build-geo.sh           erzeugt geo.js neu (nutzt build_prep.py und build_gen.py)
```

Die Kartendaten lassen sich mit `./build-geo.sh` neu erzeugen. Dafür brauchen Sie Python 3 und Node.js.

## Datenquelle und Lizenz

- Verwaltungsgrenzen: **© EuroGeographics für die Verwaltungsgrenzen.** Die Daten stammen von Eurostat GISCO (NUTS 2024, NUTS-3-Ebene, Maßstab 1:3 Mio.) und wurden über [Nuts2json](https://github.com/eurostat/Nuts2json) bezogen. Die NUTS-3-Regionen entsprechen in Deutschland den Kreisen, die NUTS-2-Regionen den (ehemaligen) Regierungsbezirken. Bitte beachten Sie die [Nutzungsbedingungen von GISCO/EuroGeographics](https://ec.europa.eu/eurostat/web/gisco/geodata/administrative-units). Für nicht-kommerzielle Lernzwecke ist die Nutzung mit Quellenangabe erlaubt.
- Programmcode: MIT-Lizenz (siehe `LICENSE`).

Dies ist kein offizielles Angebot einer Behörde.
