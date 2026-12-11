const jobSelect = document.getElementById("jobSelect");
const calculateButton = document.getElementById("calculateButton");
// Read ids from the address, if the customer came from the estimate page (US21)
const params = new URLSearchParams(window.location.search);
const estimateId = params.get("estimateId");
const jobTypeId = params.get("jobTypeId");

if (estimateId !== null) {
    document.getElementById("estimateNote").hidden = false;
}

// Get the job types from the backend and put them in the dropdown
fetch("http://localhost:8080/api/job-types")
    .then(function (response) {
        return response.json();
    })
    .then(function (jobTypes) {
        for (const jobType of jobTypes) {
            const option = document.createElement("option");
            option.value = jobType.id;
            option.textContent = jobType.title;
            jobSelect.appendChild(option);
        }
    })
    .catch(function (error) {
        console.log("Could not get job types: " + error);
    });

// When the button is clicked, go to the estimate page
calculateButton.addEventListener("click", function () {
    const selectedId = jobSelect.value;
    window.location.href = "estimate.html?jobTypeId=" + selectedId;
});

// The 12 services shown on the front page
const services = [
    { title: "Helrenovering", text: "Hele boligen, fra gulv til loft, som ét samlet projekt.", category: "whole-house", image: "images/house renovation.jpg"  },
    { title: "Tilbygning", text: "Sømløse udvidelser, der skaber ny plads og varig værdi.", category: "whole-house", image: "images/house extension.jpg" },
    { title: "Køkken & bad", text: "Skræddersyede køkkener og bad i høj finish med naturmaterialer.", category: "indoor", image: "images/kitchen-bath.jpg" },
    { title: "Tømrer & maler", text: "Gulve, vægge, døre og maling af vægge, lofter og træværk.", category: "indoor", image: "images/carpenter.jpg" },
    { title: "Indretning", text: "Rum, lys og materialer med tilknyttet indretningskonsulent.", category: "indoor", image: "images/interior.jpg" },
    { title: "El & VVS", text: "Installation, eltavler, ladestandere, varme og vand. Udføres af autoriserede installatører.", category: "technical", image: "images/electric-plumbing.jpg" },
    { title: "Energirenovering", text: "Varmepumper, isolering og nye vinduer, der sænker forbruget.", category: "technical", image: "images/energy.jpg" },
    { title: "Facade & tag", text: "Facade- og tagrenovering, der løfter udtryk, holdbarhed og indeklima.", category: "outdoor", image: "images/facade.jpg" },
    { title: "Anlæg & udearealer", text: "Terrasse, indkørsel, hegn, fliser og beplantning.", category: "outdoor", image: "images/outdoor.jpg" },
    { title: "Nedrivning", text: "Selektiv og sikker nedrivning med styr på sortering.", category: "special", image: "images/demolition.jpg" },
    { title: "Asbestsanering", text: "Sikker kortlægning og fjernelse efter gældende regler.", category: "special", image: "images/asbestos.jpg" },
    { title: "Forsikringsskader", text: "Vand, brand og storm. Vi taler direkte med dit forsikringsselskab.", category: "special", image: "images/insurance.jpg" }
];

const cardGrid = document.getElementById("cardGrid");
const filterButtons = document.querySelectorAll(".filter-button");

// Build the cards. If category is "all", show every service
function showCards(category) {
    let cardsHtml = "";

    for (const service of services) {
        if (category === "all" || service.category === category) {
            cardsHtml += `
                <a href="#contact" class="card" data-title="${service.title}">
                    <div class="card-image" style="background-image: url('${service.image}')"></div>
                    <div class="card-body">
                        <h3>${service.title}</h3>
                        <p>${service.text}</p>
                        <span class="card-link">Få et tilbud →</span>
                    </div>
                </a>
            `;
        }
    }

    cardGrid.innerHTML = cardsHtml;
}

//Clicking a filter button
for (const button of filterButtons){
    button.addEventListener("click", function () {
        for (const other of filterButtons) {
            other.classList.remove("active");
        }
        button.classList.add("active");
        showCards(button.dataset.category);
    });
}

// Show all cards when the page loads
showCards("all");

const beforeAfterImage = document.getElementById("beforeAfterImage");
const beforeButton = document.getElementById("beforeButton");
const afterButton = document.getElementById("afterButton");

