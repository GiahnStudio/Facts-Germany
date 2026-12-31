# MISFIT GRID – Betriebsanleitung

Englischer Puzzle-Kanal für GIAHN ("one of these is different"). Instagram Reels + YouTube Shorts. Alles entsteht per Code: Bild, Ton, Lösung, Text. Mit GIAHN Deutsch sprechen, Kanalinhalte auf Englisch.

## Dateien
- `misfit.py` Generator (11 Puzzle-Arten, 3 Level, 6 Farbwelten). `make.py new N` plant + rendert, `make.py slots N` nennt freie Termine, `make.py sheet` Kontaktbogen.
- `verify_video.py` misst an den fertigen MP4s: Bild gegen Ton, Loop-Naht, genau eine abweichende Zelle. Exit 0 = alles gut.
- `plan.json` Folgen: status `rendered` → `scheduled` (mit `date`) → `published`. `weights.json` Häufigkeit der Arten. `log.md` Zahlen und Entscheidungen.
- Einrichten: `pip install --break-system-packages skia-python numpy` (ffmpeg, montage nötig).

## Regeln
- Marke: eigener Look. Nie Name, Farben, Layout oder Titel anderer Puzzle-Kanäle übernehmen (Auslöser war @oddspotspoon, nur als Formatidee).
- Lösung nie im Video, nie im Titelbild. Sie steht im Text der nächsten Folge, deshalb Folgen immer in Nummern-Reihenfolge posten.
- Keine erfundenen Behauptungen ("only 1% can…").
- Nur Töne aus `synth()`, keine fremde Musik.
- Beim Bauen neuer Arten: `build()` + `oddity()` + Zeichenfunktion `o_*`, danach `verify_video.py`.

## Einplanen (Metricool, seit 31.12.2026)
- Marke blogId 7714006 (heißt dort noch "Who has more?"), verbunden: Instagram misfitgrid. Zeitzone Europe/Berlin.
- Vor jedem Lauf mit getBrandSettings prüfen, dass instagramData "misfitgrid" ist. Sonst nichts einplanen und GIAHN fragen.
- Gratis-Tarif: höchstens 20 veröffentlichte Posts pro Kalendermonat.
- Termine aus `make.py slots` (Mo-Fr 18:00), vorher mit getScheduledPosts abgleichen. Immer in Nummern-Reihenfolge, nichts doppelt.
- Video-URL: `https://raw.githubusercontent.com/GiahnStudio/Facts-Germany/misfit-grid/out/NNN.mp4` (erst pushen, dann mit `curl -sIL` auf Status 200 prüfen).
- info: text = `caption`; media = [Video-URL]; providers [{network: instagram}]; instagramData {type: REEL, showReelOnFeed: true}; autoPublish true; publicationDate {dateTime, timezone: Europe/Berlin}.
- Danach `status` "scheduled" und `date` in plan.json setzen, committen ("[skip ci]"), pushen. Vergangene Termine auf "published".
- `post.py` und der Workflow `misfit-post.yml` auf `main` (Instagram-API direkt) sind Reserve, nur von Hand startbar. Nie parallel zu Metricool nutzen, sonst doppelte Posts.
- Reels-Vorgaben: Flags `-use_editlist 0 -bf 0` in misfit.py behalten.
- YouTube: nicht eingerichtet. Wird in dieser Marke ein YouTube-Kanal mit "misfit" im Namen verbunden, GIAHN fragen, ob er mitbespielt werden soll.
- MP4s, die seit über 30 Tagen veröffentlicht sind, aus `out/` löschen.
- Keine E-Mail-Adressen oder Schlüssel in dieses Repo schreiben, es ist öffentlich.

## Auswertung
Hypothese: Takt-Puzzles laufen am besten (beim Vorbild 4,8 Mio. Aufrufe für das eine Takt-Video, 2.500 bis 23.000 für die anderen drei, Stand 30.12.2026; ein einzelner Ausreißer, kein Beweis). Ab 10 veröffentlichten Folgen Aufrufe nach Art vergleichen und `weights.json` vorsichtig anpassen (Faktor höchstens 1,5 pro Woche, keine Art auf 0). Zahl und Entscheidung in `log.md`.
