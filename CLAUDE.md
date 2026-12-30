# MISFIT GRID – Betriebsanleitung

Englischer Puzzle-Kanal für GIAHN ("one of these is different"). Instagram Reels + YouTube Shorts. Alles entsteht per Code: Bild, Ton, Lösung, Text. Mit GIAHN Deutsch sprechen, Kanalinhalte auf Englisch.

## Dateien
- `misfit.py` Generator (11 Puzzle-Arten, 3 Level, 6 Farbwelten). `make.py new N` plant + rendert, `make.py slots N` nennt freie Termine, `make.py sheet` Kontaktbogen.
- `verify_video.py` misst an den fertigen MP4s: Bild gegen Ton, Loop-Naht, genau eine abweichende Zelle. Exit 0 = alles gut.
- `plan.json` Folgen: status `rendered` → `published` (mit `date`, `link`). `weights.json` Häufigkeit der Arten. `log.md` Zahlen und Entscheidungen.
- Einrichten: `pip install --break-system-packages skia-python numpy` (ffmpeg, montage nötig).

## Regeln
- Marke: eigener Look. Nie Name, Farben, Layout oder Titel anderer Puzzle-Kanäle übernehmen (Auslöser war @oddspotspoon, nur als Formatidee).
- Lösung nie im Video, nie im Titelbild. Sie steht im Text der nächsten Folge, deshalb Folgen immer in Nummern-Reihenfolge posten.
- Keine erfundenen Behauptungen ("only 1% can…").
- Nur Töne aus `synth()`, keine fremde Musik.
- Beim Bauen neuer Arten: `build()` + `oddity()` + Zeichenfunktion `o_*`, danach `verify_video.py`.

## Posten (Instagram-API, seit 30.12.2026, statt Metricool)
- `post.py` postet über GitHub Actions: Workflow `.github/workflows/misfit-post.yml` auf dem Branch `main`, werktags ab 18 Uhr Berlin, eine Folge pro Tag, in Nummern-Reihenfolge. GitHub startet geplante Läufe manchmal verspätet, der zweite und dritte Lauf fangen das auf.
- Der Schlüssel liegt nur als GitHub-Secret `IG_TOKEN`. Nie in Chat, Code oder Log. `token.enc` enthält die wöchentlich verlängerte Fassung, verschlüsselt mit dem Secret. Läuft der Schlüssel ab: GIAHN erzeugt im Meta-Dashboard einen neuen und ersetzt das Secret.
- post.py postet nur, wenn der Kontoname "misfit" enthält, und nie zweimal am Tag oder dieselbe Folge doppelt.
- Modi beim Handstart (Actions > Misfit Grid posten > Run workflow): `check` (nur prüfen), `post` (nach Plan), `now` (sofort).
- Unter 4 fertigen Folgen baut der Workflow selbst auf 10 auf und prüft sie.
- YouTube: noch nicht eingerichtet. Metricool gehört allein Tales in Ink, dort nichts für Misfit Grid einplanen.
- Vorgaben der API für Reels: kein Edit-List im MP4, AAC höchstens 128 kbit/s, deshalb die Flags `-use_editlist 0 -bf 0` in misfit.py behalten.
- MP4s, die seit über 30 Tagen veröffentlicht sind, aus `out/` löschen.

## Auswertung
Hypothese: Takt-Puzzles laufen am besten (beim Vorbild 4,8 Mio. Aufrufe für das eine Takt-Video, 2.500 bis 23.000 für die anderen drei, Stand 30.12.2026; ein einzelner Ausreißer, kein Beweis). Ab 10 veröffentlichten Folgen Aufrufe nach Art vergleichen und `weights.json` vorsichtig anpassen (Faktor höchstens 1,5 pro Woche, keine Art auf 0). Zahl und Entscheidung in `log.md`.
