# Pauper with Purpose · Turnierarchiv

Das Archiv zeigt die Turniere standardmäßig in chronologischer Reihenfolge, beginnend mit **Pauper with Purpose 1** vom 25.10.2026 in Essen. Es folgt die Vorschau auf **Pauper with Purpose 2** am 02.02.2027 mit der Herkunftskarte für 132 Teilnehmende aus 49 Orten und zwei Ländern. Neue Turniere ordnet die Seite anhand des Turnierdatums ein.

Beim ersten Turnier gingen **1.043 € an [Raum 58 Essen](https://www.raum-58.de/home)**. Das Logo in `src/assets/raum-58.svg` ist eine Vektornachzeichnung der bereitgestellten Vorlage. Die Startseite und die Spendenübersicht summieren die Spenden aller Turniere unabhängig von der aktuellen Suche. Beim Ersetzen eines Turniers zählt der neueste Betrag für diese ID.

Für **Pauper with Purpose 2** sind 3 € pro Ticket für die Kinder- und Jugendarbeit des [Julius-Leber-Hauses](https://www.awo-essen.de/kinder-eltern/einrichtungen-buergerhaeuser/julius-leber-haus) vorgesehen. Der restliche Reinerlös geht an [FairSorger Essen e. V.](https://www.fairsorger-essen.de/). Die beiden Logos sind SVG-Nachzeichnungen der bereitgestellten Vorlagen. Die Datei `offline/Pauper-with-Purpose-2.html` öffnet die Vorschau mit den Spendenzielen und der Herkunftskarte.

Die geplante Verteilung steht in `donationPlan` und bleibt bei der Gesamtsumme unberücksichtigt. Die Anzahl der verkauften Tickets lässt sich aus der Herkunftskarte nicht ableiten. Nach der Spendenübergabe kann die tatsächlich gespendete Gesamtsumme einmalig als `donation` eingetragen werden.

Für das erste Turnier öffnet `offline/Pauper-with-Purpose-1.html` direkt den Rückblick. Die Endtabelle der Turnierleitung liefert alle 68 Plätze, Namen und Bilanzen. JanikS gewann mit 18 Punkten. Aus sechs Runden mit zwei vorzeitigen Ausstiegen und ohne Freilose ergeben sich 202 Matches und 490 Games. Jedes Ergebnis ist bei beiden Beteiligten erfasst und zählt für die Gesamtsumme einmal.

Die Verteilung von 6 Frauen und 62 Männern ist eine **Schätzung**. In der separaten Namensliste gab es 70 Einträge und 59 unterschiedliche Namen. Für den ersten Eintrag je vollständigem Namen diente der Vorname als Anhaltspunkt. Die 11 Wiederholungen wurden als männlich gezählt. Die geschätzten Anteile von 6/70 und 64/70 ergeben auf 68 Teilnehmende umgerechnet und gerundet 6 und 62. Das Archiv speichert nur die zusammengefasste Schätzung. Die Namensliste lässt sich der Endtabelle nicht eindeutig zuordnen.

Die separate Ortsliste enthält 70 Angaben aus 28 Orten. Die Karte zählt alle Einträge und zeigt ungefähre Ortsmitten ohne Zuordnung zu Spielern. „Mülheim“ zählt zu „Mülheim an der Ruhr“. Bei „46136 Essen“ wurde der Ortsname übernommen, obwohl die PLZ zu Oberhausen gehört.

Die Deckverteilung für alle 68 Teilnehmenden stammt aus der Metagame-Tabelle der Turnierleitung. Das Diagramm verwendet alle 32 Kategorien einschließlich „Other“. Die Decknamen in der Endtabelle und den Top 16 folgen dem Deckarchiv und können davon abweichen. Für Platz 17 bis 68 liegen keine individuellen Deckzuordnungen vor.

Unter **Top16 - Spieler Decks und Decklisten** erscheinen die ersten 16 Plätze mit hervorgehobenen Top 8. Die [Decknamen](https://github.com/OlivierCavadenti/mtg-meta-history/blob/247611efe4b7f7bfbf19086cba94116421c6cef0/data-src/pauper/results.json) und [Kartenlisten](https://github.com/OlivierCavadenti/mtg-meta-history/blob/247611efe4b7f7bfbf19086cba94116421c6cef0/src/data/pauper/lists/2026.json) stammen aus MTG Meta History für [MTGTop8-Event 92876](https://www.mtgtop8.com/event?e=92876&f=PAU). Die Turnierleitung hat die vier fehlenden Listen für Platz 5, 9, 13 und 15 als MTGTop8-Screenshots bereitgestellt. Alle 16 Listen sind im Archiv abrufbar. Beim Eintrag 905571 wurden die offenbar vertauschten Felder für JörgV und Jund Wildfire berichtigt.

Unter **Kartenhäufigkeit der TOP16 Decks** sind die 201 verschiedenen Karten aller 16 Decks zusammengefasst. Jede Karte zählt pro Deck einmal, auch wenn sie in Hauptdeck und Sideboard vorkommt. Die Spalte **Gesamt** summiert alle Exemplare. Beim ersten Turnier sind das 960 im Hauptdeck und 240 im Sideboard. Über die Spaltenüberschriften kannst du die Sortierung ändern.

## Ausprobieren

Die Datei `offline/Pauper-with-Purpose.html` enthält die App, Bilder, Schriften und das Kartenmaterial. Sie lässt sich im Browser als einzelne Datei ansehen. Die Einzeldatei speichert Uploads nur im lokalen Browserspeicher. Bei einem Wechsel des Browsers oder des Dateipfads stehen die Einträge eventuell nicht mehr zur Verfügung. Sichere sie über **Turnierdaten (JSON)**. Die Webserver-Version speichert für alle Besucher gemeinsam.

## Auf dem Smartphone

Über **Bereiche** springst du direkt zu einer Statistik. Ein geschlossener Abschnitt öffnet sich dabei automatisch. Das Download-Symbol in derselben Leiste speichert die Turnierdaten als JSON-Datei.

In der Endtabelle kannst du zwischen **Bilanz**, **Decks** und **Quoten** wechseln. Platz, Name und Suchfilter bleiben erhalten. Im Kreisdiagramm hebt ein Tipp auf einen Decktyp dessen Anteil hervor. Ein zweiter Tipp hebt die Auswahl auf.

Auf der Heatmap scrollst du mit einem Finger durch die Seite. Mit zwei Fingern kannst du die Karte verschieben und zoomen. Alternativ kannst du einen Ort suchen und in der Liste antippen.

## Daten ergänzen

1. Für ein neues Turnier unter **Daten hochladen** die **JSON-Vorlage** herunterladen. Die Vorlage enthält Beispieldaten, die du ändern oder entfernen kannst.
2. Für ein bestehendes Turnier auf der Detailseite **Turnierdaten (JSON)** wählen. Bei Pauper with Purpose 2 bleiben so die 49 Orte und die beiden Spendenziele enthalten. Trage neue Informationen in dieser Kopie ein und behalte die ID `pauper-with-purpose-2` bei.
3. Die JSON-Datei unter **Daten hochladen** auswählen, Vorschau prüfen und speichern. Bei gleicher ID ersetzt der Upload den gesamten Eintrag nach Bestätigung. Maximal 2 MB pro Datei. Es werden nur die Daten ausgewertet, kein fremder HTML-Code.

Ein minimales Turnier hat vier Pflichtfelder.

```json
{
  "id": "sommerturnier-2027",
  "name": "Sommerturnier",
  "date": "2027-07-10",
  "participants": 64
}
```

Die ID darf Kleinbuchstaben, Zahlen und Bindestriche enthalten. `demo` ist reserviert. Bei unbekannter Gesamtzahl `participants` auf `null` setzen. Sonstige unbekannte Werte weglassen. Die Zahl 0 wird als gemessener Wert angezeigt.

| Optionale Felder | Bedeutung |
| --- | --- |
| `location`, `men`, `women` | Veranstaltungsort und Personenzahlen |
| `genderEstimateNote` | Erläutert die Schätzmethode und kennzeichnet die Angaben zu Männern und Frauen als geschätzt. Sobald bestätigte Zahlen vorliegen, `men` und `women` aktualisieren und dieses Feld entfernen. |
| `rounds`, `playoffs`, `rel` | Anzahl regulärer Runden, Größe des Playoff-Felds und Rule Enforcement Level |
| `matches`, `games` | Gesamtzahlen inkl. Playoffs |
| `donation`, `recipient`, `website`, `logo` | Eurobetrag als Zahl, Empfänger, Webseite, HTTPS-Adresse einer Logodatei. Lokal sind `/raum-58.svg`, `/awo-essen.svg`, `/fairsorger.svg` und `/drk.svg` verfügbar. |
| `donationPlan` | Liste geplanter Spenden mit `recipient` und `allocation` als Text pro Eintrag, optional ergänzt durch `purpose`, `website` und `logo`. |
| `origins` | Liste von Orten mit `city`, `country` (zwei Großbuchstaben), `lat`, `lon` und `n` (Anzahl). Die Offline-Geometrie deckt vor allem Mitteleuropa ab. |
| `originBasis` | Standardmäßig zählt die Karte Teilnehmende. Bei einer unabhängig erfassten Ortsliste mit abweichender Gesamtzahl zählt `"entries"` alle Ortsangaben. |
| `standings` | Ergebnisse in Platzierungsreihenfolge. Je Eintrag ist `name` erforderlich. Optional sind `rank` als Text, `deck`, `deckUrl`, `wins`, `losses` und `draws`. Ein Deckname ist für verlinkte oder enthaltene Decklisten erforderlich. Die Tabelle berechnet 3 Punkte je Sieg und 1 je Unentschieden. |
| Weitere Felder in `standings` | `gameWins`, `gameLosses`, `gameDraws` für die Gamebilanz, `omw`, `gw` und `ogw` als Prozentzahlen von 0 bis 100. `dropped` und `bye` sind Wahrheitswerte für Ausstieg und Freilos. |
| `venue`, `report`, `sources`, `sourceNote` | Veranstaltungsstätte, Rückblick als Liste von Absätzen, Quellen als Liste von Objekten mit `title` und `url`, Anmerkungen zur Datenlage. |
| `mainboard`, `sideboard` | Optionale Texte innerhalb der ersten 16 Zeilen von `standings`. Pro Zeile Anzahl und Kartenname, z. B. `4 Counterspell`. |
| `decks` | Optionale Liste mit `name` und `count` je Decktyp. Das Diagramm nutzt diese Liste vorrangig. Fehlt sie oder ist sie leer, zählt die App die bekannten Decks aus der Endtabelle. |

Die Grafik in `src/assets/wordmark.svg` ist eine Vektornachzeichnung des im Chat gezeigten horizontalen Schriftzugs. Die bunten Eckbänder liegen separat in `src/assets/corner.svg`. Quellen der Karte stehen in `src/map/credits.txt`.

## PHP-Webspace

Das Archiv ist für [statistics.pauperwithpurpose.de](https://statistics.pauperwithpurpose.de/) vorgesehen. Auf dem Webspace genügen PHP 8.2 oder neuer und HTTPS. Für gemeinsame Uploads benötigt PHP Schreibrechte im Unterordner `archiv/`.

1. `PwP-Subdomain-Webserver.zip` lokal entpacken. Für reinen Lesebetrieb direkt zu Schritt 3 gehen.
2. `PwP-Subdomain-Einrichtung.zip` separat entpacken und `Upload-einrichten.html` lokal öffnen. Den zufälligen Schlüssel im Passwortmanager sichern und im selben Fenster die passende Prüfdatei `schluessel.php` herunterladen. Diese Datei neben `api.php` ablegen. Ein bereits eingerichteter Schlüssel bleibt mit seiner Prüfdatei gültig.
3. Nur den Inhalt des Webserver-Pakets und gegebenenfalls die Prüfdatei per SFTP oder über die Webspace-Verwaltung direkt ins Zielverzeichnis der Subdomain hochladen. Dort liegt `index.html` auf der obersten Ebene. Die lokale Einrichtungsseite, die ZIP-Dateien und den geheimen Schlüssel auf dem eigenen Gerät behalten.

Uploads ersetzen anhand von ID und Versionsnummer jeweils einen ganzen Datensatz. Alle hochgeladenen Daten sind öffentlich. Die PHP-Version legt sie in `archiv/turniere.json` ab. Beim Aktualisieren diesen Ordner und die Prüfdatei erhalten und vorab außerhalb des Webverzeichnisses sichern. Ausführliche Hinweise stehen in `php/Anleitung.txt`.

Für einen neuen PHP-Build aus dem Quellcode lokal `npm ci`, `npm run build:php` und optional `npm run test:php` ausführen. Die Website liegt in `dist-php/statistik/`. Deren Inhalt bildet die oberste Ebene des Webserver-ZIPs. Die beiden Dateien `dist-php/Anleitung.txt` und `dist-php/Upload-einrichten.html` kommen separat ins Einrichtungs-ZIP. Der Test verwendet eine temporäre Kopie, Chromium und eine lokale PHP-CLI (optional per `PHP_BIN` festlegen).

## Start und Betrieb mit Node.js

Node.js 24 und npm verwenden. Alle Befehle im Projektordner ausführen.

```sh
npm ci
npm run dev
```

Der Entwicklungsserver aktiviert Uploads ohne Schlüssel, wenn kein `UPLOAD_TOKEN` gesetzt ist. Nur in einer geschützten Entwicklungsumgebung nutzen.

Für den Serverbetrieb mit gemeinsamer SQLite-Datenbank die Umgebungsvariable `UPLOAD_TOKEN` im Hosting als geheimen Upload-Schlüssel hinterlegen. Ohne Schlüssel ist die Produktionsseite schreibgeschützt. Die Server-Version speichert unter `data/tournaments.sqlite`. Den Ordner `data/` beim Aktualisieren beibehalten, persistent einbinden und sichern. Hochgeladene Turnierdaten sind für alle Leser der Seite sichtbar. Der Upload-Schlüssel schützt nur das Schreiben.

```sh
npm run build
npm start
```

Der Server liefert die Seite und `/api/tournaments` auf Port 3000 oder dem gesetzten `PORT` aus. Den Dienst bei öffentlichem Betrieb über HTTPS bereitstellen. Die Web-App nutzt Hash-Routen und benötigt keine Weiterleitung einzelner Turnierpfade. Für die portable Einzeldatei separat `npm run offline` ausführen.

## Tests

```sh
npm test
npm run build
npm run offline
npm run test:browser
```

Die Browserprüfung nutzt Chromium aus `/usr/bin/chromium` oder die Playwright-Installation (`npx playwright install chromium`). Sie prüft beide Builds über einen temporären HTTP-Server mit einer separaten In-Memory-Datenbank. Sie verändert die Turnierdaten des laufenden Archivs nicht.

Die mobilen Tests simulieren Touch-Eingaben und neun Bildschirmgrößen im Hoch- und Querformat. Sie prüfen unter anderem die Sprungnavigation, die Tabellenansichten, den Wechsel des Bildschirmformats mit geöffneter Ortsangabe und die Erreichbarkeit der Upload-Schaltflächen.
