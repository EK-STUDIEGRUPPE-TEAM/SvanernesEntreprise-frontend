// Backendens adresse
const BACKEND_URL = "http://localhost:8080";

// Login-oplysninger gemt af adminlogin.js
const auth = sessionStorage.getItem("adminAuth");
const role = sessionStorage.getItem("adminRole");

// Ikke logget ind: tilbage til login
if (!auth) {
    window.location.href = "adminlogin.html";
}

const STATUS_LABELS = {
    NEW: "Ny",
    IN_PROGRESS: "I gang",
    CLOSED: "Lukket"
};

// ---------- FÆLLES ----------

// fetch med login. Ved 401 (fx forkert eller udløbet login) sendes man til login-siden
async function adminFetch(path, options = {}) {
    const headers = {
        "Authorization": auth,
        // Får Spring til at svare 401 uden browserens egen login-popup
        "X-Requested-With": "XMLHttpRequest"
    };
    if (options.body) {
        headers["Content-Type"] = "application/json";
    }

    const response = await fetch(BACKEND_URL + path, { ...options, headers });

    if (response.status === 401) {
        logout();
        throw new Error("Ikke logget ind");
    }
    return response;
}

// Backenden sender fejlbeskeder som almindelig tekst (se GlobalExceptionHandler)
async function errorText(response) {
    const text = await response.text();
    return text || "Noget gik galt (HTTP " + response.status + ").";
}

function logout() {
    sessionStorage.removeItem("adminAuth");
    sessionStorage.removeItem("adminEmail");
    sessionStorage.removeItem("adminRole");
    window.location.href = "adminlogin.html";
}

// Laver en tabelcelle. textContent i stedet for innerHTML, så tekst fra kunder ikke kan indeholde HTML/scripts
function cell(text) {
    const td = document.createElement("td");
    td.textContent = text ?? "";
    return td;
}

function formatDate(isoString) {
    if (!isoString) return "";
    return new Date(isoString).toLocaleString("da-DK", { dateStyle: "short", timeStyle: "short" });
}

function showMessage(element, text, type) {
    element.textContent = text;
    element.className = type || "";
}

document.getElementById("logoutButton").addEventListener("click", logout);
document.getElementById("currentUser").textContent =
    sessionStorage.getItem("adminEmail") + " (" + (role === "ADMIN" ? "Admin" : "Medarbejder") + ")";

// ---------- FANER ----------

const tabButtons = document.querySelectorAll(".admin-tabs .filter-button");

// Kun ADMIN kan se fanen Brugere. Backenden afviser også andre (403), så det er ikke kun skjult
if (role === "ADMIN") {
    document.getElementById("usersTabButton").hidden = false;
}

tabButtons.forEach(button => {
    button.addEventListener("click", () => showTab(button.dataset.tab));
});

function showTab(tab) {
    tabButtons.forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
    document.querySelectorAll(".admin-tab").forEach(section => {
        section.hidden = section.id !== tab + "Tab";
    });
}

// ---------- HENVENDELSER ----------

const inquiryTableBody = document.getElementById("inquiryTableBody");
const inquiryMessage = document.getElementById("inquiryMessage");
const inquiryStatusFilter = document.getElementById("inquiryStatusFilter");
let allInquiries = [];

async function loadInquiries() {
    try {
        const response = await adminFetch("/api/admin/inquiries");
        if (!response.ok) throw new Error("HTTP " + response.status);

        allInquiries = await response.json();
        // Nyeste først
        allInquiries.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        renderInquiries();
    } catch (error) {
        console.error(error);
        showMessage(inquiryMessage, "Henvendelserne kunne ikke hentes lige nu.", "error");
    }
}

function renderInquiries() {
    const filter = inquiryStatusFilter.value;
    const inquiries = allInquiries.filter(i => filter === "all" || i.inquiryStatus === filter);

    inquiryTableBody.replaceChildren();
    showMessage(inquiryMessage, inquiries.length === 0 ? "Ingen henvendelser at vise." : "");

    inquiries.forEach(inquiry => {
        const row = document.createElement("tr");

        // Kontaktoplysninger samlet i én celle
        const customer = cell(inquiry.name);
        customer.appendChild(document.createElement("br"));
        const mail = document.createElement("a");
        mail.href = "mailto:" + inquiry.email;
        mail.textContent = inquiry.email;
        customer.appendChild(mail);
        customer.appendChild(document.createElement("br"));
        customer.appendChild(document.createTextNode("Tlf. " + inquiry.phoneNumber + " · " + inquiry.postalCode));

        const description = cell(inquiry.description);
        description.className = "description-cell";

        row.append(
            cell(formatDate(inquiry.createdAt)),
            customer,
            cell(inquiry.jobTypeTitle || "Andet"),
            description,
            statusCell(inquiry)
        );
        inquiryTableBody.appendChild(row);
    });
}

