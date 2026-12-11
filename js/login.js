import {
    auth,
    db,
    signInWithEmailAndPassword,
    signOut,
    onAuthStateChanged,
    collection,
    query,
    where,
    getDocs,
    updateDoc,
    serverTimestamp,
    sendSignInLinkToEmail,
    isSignInWithEmailLink,
    signInWithEmailLink
} from "./firebase.js";

const form = document.getElementById("loginForm");

const loginButton = document.getElementById("loginButton");

const emailInput = document.getElementById("email");

const passwordInput = document.getElementById("password");

const loginHeading = document.getElementById("loginHeading");

const registerLink = document.getElementById("registerLink");

const forgotPasswordLink =
    document.getElementById("forgotPasswordLink");

const messageBox =
    document.getElementById("messageBox");

const passwordlessLink =
    document.getElementById("passwordlessLink");

const passwordlessPanel =
    document.getElementById("passwordlessPanel");

const passwordlessEmail =
    document.getElementById("passwordlessEmail");

const sendMagicLinkButton =
    document.getElementById("sendMagicLinkButton");

const backToPasswordLogin =
    document.getElementById("backToPasswordLogin");

const actionCodeSettings = {
    url: "https://portal.moeezland.com/login.html",
    handleCodeInApp: true
};

let isSendingMagicLink = false;


let isCompletingMagicLink = false;

const isEmailSignInLink = isSignInWithEmailLink(
    auth,
    window.location.href
);


// ==========================================
// COMPLETE PASSWORDLESS SIGN-IN
// ==========================================

async function completeEmailLinkSignIn(email){

    if(isCompletingMagicLink){
        return;
    }

    email = email.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

if(!emailRegex.test(email)){
    showMessage(
        "error",
        "Please enter a valid email address."
    );

    sendMagicLinkButton.disabled = false;
    sendMagicLinkButton.innerHTML =
        "Complete Secure Sign In";

    return;
}

    try {

        isCompletingMagicLink = true;

        sendMagicLinkButton.disabled = true;
        sendMagicLinkButton.innerHTML =
            '<div class="spinner"></div>';

const userCredential = await signInWithEmailLink(
    auth,
    email,
    window.location.href
);

localStorage.removeItem("emailForSignIn");

// Remove Firebase sign-in parameters from the address bar
window.history.replaceState(
    {},
    document.title,
    window.location.pathname
);

        await verifyMoeezlandAccount(
            userCredential.user
        );

    }

    catch(error){

        console.error(
            "Email link verification error:",
            error
        );

        showMessage(
            "error",
            "Unable to complete sign-in. Please check your email address and try again."
        );

        if(auth.currentUser){

            try {
                await signOut(auth);
            }
            catch(signOutError){
                console.error(
                    "Sign out failed:",
                    signOutError
                );
            }

        }

    }

    finally {

        isCompletingMagicLink = false;

        sendMagicLinkButton.disabled = false;

        sendMagicLinkButton.innerHTML =
            "Complete Secure Sign In";

    }

}


// ==========================================
// HANDLE INCOMING EMAIL SIGN-IN LINK
// ==========================================

if(isEmailSignInLink){

    form.style.display = "none";
    passwordlessPanel.style.display = "block";

    const savedEmail = localStorage.getItem(
        "emailForSignIn"
    );

    if(savedEmail){

        showMessage(
            "warning",
            "Your secure login link is being verified..."
        );

        completeEmailLinkSignIn(savedEmail);

    } else {

passwordlessEmail.value = "";

        sendMagicLinkButton.innerHTML =
            "Complete Secure Sign In";

        showMessage(
            "warning",
            "Please enter the email address that received this login link."
        );

    }

}

function showMessage(type, message){

    const icons = {

        error: "❌",

        warning: "⚠",

        success: "✔"

    };

    messageBox.className =
        `message-box ${type}`;

    messageBox.innerHTML =
        `${icons[type]} ${message}`;

    messageBox.style.display = "block";

}

function hideMessage(){

    messageBox.style.opacity = "0";

    setTimeout(() => {

        messageBox.style.display = "none";

        messageBox.style.opacity = "1";

    }, 200);

}

const inputs =
    document.querySelectorAll("input");

inputs.forEach(input => {

    input.addEventListener(
        "input",
        hideMessage
    );

    input.addEventListener(
        "change",
        hideMessage
    );

});


passwordlessLink.addEventListener("click", function(event){

    event.preventDefault();

    hideMessage();

loginHeading.style.display = "none";

    passwordlessEmail.value = emailInput.value.trim();

    form.style.display = "none";

    passwordlessPanel.style.display = "block";

});

backToPasswordLogin.addEventListener("click", function(event){

    event.preventDefault();

    hideMessage();

loginHeading.style.display = "block";

    passwordlessPanel.style.display = "none";

    form.style.display = "block";

});

let isLoggingIn = false;

function disableForm(){

    isLoggingIn = true;

    inputs.forEach(input => {

        input.disabled = true;

    });

    loginButton.disabled = true;

    loginButton.innerHTML =
        '<div class="spinner"></div>';

    registerLink.style.pointerEvents = "none";
    registerLink.style.opacity = "0.5";
    registerLink.style.cursor = "not-allowed";

    forgotPasswordLink.style.pointerEvents = "none";
    forgotPasswordLink.style.opacity = "0.5";
    forgotPasswordLink.style.cursor = "not-allowed";

}

