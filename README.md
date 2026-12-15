# Svanernes Entreprise – Frontend

Frontend til den nye hjemmeside for Svanernes Entreprise. Lavet som eksamensprojekt på EK i samarbejde med firmaet.

Backend: [SvanernesEntreprise-backend](https://github.com/EK-STUDIEGRUPPE-TEAM/SvanernesEntreprise-backend)

## Teknologi

HTML, CSS og JavaScript. Ingen frameworks.

## Kør projektet

1. Start backenden på `http://localhost:8080`.
2. Åbn `index.html` med fx Live Server i VS Code.

## Hvad er lavet

- **Forside** med ydelser, filtre, referencer og kontaktformular med billedupload
- **Prisestimat** (`estimate.html`): kunden vælger en opgavetype, svarer på spørgsmål og får et vejledende prisinterval, som kan sendes med en henvendelse
- **Referencer** (`references.html`, `reference.html`) med før- og efterbilleder
- **Admin** (`adminlogin.html`, `admin.html`): login, henvendelser med status, redigering af referencer og oprettelse af brugere

## Struktur

Hver side har sin egen HTML- og JavaScript-fil. Fælles styling ligger i `style.css`, og billeder ligger i `images/`.
