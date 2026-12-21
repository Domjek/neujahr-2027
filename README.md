# Firmenname – Interaktive 3D-Neujahrskarte 2027

Die maßgeschneiderte Firmen-Edition für **Gemüseverarbeitung Firmenname („Wir bringen Frische in Form“)** – als performante Single-Page-Web-App ohne Frameworks (HTML5, CSS3 & Vanilla JS).

## Highlights der Firmenname-Edition
- **Individuelles Firmenname-Motiv:** Die bekannte 3D-Gemüse-Crew im Smaragdgrün-/Karmesinrot-/Champagnergold-Look unter einem leuchtenden **Herz-Feuerwerk** (Hommage an das Firmenname-Gemüseherz).
- **Markenwelt & Qualitätssiegel:** Smaragd-Nachtblau-Palette mit dezenter Rot–Gold–Grün-Akzentlinie, geprägtem `100 % FRISCHE 2027`-Siegel und holografischem Folieneffekt.
- **Herz-Feuerwerk am Himmel:** Zusätzlich zu `Chrysantheme`, `Weide`, `Ring` und `Stern` zündet die Engine ein parametrisches **Herz-Feuerwerk** in Rubinrot und Champagner-Gold (beim Öffnen, Umdrehen, Anstoßen, über den Herz-Button oben rechts und bei jedem 3. Himmel-Klick).
- **„Auf ein frisches 2027 anstoßen“:** Löst eine Champagner-Fontäne, Feuerwerks-Salve und 6 augenzwinkernde Firmenname-Glückswünsche aus.
- **Live-Silvester-Countdown, optionaler Sound, Wunderkerzen-Spur & `?name=`-Personalisierung:** Vollständig XSS-sicher und barrierefrei (`prefers-reduced-motion`).

## Anpassung
- **Texte, Glückswünsche & Effekte:** Zentral in `CARD_CONFIG` in `script.js`.
- **Markenfarben & Timing:** CSS Custom Properties im `:root`-Block in `style.css`.

## Später auf GitHub Pages veröffentlichen
1. Neues GitHub-Repository anlegen (z. B. `neujahr-2027-v2`).
2. Im Ordner `c:\Projects\neujahr-2027-v2`:
   ```powershell
   git init
   git add .
   git commit -m "Add interactive Firmenname 2027 New Year card"
   git branch -M main
   git remote add origin https://github.com/<DEIN-USER>/neujahr-2027-v2.git
   git push -u origin main
   ```
3. In GitHub unter **Settings → Pages** → **Deploy from a branch** → Branch `main` / `/ (root)` speichern.
