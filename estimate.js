const jobTitle = document.getElementById("jobTitle");
const questionsDiv = document.getElementById("questions");
const estimateForm = document.getElementById("estimateForm");
const estimateError = document.getElementById("estimateError");
const resultBox = document.getElementById("resultBox");
const price = document.getElementById("price");
const workingDays = document.getElementById("workingDays");
const resultMessage = document.getElementById("resultMessage");
const inquiryLink = document.getElementById("inquiryLink");
const workCostsSection = document.getElementById("workCostsSection");
const workCostsDiv = document.getElementById("workCosts");
const description = document.getElementById("description");
const followUpDiv = document.getElementById("followUpQuestions");
const rejectBox = document.getElementById("rejectBox");
const rejectMessage = document.getElementById("rejectMessage");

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
    rejectBox.hidden = true;

    const quantity = Number(document.getElementById("quantity").value);
    if (quantity <= 0) {
        estimateError.textContent = "Skriv en mængde større end 0.";
        return;
    }

    // Uden fri beskrivelse beregner vi prisen med det samme
    const text = description.value.trim();
    if (text === "") {
        calculateEstimate(quantity, "");
        return;
    }

    if (text.length < 10) {
        estimateError.textContent = "Beskrivelsen skal være mindst 10 tegn.";
        return;
    }

    // Fri beskrivelse: spørg backend om teksten er klar nok
    const clarifyRequest = {
        description: text,
        answers: getAnswers(".follow-up")
    };

    fetch("http://localhost:8080/api/inquiries/clarify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(clarifyRequest)
    })
        .then(function (response) {
            if (!response.ok) {
                // Backend sender fejlen som tekst, fx "Beskrivelsen skal være mellem 10 og 1000 tegn"
                return response.text().then(function (message) {
                    estimateError.textContent = message || "Noget gik galt. Prøv igen.";
                });
            }
            return response.json().then(function (clarification) {
                // Afvisning: firmaet udfører ikke opgaven
                if (clarification.outOfScope) {
                    rejectMessage.textContent = clarification.message;
                    rejectBox.hidden = false;
                    return;
                }

                // Uklar beskrivelse: vis de opfølgende spørgsmål, kunden ikke har set endnu
                const newQuestions = showFollowUpQuestions(clarification.questions);
                if (newQuestions > 0) {
                    estimateError.textContent = "Svar gerne på spørgsmålene herunder, og klik på Beregn pris igen.";
                    return;
                }

                calculateEstimate(quantity, text);
            });
        })
        .catch(function (error) {
            estimateError.textContent = "Kunne ikke kontakte serveren. Prøv igen senere.";
        });
});

// Viser opfølgende spørgsmål som felter. Returnerer hvor mange nye spørgsmål der kom
function showFollowUpQuestions(questions) {
    let newQuestions = 0;

    for (const question of questions) {
        // Spørg ikke om det samme to gange
        let alreadyShown = false;
        for (const input of followUpDiv.querySelectorAll(".follow-up")) {
            if (input.dataset.question === question) {
                alreadyShown = true;
            }
        }
        if (alreadyShown) {
            continue;
        }

        const label = document.createElement("label");
        label.textContent = question;

        const input = document.createElement("input");
        input.type = "text";
        input.className = "follow-up";
        input.dataset.question = question;

        followUpDiv.appendChild(label);
        followUpDiv.appendChild(input);
        newQuestions++;
    }
    return newQuestions;
}

// Samler svarene fra felter med den givne klasse, fx ".answer" eller ".follow-up"
function getAnswers(selector) {
    const answers = [];
    for (const input of document.querySelectorAll(selector)) {
        if (input.value !== "") {
            answers.push({ question: input.dataset.question, answer: input.value });
        }
    }
    return answers;
}

// Beregner prisen. Svar på både guidede og opfølgende spørgsmål gemmes med estimatet
function calculateEstimate(quantity, text) {
    const answers = getAnswers(".answer").concat(getAnswers(".follow-up"));

    const request = {
        jobTypeId: Number(jobTypeId),
        quantity: quantity,
        inputData: text,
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
}

// Show the estimate (US24, US19) or the inspection message (US20)
function showResult(estimate) {
    resultBox.hidden = false;
    // Fjerner tidligere lønopdeling
    workCostsSection.hidden = true;
    workCostsDiv.textContent = "";

    if (estimate.needsInspection) {
        price.textContent = "";
        workingDays.textContent = "";
        resultMessage.textContent = estimate.message;
    } else {
        // Viser prisintervallet inkl. moms
        price.textContent = estimate.priceMin.toLocaleString("da-DK") + " - "
            + estimate.priceMax.toLocaleString("da-DK") + " kr. inkl. moms";

        workingDays.textContent = "Forventet tid: ca. " + estimate.workingDays + " arbejdsdage";
        // Viser information om prisestimatet fra backenden
        resultMessage.textContent = estimate.message;
        showWorkCosts(estimate.workCosts);
    }

    // Send the estimate id and job type id with the customer to the contact form (US21)
    let link = "index.html?jobTypeId=" + jobTypeId;
    if (estimate.estimateId != null) {
        link = link + "&estimateId=" + estimate.estimateId;
    }
    inquiryLink.href = link + "#contact";
}
// Viser arbejdslønnen opdelt på opgave og faggruppe
function showWorkCosts(workCosts) {

    if (!workCosts || workCosts.length === 0) {
        return;
    }

    for (const workCost of workCosts) {

        const description = document.createElement("p");

        description.textContent =
            workCost.jobType + " - " +
            workCost.tradeGroup + ": " +
            workCost.hours.toLocaleString("da-DK", {
                maximumFractionDigits: 2
            }) + " timer - " +
            workCost.price.toLocaleString("da-DK", {
                maximumFractionDigits: 2
            }) + " kr. inkl. moms";

        workCostsDiv.appendChild(description);
    }

    workCostsSection.hidden = false;
}