document.addEventListener("DOMContentLoaded", () => {
  const activitiesList = document.getElementById("activities-list");
  const activitySelect = document.getElementById("activity");
  const signupForm = document.getElementById("signup-form");
  const messageDiv = document.getElementById("message");
  const activityParticipants = new Map();

  function showMessage(message, type) {
    messageDiv.textContent = message;
    messageDiv.className = type;
    messageDiv.classList.remove("hidden");

    setTimeout(() => {
      messageDiv.classList.add("hidden");
    }, 5000);
  }

  function renderParticipants(container, activityName, participants) {
    container.replaceChildren();

    if (participants.length === 0) {
      const emptyMessage = document.createElement("p");
      emptyMessage.className = "empty-participants";
      emptyMessage.textContent = "No participants yet.";
      container.appendChild(emptyMessage);
      return;
    }

    const participantsList = document.createElement("ul");
    participantsList.className = "participants-list";
    participants.forEach((email) => {
      const participant = document.createElement("li");
      const participantEmail = document.createElement("span");
      participantEmail.textContent = email;

      const removeButton = document.createElement("button");
      removeButton.className = "participant-remove";
      removeButton.type = "button";
      removeButton.setAttribute("aria-label", `Unregister ${email}`);
      removeButton.title = "Unregister participant";
      const icon = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      icon.setAttribute("viewBox", "0 0 24 24");
      icon.setAttribute("aria-hidden", "true");
      const iconPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
      iconPath.setAttribute(
        "d",
        "M3 6h18M9 6V4h6v2m2 0-.8 14H7.8L7 6m4 4v6m4-6v6"
      );
      icon.appendChild(iconPath);
      removeButton.appendChild(icon);
      removeButton.addEventListener("click", async () => {
        removeButton.disabled = true;
        try {
          const response = await fetch(
            `/activities/${encodeURIComponent(activityName)}/participants?email=${encodeURIComponent(email)}`,
            { method: "DELETE" }
          );
          const result = await response.json();

          if (!response.ok) {
            showMessage(result.detail || "Unable to unregister participant.", "error");
            return;
          }

          const currentParticipants = activityParticipants.get(activityName);
          const participantIndex = currentParticipants?.indexOf(email) ?? -1;
          if (participantIndex !== -1 && currentParticipants) {
            currentParticipants.splice(participantIndex, 1);
            renderParticipants(container, activityName, currentParticipants);
          }
          showMessage(result.message, "success");
        } catch (error) {
          showMessage("Failed to unregister participant. Please try again.", "error");
          console.error("Error unregistering participant:", error);
        } finally {
          removeButton.disabled = false;
        }
      });

      participant.append(participantEmail, removeButton);
      participantsList.appendChild(participant);
    });
    container.appendChild(participantsList);
  }

  // Function to fetch activities from API
  async function fetchActivities() {
    try {
      const response = await fetch("/activities");
      const activities = await response.json();

      // Clear loading message
      activitiesList.innerHTML = "";

      // Populate activities list
      Object.entries(activities).forEach(([name, details]) => {
        const activityCard = document.createElement("div");
        activityCard.className = "activity-card";
        activityCard.dataset.activityName = name;

        const spotsLeft = details.max_participants - details.participants.length;
        activityParticipants.set(name, [...details.participants]);

        activityCard.innerHTML = `
          <h4>${name}</h4>
          <p>${details.description}</p>
          <p><strong>Schedule:</strong> ${details.schedule}</p>
          <p><strong>Availability:</strong> ${spotsLeft} spots left</p>
        `;

        const participantsSection = document.createElement("div");
        participantsSection.className = "participants-section";
        const participantsHeading = document.createElement("h5");
        participantsHeading.textContent = "Participants";
        const participantsContainer = document.createElement("div");
        participantsContainer.className = "participants";
        renderParticipants(participantsContainer, name, details.participants);
        participantsSection.append(participantsHeading, participantsContainer);
        activityCard.appendChild(participantsSection);

        activitiesList.appendChild(activityCard);

        // Add option to select dropdown
        const option = document.createElement("option");
        option.value = name;
        option.textContent = name;
        activitySelect.appendChild(option);
      });
    } catch (error) {
      activitiesList.innerHTML = "<p>Failed to load activities. Please try again later.</p>";
      console.error("Error fetching activities:", error);
    }
  }

  // Handle form submission
  signupForm.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = document.getElementById("email").value;
    const activity = document.getElementById("activity").value;

    try {
      const response = await fetch(
        `/activities/${encodeURIComponent(activity)}/signup?email=${encodeURIComponent(email)}`,
        {
          method: "POST",
        }
      );

      const result = await response.json();

      if (response.ok) {
        showMessage(result.message, "success");
        const participants = activityParticipants.get(activity);
        if (participants) {
          participants.push(email);
          const activityCard = [...activitiesList.querySelectorAll(".activity-card")]
            .find((card) => card.dataset.activityName === activity);
          if (activityCard) {
            renderParticipants(activityCard.querySelector(".participants"), activity, participants);
          }
        }
        signupForm.reset();
      } else {
        showMessage(result.detail || "An error occurred", "error");
      }
    } catch (error) {
      showMessage("Failed to sign up. Please try again.", "error");
      console.error("Error signing up:", error);
    }
  });

  // Initialize app
  fetchActivities();
});
