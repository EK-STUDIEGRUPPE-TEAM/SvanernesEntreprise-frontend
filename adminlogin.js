// Backendens adresse
const BACKEND_URL = "http://localhost:8080";

const loginForm = document.getElementById("loginForm");
const loginButton = document.getElementById("loginButton");
const loginMessage = document.getElementById("loginMessage");

// Er man allerede logget ind, går man direkte til admin-siden
if (sessionStorage.getItem("adminAuth")) {
    window.location.href = "admin.html";
}

loginForm.addEventListener("submit", async function (event) {
    event.preventDefault();
    loginMessage.textContent = "";

    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPassword").value;

    if (!email || !password) {
        loginMessage.textContent = "Udfyld både email og password.";
        return;
    }

    // Backenden bruger HTTP Basic: "email:password" base64-kodet i Authorization-headeren.
    // btoa kan ikke klare æ/ø/å direkte, så teksten laves om til UTF-8 først.
    const auth = "Basic " + btoa(String.fromCharCode(...new TextEncoder().encode(email + ":" + password)));

    loginButton.disabled = true;

    try {
        // Login-tjek: henvendelser må både ADMIN og MEDARBEJDER se
        const loginResponse = await fetchWithAuth("/api/admin/inquiries", auth);

        if (loginResponse.status === 401) {
            loginMessage.textContent = "Forkert email eller password.";
            return;
        }
        if (!loginResponse.ok) {
            throw new Error("HTTP " + loginResponse.status);
        }

        // Rolle-tjek: kun ADMIN må se brugerlisten, MEDARBEJDER får 403.
        // Backendens 403 har ingen CORS-header, så for en medarbejder fejler fetch helt.
        // Login er allerede godkendt ovenfor, så en fejl her betyder MEDARBEJDER.
        let role = "MEDARBEJDER";
        try {
            const usersResponse = await fetchWithAuth("/api/admin/users", auth);
            if (usersResponse.ok) {
                role = "ADMIN";
            }
        } catch (error) {
            // Forventet for medarbejdere
        }

        // sessionStorage slettes, når fanen lukkes
        sessionStorage.setItem("adminAuth", auth);
        sessionStorage.setItem("adminEmail", email);
        sessionStorage.setItem("adminRole", role);

        window.location.href = "admin.html";
    } catch (error) {
        console.error(error);
        loginMessage.textContent = "Kunne ikke logge ind lige nu. Prøv igen senere.";
    } finally {
        loginButton.disabled = false;
    }
});

function fetchWithAuth(path, auth) {
    return fetch(BACKEND_URL + path, {
        headers: {
            "Authorization": auth,
            // Får Spring til at svare 401 uden browserens egen login-popup
            "X-Requested-With": "XMLHttpRequest"
        }
    });
}