// Dropdown, der ændrer status med det samme
function statusCell(inquiry) {
    const td = document.createElement("td");
    const select = document.createElement("select");
    select.setAttribute("aria-label", "Status for henvendelse fra " + inquiry.name);

    Object.entries(STATUS_LABELS).forEach(([value, label]) => {
        select.appendChild(new Option(label, value, false, value === inquiry.inquiryStatus));
    });

    select.addEventListener("change", async () => {
        const oldStatus = inquiry.inquiryStatus;
        select.disabled = true;
        try {
            const response = await adminFetch("/api/admin/inquiries/" + inquiry.id + "/status", {
                method: "PUT",
                body: JSON.stringify({ inquiryStatus: select.value })
            });
            if (!response.ok) throw new Error(await errorText(response));

            inquiry.inquiryStatus = select.value;
            showMessage(inquiryMessage, "Status opdateret for " + inquiry.name + ".", "success");
        } catch (error) {
            console.error(error);
            select.value = oldStatus;
            showMessage(inquiryMessage, "Status kunne ikke ændres: " + error.message, "error");
        } finally {
            select.disabled = false;
        }
    });

    td.appendChild(select);
    return td;
}

inquiryStatusFilter.addEventListener("change", renderInquiries);

// ---------- REFERENCER ----------

const referenceTableBody = document.getElementById("referenceTableBody");
const referenceMessage = document.getElementById("referenceMessage");
const referenceForm = document.getElementById("referenceForm");
const referenceFormMessage = document.getElementById("referenceFormMessage");
const referenceJobType = document.getElementById("referenceJobType");
let allReferences = [];

async function loadReferences() {
    try {
        // Opgavetyperne til dropdown'en hentes fra det åbne endpoint
        const [referencesResponse, jobTypesResponse] = await Promise.all([
            adminFetch("/api/admin/references"),
            fetch(BACKEND_URL + "/api/job-types")
        ]);
        if (!referencesResponse.ok) throw new Error("HTTP " + referencesResponse.status);
        if (!jobTypesResponse.ok) throw new Error("HTTP " + jobTypesResponse.status);

        allReferences = await referencesResponse.json();
        const jobTypes = await jobTypesResponse.json();

        referenceJobType.replaceChildren(...jobTypes.map(jobType => new Option(jobType.title, jobType.id)));
        renderReferences();
    } catch (error) {
        console.error(error);
        showMessage(referenceMessage, "Referencerne kunne ikke hentes lige nu.", "error");
    }
}

function renderReferences() {
    referenceTableBody.replaceChildren();
    showMessage(referenceMessage, allReferences.length === 0 ? "Der er ingen referencer endnu." : "");

    allReferences.forEach(reference => {
        const row = document.createElement("tr");

        const actions = document.createElement("td");
        actions.className = "actions-cell";

        const editButton = document.createElement("button");
        editButton.type = "button";
        editButton.className = "link-button";
        editButton.textContent = "Rediger";
        editButton.addEventListener("click", () => openReferenceForm(reference));

        const deleteButton = document.createElement("button");
        deleteButton.type = "button";
        deleteButton.className = "link-button danger";
        deleteButton.textContent = "Slet";
        deleteButton.addEventListener("click", () => deleteReference(reference));

        actions.append(editButton, deleteButton);

        row.append(
            cell(reference.title),
            cell(reference.jobTypeTitle),
            cell(reference.city),
            cell(reference.year),
            cell(reference.visible ? "Ja" : "Nej"),
            actions
        );
        referenceTableBody.appendChild(row);
    });
}

// Uden reference = opret ny. Med reference = rediger den
function openReferenceForm(reference) {
    referenceForm.hidden = false;
    showMessage(referenceFormMessage, "", "error");

    document.getElementById("referenceFormTitle").textContent = reference ? "Rediger reference" : "Ny reference";
    document.getElementById("referenceId").value = reference ? reference.id : "";
    document.getElementById("referenceTitle").value = reference ? reference.title : "";
    document.getElementById("referenceDescription").value = reference ? (reference.description || "") : "";
    document.getElementById("referenceCity").value = reference ? reference.city : "";
    document.getElementById("referenceYear").value = reference ? reference.year : new Date().getFullYear();
    document.getElementById("referenceVisible").checked = reference ? reference.visible : true;
    if (reference) {
        referenceJobType.value = reference.jobTypeId;
    }

    referenceForm.scrollIntoView({ behavior: "smooth", block: "start" });
    document.getElementById("referenceTitle").focus();
}

function closeReferenceForm() {
    referenceForm.reset();
    referenceForm.hidden = true;
}

document.getElementById("newReferenceButton").addEventListener("click", () => openReferenceForm(null));
document.getElementById("cancelReferenceButton").addEventListener("click", closeReferenceForm);

