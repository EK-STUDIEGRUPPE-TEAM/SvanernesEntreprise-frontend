// Forsiden: de nyeste referencer + en rigtig før/efter-reference
const HOME_BACKEND_URL = "http://localhost:8080";
const HOME_API_URL = HOME_BACKEND_URL + "/api/references";
const HOME_REFERENCE_COUNT = 3;

// Virker uanset om feltet hedder filePath eller filepath i ImageResponse
function imageUrl(image) {
    return HOME_BACKEND_URL + (image.filePath ?? image.filepath);
}

async function loadHomeReferences() {
    const message = document.getElementById("homeReferenceMessage");
    try {
        const response = await fetch(HOME_API_URL);
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        // Listen kommer sorteret med nyeste år først fra backenden
        const references = await response.json();
        renderHomeReferences(references.slice(0, HOME_REFERENCE_COUNT));
        setupBeforeAfter(references);
    } catch (error) {
        console.error(error);
        message.textContent = "Referencerne kunne ikke hentes lige nu.";
    }
}

function renderHomeReferences(references) {
    const grid = document.getElementById("homeReferenceGrid");
    grid.innerHTML = "";

    references.forEach(reference => {
        const card = document.createElement("a");
        card.className = "card";
        card.href = "reference.html?id=" + reference.id;

        const image = document.createElement("div");
        image.className = "card-image";
        const cover = reference.images && reference.images[0];
        if (cover) {
            image.style.backgroundImage = `url("${imageUrl(cover)}")`;
            image.style.backgroundSize = "cover";
            image.style.backgroundPosition = "center";
        }

        const body = document.createElement("div");
        body.className = "card-body";

        const meta = document.createElement("p");
        meta.className = "eyebrow dark";
        meta.textContent = `${reference.jobTypeTitle} · ${reference.city}`;

        const title = document.createElement("h3");
        title.textContent = reference.title;

        body.append(meta, title);
        card.append(image, body);
        grid.appendChild(card);
    });
}

// Finder den første reference, der har både et før- og et efter-billede
function setupBeforeAfter(references) {
    const reference = references.find(r =>
        r.images.some(i => i.imageType === "BEFORE") &&
        r.images.some(i => i.imageType === "AFTER"));
    if (!reference) return; // ingen egnet reference: behold teksten fra HTML

    const before = reference.images.find(i => i.imageType === "BEFORE");
    const after = reference.images.find(i => i.imageType === "AFTER");

    const box = document.getElementById("beforeAfterImage");
    const beforeButton = document.getElementById("beforeButton");
    const afterButton = document.getElementById("afterButton");

    const caption = document.getElementById("beforeAfterCaption");
    const link = document.createElement("a");
    link.href = "reference.html?id=" + reference.id;
    link.textContent = `Se hele referencen: ${reference.title}, ${reference.city} →`;
    link.style.color = "inherit";
    caption.appendChild(link);

    function show(image, activeButton, inactiveButton) {
        box.textContent = "";
        box.style.backgroundImage = `url("${imageUrl(image)}")`;
        box.style.backgroundSize = "cover";
        box.style.backgroundPosition = "center";
        activeButton.classList.add("active");
        inactiveButton.classList.remove("active");
    }

    // Disse lyttere registreres efter script.js og kører derfor sidst
    beforeButton.addEventListener("click", () => show(before, beforeButton, afterButton));
    afterButton.addEventListener("click", () => show(after, afterButton, beforeButton));

    show(before, beforeButton, afterButton);
}

loadHomeReferences();