function enableForm(){

    isLoggingIn = false;

    inputs.forEach(input => {

        input.disabled = false;

    });

    loginButton.disabled = false;

    loginButton.innerHTML = "Sign In";

    registerLink.style.pointerEvents = "auto";
    registerLink.style.opacity = "1";
    registerLink.style.cursor = "pointer";

    forgotPasswordLink.style.pointerEvents = "auto";
    forgotPasswordLink.style.opacity = "1";
    forgotPasswordLink.style.cursor = "pointer";

}

form.addEventListener("submit", function(event){

    event.preventDefault();

    if(isLoggingIn){

        return;

    }

    validateForm();

});

function validateForm(){

    const email = emailInput
        .value
        .trim();

    const password = passwordInput
        .value;

    const emailRegex =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailRegex.test(email)){

        showMessage(
            "error",
            "Please enter a valid email address."
        );

        return;

    }

    if(password.length === 0){

        showMessage(
            "error",
            "Please enter your password."
        );

        return;

    }

    disableForm();

    loginCitizen(
        email,
        password
    );

}


async function loginCitizen(email, password){

    try {

        const userCredential = await signInWithEmailAndPassword(
            auth,
            email,
            password
        );

        const authorized = await verifyMoeezlandAccount(
            userCredential.user
        );

        if (!authorized) {
            enableForm();
        }

    }

    catch(error){

        console.error(error);

        if (
            error.code === "auth/invalid-credential" ||
            error.code === "auth/user-not-found" ||
            error.code === "auth/wrong-password" ||
            error.code === "auth/invalid-email"
        ) {

            showMessage(
                "error",
                "Invalid email or password."
            );

        } else {

            showMessage(
                "error",
                "Something went wrong. Please try again."
            );

        }

        if (auth.currentUser) {

            try {
                await signOut(auth);
            }
            catch(signOutError) {
                console.error("Sign out failed:", signOutError);
            }

        }

        enableForm();

    }

}


// ==========================================
// MOEEZLAND ACCOUNT VERIFICATION
// ==========================================

async function verifyMoeezlandAccount(user){

    try {

        const uid = user.uid;

        // First, search Citizens
        const citizensRef = collection(db, "Citizens");

        const citizenQuery = query(
            citizensRef,
            where("uid", "==", uid)
        );

        const citizenSnapshot = await getDocs(citizenQuery);

        let accountDoc = null;
        let accountType = null;

        if (!citizenSnapshot.empty) {

            accountDoc = citizenSnapshot.docs[0];
            accountType = "Citizen";

        } else {

            // If not found, search Residents
            const residentsRef = collection(db, "Residents");

            const residentQuery = query(
                residentsRef,
                where("uid", "==", uid)
            );

            const residentSnapshot = await getDocs(residentQuery);

            if (!residentSnapshot.empty) {

                accountDoc = residentSnapshot.docs[0];
                accountType = "Resident";

            }

        }

        // No matching account
        if (!accountDoc) {

            showMessage(
                "error",
                "You don't have an account registered with this email address."
            );

            await signOut(auth);
            return false;

        }

        const accountData = accountDoc.data();

const registeredEmail = (
    accountData.emailLower ||
    accountData.email ||
    ""
).trim().toLowerCase();

const authenticatedEmail = (
    user.email ||
    ""
).trim().toLowerCase();

if (!registeredEmail || registeredEmail !== authenticatedEmail) {

    showMessage(
        "error",
        "You don't have an account registered with this email address."
    );

    await signOut(auth);
    return false;

}

        // Check account status
        if (accountData.status !== "Active") {

            showMessage(
                "error",
                "Your account is inactive."
            );

            await signOut(auth);
            return false;

        }

        // Update last login
        await updateDoc(
            accountDoc.ref,
            {
                lastLogin: serverTimestamp()
            }
        );

        // Save account type for dashboard
        sessionStorage.setItem(
            "accountType",
            accountType
        );

        window.location.href = "dashboard.html";

        return true;

    }

    catch(error){

        console.error("Account verification error:", error);

        showMessage(
            "error",
            "Unable to verify your Moeezland account. Please try again."
        );

        if (auth.currentUser) {

            try {
                await signOut(auth);
            }
            catch(signOutError) {
                console.error("Sign out failed:", signOutError);
            }

        }

        return false;

    }

}

sendMagicLinkButton.addEventListener("click", async function(){

    // If this page was opened through a magic link,
    // complete sign-in instead of sending another link.

    if(isEmailSignInLink){

        await completeEmailLinkSignIn(
            passwordlessEmail.value
        );

        return;

    }

    if(isSendingMagicLink){
        return;
    }

    const email = passwordlessEmail.value.trim().toLowerCase();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if(!emailRegex.test(email)){
        showMessage(
            "error",
            "Please enter a valid email address."
        );
        return;
    }

    try {

        isSendingMagicLink = true;

        sendMagicLinkButton.disabled = true;
        sendMagicLinkButton.innerHTML =
            '<div class="spinner"></div>';

        await sendSignInLinkToEmail(
            auth,
            email,
            actionCodeSettings
        );

        localStorage.setItem(
            "emailForSignIn",
            email
        );

        showMessage(
            "success",
            "A secure sign-in link has been sent to your email address. Please check your inbox."
        );

    }

    catch(error){

        console.error("Passwordless login error:", error);

        showMessage(
            "error",
            "Unable to send the login link. Please try again."
        );

    }

    finally {

        isSendingMagicLink = false;

        sendMagicLinkButton.disabled = false;

        sendMagicLinkButton.innerHTML =
            "Send Secure Login Link";

    }

});
