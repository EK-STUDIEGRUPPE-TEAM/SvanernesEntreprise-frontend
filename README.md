# Svanernes Entreprise – Frontend

Frontend til den nye hjemmeside for **Svanernes Entreprise**, et entreprisefirma inden for tømrer-, murer-, maler-, el- og VVS-arbejde. Projektet er lavet som eksamensprojekt på EK i samarbejde med firmaet.

På hjemmesiden kan kunden se firmaets ydelser og referencer, få et **vejledende prisestimat** via en chatbot og sende en henvendelse med billeder. Medarbejderne har et admin-panel, hvor de kan følge henvendelser og vedligeholde referencer.

Siden er lavet i ren HTML, CSS og JavaScript uden frameworks eller build-step. Al data hentes fra backenden: [SvanernesEntreprise-backend](https://github.com/EK-STUDIEGRUPPE-TEAM/SvanernesEntreprise-backend).

## Kom i gang

1. Start backenden, så den kører på `http://localhost:8080` (se backendens README).
2. Åbn frontenden i en browser, fx med **Live Server** i VS Code eller den indbyggede server i IntelliJ. Start på `index.html`.

Backendens adresse er sat til `http://localhost:8080` i JavaScript-filerne. Skal backenden køre et andet sted, skal adressen rettes der.

## Sider

| Side | JavaScript | Indhold |
|---|---|---|
| `index.html` | `script.js`, `home-references.js` | Forside med ydelser, filtre, udvalgte referencer, arbejdsproces og kontaktformular. Herfra vælges en opgavetype til prisestimatet |
| `estimate.html` | `estimate.js` | Prisestimat med guidede spørgsmål og chatbot |
| `references.html` | `references.js` | Oversigt over referencer (tidligere projekter) |
| `reference.html` | `reference.js` | En reference med før- og efterbilleder (`reference.html?id=...`) |
| `adminlogin.html` | `adminlogin.js` | Login for medarbejdere |
| `admin.html` | `admin.js` | Admin-panel |

Fælles styling ligger i `style.css`, og billeder til ydelserne ligger i `images/`.

## Sådan virker prisestimatet

1. Kunden vælger en opgavetype på forsiden og sendes til `estimate.html?jobTypeId=...`.
2. Siden henter opgavetypen og dens guidede spørgsmål fra backenden.
3. Når kunden klikker "Beregn pris", sendes beskrivelsen til chatbotten (`/api/inquiries/clarify`). Mangler der oplysninger, vises opfølgende spørgsmål, og falder opgaven uden for, hvad firmaet laver, får kunden besked om det.
4. Når der ikke er flere spørgsmål, beregnes estimatet (`/api/estimates`). Kunden ser et prisinterval, antal timer, forventede arbejdsdage og lønnen fordelt på faggrupper.
5. Kræver opgaven besigtigelse (fx el og VVS), vises en besked om det i stedet for en pris.
6. Kunden kan sende estimatet videre til firmaet via kontaktformularen på forsiden.

## Kontaktformularen

Kunden udfylder navn, telefon, email, beskrivelse og giver samtykke. Der kan vedhæftes op til 5 billeder på højst 10 MB hver. Billederne tjekkes i browseren, før de sendes, og uploades til henvendelsen, efter den er oprettet.

## Admin-panelet

Medarbejdere logger ind på `adminlogin.html` med email og password. Login gemmes i `sessionStorage` og slettes, når fanen lukkes. Admin-panelet har faner til:

- **Henvendelser:** se alle henvendelser og skift status direkte i listen.
- **Referencer:** opret, ret og slet referencer.
- **Brugere:** opret nye brugere. Fanen vises kun for rollen `ADMIN`, og backenden afviser også andre.

Tekst fra kunder indsættes med `textContent` og ikke `innerHTML`, så den ikke kan indeholde HTML eller scripts.

## Projektstruktur

```
├── index.html, script.js, home-references.js   Forside og kontaktformular
├── estimate.html, estimate.js                  Prisestimat og chatbot
├── references.html, references.js              Referenceoversigt
├── reference.html, reference.js                Enkelt reference
├── adminlogin.html, adminlogin.js              Login
├── admin.html, admin.js                        Admin-panel
├── style.css                                   Styling
└── images/                                     Billeder til ydelserne
```
