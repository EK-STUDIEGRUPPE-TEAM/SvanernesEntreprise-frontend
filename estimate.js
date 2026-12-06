const jobTitle = document.getElementById("jobTitle");
const questionsDiv = document.getElementById("questions");
const estimateForm = document.getElementById("estimateForm");
const estimateError = document.getElementById("estimateError");
const resultBox = document.getElementById("resultBox");
const price = document.getElementById("price");
const workingDays = document.getElementById("workingDays");
const resultMessage = document.getElementById("resultMessage");
const inquiryLink = document.getElementById("inquiryLink");

// Read jobTypeId from the address, e.g. estimate.html?jobTypeId=1
const params = new URLSearchParams(window.location.search);
const jobTypeId = params.get("jobTypeId");

// Get the job type and show its title and guided questions
fetch("http://localhost:8080/api/job-types/" + jobTypeId)
    .then(function (response) {
        if (!response.ok) {
            jobTitle.textContent = "Opgaven blev ikke fundet";
            return;
        }
        return response.json().then(function (jobType) {
            jobTitle.textContent = jobType.title;

            for (const question of jobType.questions) {
                const label = document.createElement("label");
                label.textContent = question;

                const input = document.createElement("input");
                input.type = "text";
                input.className = "answer";
                input.dataset.question = question;

                questionsDiv.appendChild(label);
                questionsDiv.appendChild(input);
            }
        });
    })
    .catch(function (error) {
        jobTitle.textContent = "Kunne ikke kontakte serveren";
    });

// When the customer clicks "Beregn pris"
estimateForm.addEventListener("submit", function (event) {
    event.preventDefault();
    estimateError.textContent = "";
    resultBox.hidden = true;

    const quantity = Number(document.getElementById("quantity").value);
    if (quantity <= 0) {
        estimateError.textContent = "Skriv en mængde større end 0.";
        return;
    }

    // Collect the answers to the guided questions
    const answers = [];
    for (const input of document.querySelectorAll(".answer")) {
        if (input.value !== "") {
            answers.push({ question: input.dataset.question, answer: input.value });
        }
    }

    const request = {
        jobTypeId: Number(jobTypeId),
        quantity: quantity,
        answers: answers
    };

    fetch("http://localhost:8080/api/estimates", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(request)
    })
        .then(function (response) {
            if (!response.ok) {
                estimateError.textContent = "Noget gik galt. Tjek dine oplysninger og prøv igen.";
                return;
            }
            return response.json().then(showResult);
        })
        .catch(function (error) {
            estimateError.textContent = "Kunne ikke kontakte serveren. Prøv igen senere.";
        });
});

// Show the estimate (US24, US19) or the inspection message (US20)
function showResult(estimate) {
    resultBox.hidden = false;

    if (estimate.needsInspection) {
        price.textContent = "";
        workingDays.textContent = "";
        resultMessage.textContent = estimate.message;
    } else {
        price.textContent = estimate.priceMin.toLocaleString("da-DK") + " - "
            + estimate.priceMax.toLocaleString("da-DK") + " kr.";
        workingDays.textContent = "Forventet tid: ca. " + estimate.workingDays + " arbejdsdage";
        resultMessage.textContent = "Prisen er vejledende. Vi aftaler altid en besigtigelse før et endeligt tilbud.";
    }

    // Send the estimate id and job type id with the customer to the contact form (US21)
    let link = "index.html?jobTypeId=" + jobTypeId;
    if (estimate.estimateId != null) {
        link = link + "&estimateId=" + estimate.estimateId;
    }
    inquiryLink.href = link + "#contact";
}
