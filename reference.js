// Samme backend-adresse som i references.js
const BACKEND_URL = "http://localhost:8080";
const API_URL = BACKEND_URL + "/api/references";

const message = document.getElementById("referenceMessage");
const content = document.getElementById("referenceContent");

// Alle billeder i galleriets rækkefølge. Bruges af lightboxen til at bladre
let galleryImages = [];
let currentIndex = 0;

async function loadReference() {
    // Hent id fra adressen, fx reference.html?id=3
    const id = new URLSearchParams(window.location.search).get("id");
    if (!id) {
        message.textContent = "Der er ikke valgt nogen reference.";
        return;
    }

    try {
        const response = await fetch(`${API_URL}/${encodeURIComponent(id)}`);
        if (response.status === 404) {
            message.textContent = "Referencen findes ikke.";
            return;
        }
        if (!response.ok) {
            throw new Error("HTTP " + response.status);
        }
        const reference = await response.json();
        renderReference(reference);
    } catch (error) {
        console.error(error);
        message.textContent = "Referencen kunne ikke hentes lige nu. Prøv igen senere.";
    }
}

function renderReference(reference) {
    document.title = `${reference.title} · Svanernes Entreprise`;

    document.getElementById("referenceJobType").textContent = reference.jobTypeTitle;
    document.getElementById("referenceTitle").textContent = reference.title;
    document.getElementById("referenceCity").textContent = reference.city;
    document.getElementById("referenceYear").textContent = reference.year;
    document.getElementById("referenceDescription").textContent = reference.description;

    // Billederne kommer allerede sorteret efter sortOrder fra backenden (@OrderBy)
    const images = reference.images || [];
    galleryImages = images;

    renderBeforeAfter(images);
    renderGallery(images);

    // F7: send opgavetypen med, så den kan forudfyldes på forsiden
    document.getElementById("estimateLink").href = `index.html?jobTypeId=${reference.jobTypeId}`;
    document.getElementById("contactLink").href = `index.html?jobTypeId=${reference.jobTypeId}#contact`;

    content.hidden = false;
}

// F5: sæt 1. før-billede sammen med 1. efter-billede, 2. med 2. osv.
function renderBeforeAfter(images) {
    const befores = images.filter(i => i.imageType === "BEFORE");
    const afters = images.filter(i => i.imageType === "AFTER");
    const pairCount = Math.min(befores.length, afters.length);
    if (pairCount === 0) return;

    const container = document.getElementById("beforeAfterPairs");
    for (let i = 0; i < pairCount; i++) {
        const pair = document.createElement("div");
        pair.className = "before-after-pair";
        pair.append(
            createFigure("Før", befores[i]),
            createFigure("Efter", afters[i])
        );
        container.appendChild(pair);
    }
    document.getElementById("beforeAfterSection").hidden = false;
}

function createFigure(label, image) {
    const figure = document.createElement("figure");
    const caption = document.createElement("figcaption");
    caption.textContent = label;
    figure.append(caption, createImageButton(image, label));
    return figure;
}

// F2: alle billeder i et galleri
function renderGallery(images) {
    if (images.length === 0) return;

    const gallery = document.getElementById("gallery");
    images.forEach(image => {
        gallery.appendChild(createImageButton(image, imageLabel(image)));
    });
    document.getElementById("gallerySection").hidden = false;
}

// Et klikbart billede, der åbner lightboxen på det rigtige billede
function createImageButton(image, altText) {
    const button = document.createElement("button");
    button.type = "button";

    const img = document.createElement("img");
    img.src = BACKEND_URL + image.filePath;
    img.alt = altText;
    img.loading = "lazy";

    button.appendChild(img);
    button.addEventListener("click", () => openLightbox(galleryImages.indexOf(image)));
    return button;
}

function imageLabel(image) {
    return image.imageType === "BEFORE" ? "Før" : "Efter";
}

// F3: lightbox med bladring
const lightbox = document.getElementById("lightbox");
const lightboxImage = document.getElementById("lightboxImage");
const lightboxCaption = document.getElementById("lightboxCaption");

function openLightbox(index) {
    currentIndex = index;
    showCurrentImage();
    lightbox.hidden = false;
}

function closeLightbox() {
    lightbox.hidden = true;
}

function showCurrentImage() {
    const image = galleryImages[currentIndex];
    lightboxImage.src = BACKEND_URL + image.filePath;
    lightboxImage.alt = imageLabel(image);
    lightboxCaption.textContent = `${imageLabel(image)} · ${currentIndex + 1} / ${galleryImages.length}`;
}

function showNext(step) {
    // % sørger for at man starter forfra efter sidste billede
    currentIndex = (currentIndex + step + galleryImages.length) % galleryImages.length;
    showCurrentImage();
}

document.getElementById("lightboxClose").addEventListener("click", closeLightbox);
document.getElementById("lightboxPrev").addEventListener("click", () => showNext(-1));
document.getElementById("lightboxNext").addEventListener("click", () => showNext(1));

// Klik på den mørke baggrund lukker også
lightbox.addEventListener("click", event => {
    if (event.target === lightbox) closeLightbox();
});

document.addEventListener("keydown", event => {
    if (lightbox.hidden) return;
    if (event.key === "Escape") closeLightbox();
    if (event.key === "ArrowRight") showNext(1);
    if (event.key === "ArrowLeft") showNext(-1);
});

loadReference();
