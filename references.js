// Backendens adresse. Billedstier fra databasen (fx /images/...) hentes også herfra
const BACKEND_URL = "http://localhost:8080";
const API_URL = BACKEND_URL + "/api/references";

const grid = document.getElementById("referenceGrid");
const filters = document.getElementById("referenceFilters");
const message = document.getElementById("referenceMessage");

let allReferences = [];

async function loadReferences() {
    try {
        const response = await fetch(API_URL);
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        allReferences = await response.json();
        buildFilters(allReferences);
        renderReferences(allReferences);
    } catch (error) {
        console.error(error);
        message.textContent = "Referencerne kunne ikke hentes lige nu. Prøv igen senere.";
    }
}

// F4: én knap pr. opgavetype, der findes i data (ingen dubletter)
function buildFilters(references) {
    const jobTypes = new Map();
    references.forEach(r => jobTypes.set(r.jobTypeId, r.jobTypeTitle));

    jobTypes.forEach((title, id) => {
        const button = document.createElement("button");
        button.className = "filter-button";
        button.dataset.jobType = id;
        button.textContent = title;
        filters.appendChild(button);
    });

    filters.addEventListener("click", event => {
        const button = event.target.closest(".filter-button");
        if (!button) return;

        filters.querySelectorAll(".filter-button").forEach(b => b.classList.remove("active"));
        button.classList.add("active");

        const selected = button.dataset.jobType;
        const visible = selected === "all"
            ? allReferences
            : allReferences.filter(r => String(r.jobTypeId) === selected);
        renderReferences(visible);
    });
}

// F1: kort med forsidebillede og titel
function renderReferences(references) {
    grid.innerHTML = "";
    message.textContent = references.length === 0 ? "Der er ingen referencer at vise endnu." : "";

    references.forEach(reference => {
        const card = document.createElement("a");
        card.className = "card";
        card.href = "reference.html?id=" + reference.id;

        const image = document.createElement("div");
        image.className = "card-image";
        // Forsidebilledet er det første billede (laveste sortOrder)
        const cover = reference.images && reference.images[0];
        if (cover) {
            image.style.backgroundImage = `url("${BACKEND_URL}${cover.filePath}")`;
            image.style.backgroundSize = "cover";
            image.style.backgroundPosition = "center";
        }

        const body = document.createElement("div");
        body.className = "card-body";

        const meta = document.createElement("p");
        meta.className = "eyebrow dark";
        meta.textContent = `${reference.jobTypeTitle} · ${reference.city} · ${reference.year}`;

        const title = document.createElement("h3");
        title.textContent = reference.title;

        body.append(meta, title);
        card.append(image, body);
        grid.appendChild(card);
    });
}

loadReferences();