referenceForm.addEventListener("submit", async event => {
    event.preventDefault();

    const id = document.getElementById("referenceId").value;
    // Samme felter som ReferenceRequest i backenden
    const request = {
        title: document.getElementById("referenceTitle").value.trim(),
        description: document.getElementById("referenceDescription").value.trim(),
        city: document.getElementById("referenceCity").value.trim(),
        year: Number(document.getElementById("referenceYear").value),
        jobTypeId: Number(referenceJobType.value),
        visible: document.getElementById("referenceVisible").checked
    };

    try {
        // Tomt id = ny reference (POST), ellers ret den eksisterende (PUT)
        const response = await adminFetch(
            id ? "/api/admin/references/" + id : "/api/admin/references",
            { method: id ? "PUT" : "POST", body: JSON.stringify(request) }
        );
        // Valideringsfejl som "Titel skal udfyldes" kommer fra backenden
        if (!response.ok) throw new Error(await errorText(response));

        const saved = await response.json();
        if (id) {
            allReferences = allReferences.map(r => r.id === saved.id ? saved : r);
        } else {
            allReferences.push(saved);
        }

        closeReferenceForm();
        renderReferences();
        showMessage(referenceMessage, "Referencen \"" + saved.title + "\" er gemt.", "success");
    } catch (error) {
        console.error(error);
        showMessage(referenceFormMessage, error.message, "error");
    }
});

async function deleteReference(reference) {
    if (!confirm("Vil du slette referencen \"" + reference.title + "\"? Billederne slettes også, og det kan ikke fortrydes.")) {
        return;
    }

    try {
        const response = await adminFetch("/api/admin/references/" + reference.id, { method: "DELETE" });
        // 204 = slettet. Der er ingen body, så vi kalder ikke response.json()
        if (!response.ok) throw new Error(await errorText(response));

        allReferences = allReferences.filter(r => r.id !== reference.id);
        renderReferences();
        showMessage(referenceMessage, "Referencen \"" + reference.title + "\" er slettet.", "success");
    } catch (error) {
        console.error(error);
        showMessage(referenceMessage, "Referencen kunne ikke slettes: " + error.message, "error");
    }
}

// ---------- BRUGERE (kun ADMIN) ----------

const userTableBody = document.getElementById("userTableBody");
const userMessage = document.getElementById("userMessage");
const userForm = document.getElementById("userForm");
const userFormMessage = document.getElementById("userFormMessage");

const ROLE_LABELS = {
    ADMIN: "Admin",
    MEDARBEJDER: "Medarbejder"
};

async function loadUsers() {
    try {
        const response = await adminFetch("/api/admin/users");
        // 403 = man er logget ind, men ikke som ADMIN
        if (response.status === 403) {
            showMessage(userMessage, "Kun administratorer kan se brugere.", "error");
            return;
        }
        if (!response.ok) throw new Error("HTTP " + response.status);

        renderUsers(await response.json());
    } catch (error) {
        console.error(error);
        showMessage(userMessage, "Brugerne kunne ikke hentes lige nu.", "error");
    }
}

function renderUsers(users) {
    userTableBody.replaceChildren();
    showMessage(userMessage, users.length === 0 ? "Der er ingen brugere endnu." : "");

    // Sorteret efter email, så listen er nem at finde rundt i
    users.sort((a, b) => a.email.localeCompare(b.email));

    users.forEach(user => {
        const row = document.createElement("tr");
        row.append(
            cell(user.email),
            cell(ROLE_LABELS[user.role] || user.role)
        );
        userTableBody.appendChild(row);
    });
}

userForm.addEventListener("submit", async event => {
    event.preventDefault();

    // Samme felter som AdminUserRequest i backenden
    const request = {
        email: document.getElementById("userEmail").value.trim(),
        password: document.getElementById("userPassword").value,
        role: document.getElementById("userRole").value
    };

    const submitButton = userForm.querySelector("button[type=submit]");
    submitButton.disabled = true;

    try {
        const response = await adminFetch("/api/admin/users", {
            method: "POST",
            body: JSON.stringify(request)
        });
        // 400 = valideringsfejl (fx "Password skal være mindst 8 tegn")
        // 409 = "Der findes allerede en bruger med denne email."
        if (!response.ok) throw new Error(await errorText(response));

        const created = await response.json();
        userForm.reset();
        showMessage(userFormMessage,
            created.email + " er oprettet som " + (ROLE_LABELS[created.role] || created.role).toLowerCase() + ".",
            "success");
        loadUsers();
    } catch (error) {
        console.error(error);
        showMessage(userFormMessage, error.message, "error");
    } finally {
        submitButton.disabled = false;
    }
});

// Start
loadInquiries();
loadReferences();
// Kun ADMIN må hente brugere. Andre ville bare få 403
if (role === "ADMIN") {
    loadUsers();
}