beforeButton.addEventListener("click", function () {
    beforeAfterImage.textContent = "Før: facaden som den ser ud i dag";
    beforeButton.classList.add("active");
    afterButton.classList.remove("active");
});

afterButton.addEventListener("click", function () {
    beforeAfterImage.textContent = "Efter: facaden med ny farve";
    afterButton.classList.add("active");
    beforeButton.classList.remove("active");
});

const contactForm = document.getElementById("contactForm");
const formMessage = document.getElementById("formMessage");
const imagesInput = document.getElementById("images");
const imagesMessage = document.getElementById("imagesMessage");

const MAX_IMAGES = 5;
const MAX_IMAGE_SIZE = 10 * 1024 * 1024; // 10 MB

// Tjekker billederne, så kunden får besked med det samme
function checkImages() {
    imagesMessage.textContent = "";

    if (imagesInput.files.length > MAX_IMAGES) {
        imagesMessage.textContent = "Du kan højst vedhæfte " + MAX_IMAGES + " billeder.";
        return false;
    }

    for (const file of imagesInput.files) {
        if (file.size > MAX_IMAGE_SIZE) {
            imagesMessage.textContent = "Billedet " + file.name + " er for stort. Hvert billede må højst være 10 MB.";
            return false;
        }
    }
    return true;
}

imagesInput.addEventListener("change", checkImages);

function showSuccess(text) {
    formMessage.textContent = text;
    formMessage.className = "success";
    contactForm.reset();
}

// Sender billederne til den henvendelse, der lige er oprettet
function uploadImages(inquiryId) {
    const formData = new FormData();
    for (const file of imagesInput.files) {
        formData.append("files", file);
    }

    fetch("http://localhost:8080/api/inquiries/" + inquiryId + "/attachments", {
        method: "POST",
        body: formData
    })
        .then(function (response) {
            if (response.ok) {
                showSuccess("Tak! Vi har modtaget din forespørgsel og dine billeder og kontakter dig snart.");
            } else {
                // Backend sender fejlen som tekst, fx "Du kan højst vedhæfte 5 billeder."
                response.text().then(function (message) {
                    formMessage.textContent = "Din forespørgsel er sendt, men billederne kunne ikke vedhæftes. " + message;
                    formMessage.className = "error";
                });
            }
        })
        .catch(function (error) {
            formMessage.textContent = "Din forespørgsel er sendt, men billederne kunne ikke vedhæftes. Prøv igen senere.";
            formMessage.className = "error";
        });
}

contactForm.addEventListener("submit", function (event) {
    // Stop the browser from reloading the page
    event.preventDefault();

    if (!checkImages()) {
        return;
    }

    // Build the object the backend expects (see InquiryRequest)
    const inquiry = {
        name: document.getElementById("name").value,
        phoneNumber: document.getElementById("phone").value.replaceAll(" ", ""),
        email: document.getElementById("email").value,
        postalCode: document.getElementById("postalCode").value,
        description: document.getElementById("description").value,
        consent: document.getElementById("consent").checked,
        consent: document.getElementById("consent").checked,
        jobTypeId: jobTypeId === null ? null : Number(jobTypeId),
        estimateId: estimateId === null ? null : Number(estimateId)
    };

    fetch("http://localhost:8080/api/inquiries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(inquiry)
    })
        .then(function (response) {
            if (response.ok) {
                // Backend sender id'et på den nye henvendelse tilbage, så billederne kan kobles på
                response.json().then(function (savedInquiry) {
                    if (imagesInput.files.length > 0) {
                        uploadImages(savedInquiry.id);
                    } else {
                        showSuccess("Tak! Vi har modtaget din forespørgsel og kontakter dig snart.");
                    }
                });
            } else {
                // The backend sends the error as plain text, e.g. "Mangler navn"
                response.text().then(function (message) {
                    formMessage.textContent = message || "Estimatet findes ikke eller er allerede sendt som henvendelse.";
                    formMessage.className = "error";
                });
            }
        })
        .catch(function (error) {
            formMessage.textContent = "Kunne ikke kontakte serveren. Prøv igen senere.";
            formMessage.className = "error";
        });
});

// When a card is clicked, write the service in the contact form
cardGrid.addEventListener("click", function (event) {
    const card = event.target.closest(".card");
    if (card === null) return;
    document.getElementById("description").value = "Jeg er interesseret i: " + card.dataset.title;
});