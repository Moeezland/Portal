import { auth } from "../firebase.js";
import { sendPasswordResetEmail } from "https://www.gstatic.com/firebasejs/11.10.0/firebase-auth.js";

const form = document.getElementById("forgotPasswordForm");
const emailInput = document.getElementById("email");
const resetButton = document.getElementById("resetButton");
const messageBox = document.getElementById("messageBox");

function showMessage(type, message) {
    messageBox.className = `message-box ${type}`;
    messageBox.textContent = message;
    messageBox.style.display = "block";
}

form.addEventListener("submit", async (event) => {
    event.preventDefault();

    const email = emailInput.value.trim();

    if (!email) {
        showMessage("error", "Please enter your email address.");
        return;
    }

    resetButton.disabled = true;
    resetButton.textContent = "Sending...";

    try {
        await sendPasswordResetEmail(auth, email);

        showMessage(
            "success",
            "If an account exists with this email address, a password reset link has been sent. Please check your inbox."
        );

        form.reset();

    } catch (error) {
        console.error("Password reset error:", error);

        if (error.code === "auth/invalid-email") {
            showMessage("error", "Please enter a valid email address.");
        } else if (error.code === "auth/too-many-requests") {
            showMessage("error", "Too many attempts. Please try again later.");
        } else {
            showMessage("error", "Unable to process your request right now. Please try again later.");
        }

    } finally {
        resetButton.disabled = false;
        resetButton.textContent = "Send Reset Link";
    }
});
