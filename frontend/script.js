"use strict";

// ============================================================
// H7DR LEGEND - FRONTEND APPLICATION
// Real Flask authentication + localStorage marketplace data
// ============================================================

const API_URL = "https://h7dr-auth-api.mangograss-edcb764b.switzerlandnorth.azurecontainerapps.io";

const LISTING_API_URL =
    "https://h7dr-listing-api.mangograss-edcb764b.switzerlandnorth.azurecontainerapps.io";

const ORDER_API_URL =
    "https://h7dr-order-api.mangograss-edcb764b.switzerlandnorth.azurecontainerapps.io";

const STORAGE_KEYS = {
    listings: "h7drListings",
    favorites: "h7drFavorites",
    inquiries: "h7drInquiries",
    orders: "h7drOrders",
    cachedUser: "h7drCachedUser"
};

const DEFAULT_LISTINGS = [
    {
        id: 1,
        title: "OG Fortnite Account",
        category: "fortnite",
        categoryName: "Fortnite",
        description: "317 Skins • IKONIK • Full Access",
        price: 200,
        seller: "H7DR",
        ownerId: "seller-h7dr",
        status: "available",
        soldTo: null,
        reported: false,
        reportReason: ""
    },
    {
        id: 2,
        title: "OG Black Knight",
        category: "fortnite",
        categoryName: "Fortnite",
        description: "90+ Skins • Black Knight • Full Access",
        price: 220,
        seller: "H7DR",
        ownerId: "seller-h7dr",
        status: "available",
        soldTo: null,
        reported: false,
        reportReason: ""
    },
    {
        id: 3,
        title: "Modded GTA V Account",
        category: "gta",
        categoryName: "GTA V",
        description: "$500M Cash • Rank 180",
        price: 45,
        seller: "H7DR",
        ownerId: "seller-h7dr",
        status: "available",
        soldTo: null,
        reported: false,
        reportReason: ""
    }
];

// ============================================================
// localStorage
// ============================================================

function clone(value) {
    return JSON.parse(JSON.stringify(value));
}

function writeJSON(key, value) {
    localStorage.setItem(
        key,
        JSON.stringify(value)
    );
}

function readJSON(key, fallback) {
    const saved =
        localStorage.getItem(key);

    if (!saved) {
        writeJSON(
            key,
            fallback
        );

        return clone(fallback);
    }

    try {
        return JSON.parse(saved);
    } catch (error) {
        console.error(
            `Invalid localStorage value for ${key}:`,
            error
        );

        writeJSON(
            key,
            fallback
        );

        return clone(fallback);
    }
}

function getCategoryName(category) {
    if (category === "fortnite") {
        return "Fortnite";
    }

    if (category === "gta") {
        return "GTA V";
    }

    return "Other";
}

let listings =
    readJSON(
        STORAGE_KEYS.listings,
        DEFAULT_LISTINGS
    );

let favorites =
    readJSON(
        STORAGE_KEYS.favorites,
        []
    );

let inquiries =
    readJSON(
        STORAGE_KEYS.inquiries,
        []
    );

let orders =
    readJSON(
        STORAGE_KEYS.orders,
        []
    );

if (!Array.isArray(listings)) {
    listings =
        clone(DEFAULT_LISTINGS);
}

if (!Array.isArray(favorites)) {
    favorites = [];
}

if (!Array.isArray(inquiries)) {
    inquiries = [];
}

if (!Array.isArray(orders)) {
    orders = [];
}


// Normalize old saved listings

listings =
    listings.map(
        (listing) => ({
            id:
                Number(listing.id),

            title:
                listing.title ||
                "Untitled Listing",

            category:
                listing.category ||
                "other",

            categoryName:
                listing.categoryName ||
                getCategoryName(
                    listing.category
                ),

            description:
                listing.description ||
                "",

            price:
                Number(
                    listing.price
                ) || 0,

            seller:
                listing.seller ||
                "Unknown",

            ownerId:
                listing.ownerId ??
                "seller-h7dr",

            status:
                listing.status ||
                "available",

            soldTo:
                listing.soldTo ??
                null,

            reported:
                Boolean(
                    listing.reported
                ),

            reportReason:
                listing.reportReason ||
                ""
        })
    );


function saveListings() {
    writeJSON(
        STORAGE_KEYS.listings,
        listings
    );
}

function saveFavorites() {
    writeJSON(
        STORAGE_KEYS.favorites,
        favorites
    );
}

function saveInquiries() {
    writeJSON(
        STORAGE_KEYS.inquiries,
        inquiries
    );
}

function saveOrders() {
    writeJSON(
        STORAGE_KEYS.orders,
        orders
    );
}

saveListings();
saveFavorites();
saveInquiries();
saveOrders();

async function loadListingsFromCloud() {

    try {

        const response =
            await fetch(
                `${LISTING_API_URL}/api/listings`
            );

        if (!response.ok) {
            throw new Error(
                "Failed to load listings from cloud."
            );
        }

        const data =
            await response.json();

        listings =
            data.map(
                (listing) => ({
                    id: Number(listing.id),

                    title:
                        listing.title ||
                        "Untitled Listing",

                    category:
                        String(
                            listing.category ||
                            "other"
                        ).toLowerCase(),

                    categoryName:
                        listing.category ||
                        "Other",

                    description:
                        listing.description ||
                        "",

                    price:
                        Number(listing.price) || 0,

                    seller:
                        listing.seller ||
                        "Unknown",

                    ownerId:
                        listing.ownerId ??
                        "cloud-seller",

                    status:
                        listing.status ||
                        "available",

                    soldTo:
                        listing.soldTo ??
                        null,

                    reported:
                        Boolean(
                            listing.reported
                        ),

                    reportReason:
                        listing.reportReason ||
                        ""
                })
            );

        saveListings();

        console.log(
            "Listings loaded from Azure:",
            listings
        );

        return listings;

    } catch (error) {

        console.error(
            "Could not load cloud listings:",
            error
        );

        return listings;
    }
}

// ============================================================
// SAFE DOM CREATION
// ============================================================

function createElement(
    tag,
    className = "",
    text = null
) {

    const element =
        document.createElement(tag);

    if (className) {
        element.className =
            className;
    }

    if (
        text !== null &&
        text !== undefined
    ) {
        element.textContent =
            String(text);
    }

    return element;
}


// ============================================================
// AUTHENTICATION
// ============================================================

let currentUser = null;


function getCurrentUser() {
    return currentUser;
}


function cacheUser(user) {

    if (user) {
        writeJSON(
            STORAGE_KEYS.cachedUser,
            user
        );
    } else {
        localStorage.removeItem(
            STORAGE_KEYS.cachedUser
        );
    }
}


// ============================================================
// CHECK CURRENT FLASK SESSION
// ============================================================

async function syncCurrentUser() {

    const cachedUser =
        readJSON(
            STORAGE_KEYS.cachedUser,
            null
        );


    try {

        const response =
            await fetch(
                `${API_URL}/api/auth/me`,
                {
                    method: "GET",
                    credentials: "include"
                }
            );


        if (response.ok) {

            const data =
                await response.json();


            currentUser =
                data.user || null;


            cacheUser(
                currentUser
            );


            return currentUser;
        }


        // Fallback for Safari / cross-site cookie restrictions
        if (cachedUser) {

            currentUser =
                cachedUser;

            return currentUser;
        }


        currentUser = null;

        return null;


    } catch (error) {

        console.error(
            "Backend unavailable while checking session:",
            error
        );


        if (cachedUser) {

            currentUser =
                cachedUser;

            return currentUser;
        }


        currentUser = null;

        return null;
    }
}


// ============================================================
// LOGIN
// ============================================================

async function loginUser(
    email,
    password
) {

    const response =
        await fetch(
            `${API_URL}/api/auth/login`,
            {
                method: "POST",

                headers: {
                    "Content-Type":
                        "application/json"
                },

                credentials:
                    "include",

                body:
                    JSON.stringify({
                        email,
                        password
                    })
            }
        );


    const data =
        await response.json();


    if (!response.ok) {

        throw new Error(
            data.error ||
            "Login failed."
        );
    }


    currentUser =
        data.user;


    cacheUser(
        currentUser
    );


    return currentUser;
}


// ============================================================
// LOGOUT
// ============================================================

async function logoutUser() {

    try {

        await fetch(
            `${API_URL}/api/auth/logout`,
            {
                method: "POST",
                credentials: "include"
            }
        );

    } catch (error) {

        console.error(
            "Logout request failed:",
            error
        );
    }


    currentUser = null;


    cacheUser(null);


    window.location.href =
        "index.html";
}


// ============================================================
// ROLE CHECKS
// ============================================================

function isMember() {

    return Boolean(
        currentUser &&
        currentUser.role ===
        "member"
    );
}


function isModerator() {

    return Boolean(
        currentUser &&
        currentUser.role ===
        "moderator"
    );
}


// ============================================================
// LOGIN RETURN PAGE
// ============================================================

function getCurrentPageForLogin() {

    const page =
        window.location.pathname
            .split("/")
            .pop() ||
        "index.html";


    return (
        page +
        window.location.search +
        window.location.hash
    );
}


function getSafeReturnPage() {

    const value =
        new URLSearchParams(
            window.location.search
        ).get("return");


    if (
        !value ||
        value.includes("://") ||
        value.startsWith("//")
    ) {
        return "index.html";
    }


    return value;
}


// ============================================================
// AUTH HEADER
// ============================================================

function initializeAuthHeader() {

    const authArea =
        document.getElementById(
            "auth-area"
        );


    if (!authArea) {
        return;
    }


    authArea.replaceChildren();


    // Visitor

    if (!currentUser) {

        const login =
            createElement(
                "a",
                "login-link",
                "Login"
            );


        login.href =
            "login.html?return=" +
            encodeURIComponent(
                getCurrentPageForLogin()
            );


        authArea.appendChild(
            login
        );


        return;
    }


    // Logged in user

    const info =
        createElement(
            "div",
            "logged-user"
        );


    info.appendChild(
        createElement(
            "span",
            "logged-user-name",
            currentUser.name
        )
    );


    info.appendChild(
        createElement(
            "span",
            "logged-user-role",
            currentUser.role
        )
    );


    const logout =
        createElement(
            "button",
            "logout-button",
            "Logout"
        );


    logout.type =
        "button";


    logout.addEventListener(
        "click",
        logoutUser
    );


    authArea.append(
        info,
        logout
    );
}


// ============================================================
// LOGIN PAGE
// ============================================================

function initializeLoginPage() {

    const form =
        document.getElementById(
            "login-form"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",

        async (event) => {

            event.preventDefault();


            const email =
                document
                    .getElementById(
                        "login-email"
                    )
                    .value
                    .trim();


            const password =
                document
                    .getElementById(
                        "login-password"
                    )
                    .value;


            const emailError =
                document.getElementById(
                    "login-email-error"
                );


            const passwordError =
                document.getElementById(
                    "login-password-error"
                );


            const loginError =
                document.getElementById(
                    "login-error"
                );


            const success =
                document.getElementById(
                    "login-success"
                );


            emailError.textContent =
                "";


            passwordError.textContent =
                "";


            loginError.hidden =
                true;


            success.hidden =
                true;


            let valid =
                true;


            if (
                !email ||
                !email.includes("@")
            ) {

                emailError.textContent =
                    "Please enter a valid email.";


                valid =
                    false;
            }


            if (!password) {

                passwordError.textContent =
                    "Please enter your password.";


                valid =
                    false;
            }


            if (!valid) {
                return;
            }


            try {

                await loginUser(
                    email,
                    password
                );


                success.hidden =
                    false;


                setTimeout(
                    () => {

                        window.location.href =
                            getSafeReturnPage();

                    },
                    500
                );

            } catch (error) {

                loginError.textContent =
                    error.message;


                loginError.hidden =
                    false;
            }

        }
    );
}


// ============================================================
// REGISTER PAGE
// ============================================================

function initializeRegisterPage() {

    const form =
        document.getElementById(
            "register-form"
        );


    if (!form) {
        return;
    }


    form.addEventListener(
        "submit",

        async (event) => {

            event.preventDefault();


            clearErrors(form);


            const name =
                document
                    .getElementById(
                        "register-name"
                    )
                    .value
                    .trim();


            const email =
                document
                    .getElementById(
                        "register-email"
                    )
                    .value
                    .trim();


            const password =
                document
                    .getElementById(
                        "register-password"
                    )
                    .value;


            const confirm =
                document
                    .getElementById(
                        "register-confirm-password"
                    )
                    .value;


            const serverError =
                document.getElementById(
                    "register-server-error"
                );


            const success =
                document.getElementById(
                    "register-success"
                );


            serverError.hidden =
                true;


            success.hidden =
                true;


            let valid =
                true;


            if (
                name.length < 2
            ) {

                setError(
                    "register-name-error",
                    "Name must contain at least 2 characters."
                );


                valid =
                    false;
            }


            if (
                !email.includes("@")
            ) {

                setError(
                    "register-email-error",
                    "Please enter a valid email."
                );


                valid =
                    false;
            }


            if (
                password.length < 8
            ) {

                setError(
                    "register-password-error",
                    "Password must contain at least 8 characters."
                );


                valid =
                    false;
            }


            if (
                password !==
                confirm
            ) {

                setError(
                    "register-confirm-error",
                    "Passwords do not match."
                );


                valid =
                    false;
            }


            if (!valid) {
                return;
            }


            try {

                const response =
                    await fetch(
                        `${API_URL}/api/auth/register`,
                        {
                            method:
                                "POST",

                            headers: {
                                "Content-Type":
                                    "application/json"
                            },

                            credentials:
                                "include",

                            body:
                                JSON.stringify({
                                    name,
                                    email,
                                    password
                                })
                        }
                    );


                const data =
                    await response.json();


                if (!response.ok) {

                    throw new Error(
                        data.error ||
                        "Registration failed."
                    );
                }


                success.hidden =
                    false;


                form.reset();


                setTimeout(
                    () => {

                        window.location.href =
                            "login.html";

                    },
                    700
                );

            } catch (error) {

                serverError.textContent =
                    error.message;


                serverError.hidden =
                    false;
            }

        }
    );
}


// ============================================================
// LISTING HELPERS
// ============================================================

function getListingById(id) {

    return listings.find(
        (listing) =>
            Number(listing.id) ===
            Number(id)
    );
}


function removeListingById(id) {

    listings =
        listings.filter(
            (listing) =>
                Number(listing.id) !==
                Number(id)
        );


    favorites =
        favorites.filter(
            (favorite) =>
                Number(
                    favorite.listingId
                ) !==
                Number(id)
        );


    inquiries =
        inquiries.filter(
            (inquiry) =>
                Number(
                    inquiry.listingId
                ) !==
                Number(id)
        );


    saveListings();

    saveFavorites();

    saveInquiries();
}

async function deleteListingFromCloud(listingId) {

    try {

        const response =
            await fetch(
                `${LISTING_API_URL}/api/listings/${listingId}`,
                {
                    method: "DELETE"
                }
            );


        const data =
            await response.json();


        if (!response.ok) {

            throw new Error(
                data.error ||
                "Could not delete listing."
            );
        }


        removeListingById(
            listingId
        );


        console.log(
            "Listing deleted from Azure:",
            listingId
        );


        return true;


    } catch (error) {

        alert(
            "Cloud delete error: " +
            error.message
        );


        return false;
    }
}


function isFavorite(listingId) {

    if (!currentUser) {
        return false;
    }


    return favorites.some(
        (favorite) =>

            String(
                favorite.userId
            ) ===
            String(
                currentUser.id
            )

            &&

            Number(
                favorite.listingId
            ) ===
            Number(listingId)
    );
}


function toggleFavorite(listingId) {

    if (!isMember()) {
        return;
    }


    const index =
        favorites.findIndex(
            (favorite) =>

                String(
                    favorite.userId
                ) ===
                String(
                    currentUser.id
                )

                &&

                Number(
                    favorite.listingId
                ) ===
                Number(listingId)
        );


    if (index >= 0) {

        favorites.splice(
            index,
            1
        );

    } else {

        favorites.push({
            userId:
                currentUser.id,

            listingId:
                Number(listingId)
        });
    }


    saveFavorites();
}


// ============================================================
// HOMEPAGE LISTING CARD
// ============================================================

function createListingCard(listing) {

    const card =
        createElement(
            "article",
            "listing-card"
        );


    const image =
        createElement(
            "div",
            "listing-image-placeholder",
            listing.categoryName
        );


    const content =
        createElement(
            "div",
            "listing-content"
        );


    const badges =
        createElement(
            "div"
        );


    badges.append(

        createElement(
            "span",
            "category-badge",
            listing.categoryName
        ),

        createElement(
            "span",
            `status-badge ${listing.status}`,
            listing.status === "sold"
                ? "SOLD"
                : "AVAILABLE"
        )
    );


    content.appendChild(
        badges
    );


    content.appendChild(
        createElement(
            "h3",
            "",
            listing.title
        )
    );


    content.appendChild(
        createElement(
            "p",
            "listing-description",
            listing.description
        )
    );


    content.appendChild(
        createElement(
            "p",
            "listing-seller",
            `Seller: ${listing.seller}`
        )
    );


    content.appendChild(
        createElement(
            "p",
            "listing-price",
            `€${listing.price}`
        )
    );


    const actions =
        createElement(
            "div",
            "card-actions"
        );


    const details =
        createElement(
            "a",
            "primary-button",
            "View Details"
        );


    details.href =
        "details.html?id=" +
        encodeURIComponent(
            listing.id
        );


    actions.appendChild(
        details
    );


    if (
        isMember() &&
        String(
            listing.ownerId
        ) ===
        String(
            currentUser.id
        )
    ) {

        const edit =
            createElement(
                "a",
                "secondary-button",
                "Edit"
            );


        edit.href =
            "sell.html?id=" +
            encodeURIComponent(
                listing.id
            );


        actions.appendChild(
            edit
        );
    }


    content.appendChild(
        actions
    );


    card.append(
        image,
        content
    );


    return card;
}


// ============================================================
// HOMEPAGE RENDERING
// ============================================================

function renderHomepageListings(items) {

    const container =
        document.getElementById(
            "listing-container"
        );


    const noResults =
        document.getElementById(
            "no-results"
        );


    if (!container) {
        return;
    }


    container.replaceChildren();


    if (noResults) {

        noResults.hidden =
            items.length !== 0;
    }


    items.forEach(
        (listing) => {

            container.appendChild(
                createListingCard(
                    listing
                )
            );

        }
    );
}


// ============================================================
// HOMEPAGE FILTERING
// ============================================================

function filterHomepageListings() {

    const search =
        String(
            $("#search-input").val() ||
            ""
        )
            .trim()
            .toLowerCase();


    const category =
        $("#category-filter").val();


    const maxPrice =
        $("#price-filter").val();


    const results =
        listings.filter(
            (listing) => {

                const text =
                    `${listing.title} ${listing.description} ${listing.categoryName} ${listing.seller}`
                        .toLowerCase();


                return (
                    text.includes(
                        search
                    )

                    &&

                    (
                        category === "all" ||
                        listing.category ===
                        category
                    )

                    &&

                    (
                        maxPrice === "all" ||
                        listing.price <=
                        Number(maxPrice)
                    )
                );
            }
        );


    renderHomepageListings(
        results
    );


    if (
        $("#results-count").length
    ) {

        $("#results-count").text(
            `${results.length} listing(s)`
        );
    }


    $("#listing-container")
        .stop(true, true)
        .hide()
        .fadeIn(180);
}


// ============================================================
// INITIALIZE HOMEPAGE
// ============================================================

function initializeHomepage() {

    if (
        !document.getElementById(
            "listing-container"
        )
    ) {
        return;
    }


    renderHomepageListings(
        listings
    );


    if (
        typeof window.jQuery !==
        "undefined"
    ) {

        if (
            $("#results-count").length
        ) {

            $("#results-count").text(
                `${listings.length} listing(s)`
            );
        }


        $("#search-input").on(
            "input",
            filterHomepageListings
        );


        $("#category-filter").on(
            "change",
            filterHomepageListings
        );


        $("#price-filter").on(
            "change",
            filterHomepageListings
        );


        if (
            currentUser &&
            $("#hero-login-button").length
        ) {

            $("#hero-login-button")
                .hide();
        }
    }
}


// ============================================================
// VALIDATION HELPERS
// ============================================================

function clearErrors(container) {

    container
        .querySelectorAll(
            ".error-message"
        )
        .forEach(
            (error) => {

                error.textContent =
                    "";
            }
        );
}


function setError(
    id,
    message
) {

    const element =
        document.getElementById(
            id
        );


    if (element) {

        element.textContent =
            message;
    }
}


// ============================================================
// CREATE / EDIT LISTING
// ============================================================

function initializeSellPage() {

    const form =
        document.getElementById(
            "listing-form"
        );


    if (!form) {
        return;
    }


    const accessMessage =
        document.getElementById(
            "sell-access-message"
        );


    // Not logged in

    if (!currentUser) {

        form.hidden =
            true;


        accessMessage.hidden =
            false;


        accessMessage
            .replaceChildren();


        accessMessage.appendChild(
            createElement(
                "p",
                "",
                "You must log in as a Member to create a listing."
            )
        );


        const login =
            createElement(
                "a",
                "primary-button",
                "Login"
            );


        login.href =
            "login.html?return=" +
            encodeURIComponent(
                getCurrentPageForLogin()
            );


        accessMessage.appendChild(
            login
        );


        return;
    }


    // Moderator cannot sell

    if (!isMember()) {

        form.hidden =
            true;


        accessMessage.hidden =
            false;


        accessMessage.textContent =
            "Moderator accounts cannot create or edit listings.";


        return;
    }


    const sellerInput =
        document.getElementById(
            "listing-seller"
        );


    sellerInput.value =
        currentUser.name;


    const editId =
        new URLSearchParams(
            window.location.search
        ).get("id");


    let editing =
        editId
            ? getListingById(
                editId
            )
            : null;


    if (editId) {

        if (
            !editing ||
            String(
                editing.ownerId
            ) !==
            String(
                currentUser.id
            )
        ) {

            form.hidden =
                true;


            accessMessage.hidden =
                false;


            accessMessage.textContent =
                "You are not allowed to edit this listing.";


            return;
        }


        document.getElementById(
            "form-page-title"
        ).textContent =
            "Edit Listing";


        document.getElementById(
            "form-page-description"
        ).textContent =
            "Update your marketplace listing.";


        document.getElementById(
            "listing-submit-button"
        ).textContent =
            "Save Changes";


        document.getElementById(
            "listing-title"
        ).value =
            editing.title;


        document.getElementById(
            "listing-category"
        ).value =
            editing.category;


        document.getElementById(
            "listing-price"
        ).value =
            editing.price;


        document.getElementById(
            "listing-description"
        ).value =
            editing.description;


        sellerInput.value =
            editing.seller;
    }


    form.addEventListener(
        "submit",

        async (event) => {

            event.preventDefault();


            clearErrors(
                form
            );


            const title =
                document
                    .getElementById(
                        "listing-title"
                    )
                    .value
                    .trim();


            const category =
                document
                    .getElementById(
                        "listing-category"
                    )
                    .value;


            const price =
                Number(
                    document
                        .getElementById(
                            "listing-price"
                        )
                        .value
                );


            const description =
                document
                    .getElementById(
                        "listing-description"
                    )
                    .value
                    .trim();


            const seller =
                sellerInput
                    .value
                    .trim();


            let valid =
                true;


            if (
                title.length < 3
            ) {

                setError(
                    "title-error",
                    "Title must contain at least 3 characters."
                );


                valid =
                    false;
            }


            if (!category) {

                setError(
                    "category-error",
                    "Please select a category."
                );


                valid =
                    false;
            }


            if (
                !Number.isFinite(
                    price
                ) ||
                price < 1 ||
                price > 5000
            ) {

                setError(
                    "price-error",
                    "Price must be between €1 and €5000."
                );


                valid =
                    false;
            }


            if (
                description.length <
                10
            ) {

                setError(
                    "description-error",
                    "Description must contain at least 10 characters."
                );


                valid =
                    false;
            }


            if (
                seller.length < 2
            ) {

                setError(
                    "seller-error",
                    "Seller name must contain at least 2 characters."
                );


                valid =
                    false;
            }


            if (!valid) {
                return;
            }


            // UPDATE

            if (editing) {

                const updatedListing = {

                    title,

                    category,

                    categoryName:
                        getCategoryName(
                            category
                        ),

                    description,

                    price,

                    seller,

                    ownerId:
                        currentUser.id,

                    status:
                        editing.status,

                    soldTo:
                        editing.soldTo,

                    reported:
                        editing.reported,

                    reportReason:
                        editing.reportReason
                };


                try {

                    const response =
                        await fetch(
                            `${LISTING_API_URL}/api/listings/${editing.id}`,
                            {
                                method: "PUT",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify(
                                        updatedListing
                                    )
                            }
                        );


                    const data =
                        await response.json();


                    if (!response.ok) {

                        throw new Error(
                            data.error ||
                            "Could not update listing."
                        );
                    }


                    Object.assign(
                        editing,
                        data
                    );


                    saveListings();


                } catch (error) {

                    alert(
                        "Cloud update error: " +
                        error.message
                    );

                    return;
                }
            }

            // CREATE

            else {

                const newListing = {

                    title,

                    category,

                    categoryName:
                        getCategoryName(
                            category
                        ),

                    description,

                    price,

                    seller,

                    ownerId:
                        currentUser.id,

                    status:
                        "available",

                    soldTo:
                        null,

                    reported:
                        false,

                    reportReason:
                        ""
                };


                try {

                    const response =
                        await fetch(
                            `${LISTING_API_URL}/api/listings`,
                            {
                                method: "POST",

                                headers: {
                                    "Content-Type":
                                        "application/json"
                                },

                                body:
                                    JSON.stringify(
                                        newListing
                                    )
                            }
                        );


                    const data =
                        await response.json();


                    if (!response.ok) {

                        throw new Error(
                            data.error ||
                            "Could not create listing."
                        );
                    }


                    listings.push(
                        data
                    );


                    saveListings();


                } catch (error) {

                    alert(
                        "Cloud listing error: " +
                        error.message
                    );

                    return;
                }
            }

            saveListings();


            const success =
                document.getElementById(
                    "form-success"
                );


            success.hidden =
                false;


            success.textContent =
                editing
                    ? "Listing updated successfully."
                    : "Listing created successfully.";


            setTimeout(
                () => {

                    window.location.href =
                        "dashboard.html";

                },
                600
            );

        }
    );
}


// ============================================================
// DETAILS PAGE
// ============================================================

function initializeDetailsPage() {

    const container =
        document.getElementById(
            "listing-details"
        );


    if (!container) {
        return;
    }


    const id =
        new URLSearchParams(
            window.location.search
        ).get("id");


    const listing =
        getListingById(
            id
        );


    if (!listing) {

        container.hidden =
            true;


        const notFound =
            document.getElementById(
                "details-not-found"
            );


        if (notFound) {

            notFound.hidden =
                false;
        }


        const inquirySection =
            document.getElementById(
                "inquiry-section"
            );


        if (inquirySection) {

            inquirySection.hidden =
                true;
        }


        return;
    }


    renderDetails(
        container,
        listing
    );


    initializeInquiryForm(
        listing
    );
}


// ============================================================
// DETAILS RENDERING
// ============================================================

function renderDetails(
    container,
    listing
) {

    container.replaceChildren();


    const card =
        createElement(
            "article",
            "details-card"
        );


    const image =
        createElement(
            "div",
            "details-image",
            listing.categoryName
        );


    const content =
        createElement(
            "div",
            "details-content"
        );


    const badges =
        createElement(
            "div",
            "details-badges"
        );


    badges.append(

        createElement(
            "span",
            "category-badge",
            listing.categoryName
        ),

        createElement(
            "span",
            `status-badge ${listing.status}`,
            listing.status === "sold"
                ? "SOLD"
                : "AVAILABLE"
        )
    );


    content.appendChild(
        badges
    );


    content.appendChild(
        createElement(
            "h1",
            "",
            listing.title
        )
    );


    content.appendChild(
        createElement(
            "p",
            "details-description",
            listing.description
        )
    );


    content.appendChild(
        createElement(
            "p",
            "details-seller",
            `Seller: ${listing.seller}`
        )
    );


    content.appendChild(
        createElement(
            "p",
            "details-price",
            `€${listing.price}`
        )
    );


    const actions =
        createElement(
            "div",
            "details-actions"
        );


    // VISITOR

    if (!currentUser) {

        const buyLogin =
            createElement(
                "a",
                "primary-button",
                listing.status === "sold"
                    ? "Sold"
                    : "Login to Buy"
            );


        buyLogin.href =
            listing.status === "sold"
                ? "#"
                : "login.html?return=" +
                encodeURIComponent(
                    getCurrentPageForLogin()
                );


        if (
            listing.status === "sold"
        ) {

            buyLogin.classList.add(
                "disabled-button"
            );
        }


        actions.appendChild(
            buyLogin
        );


        const favoriteLogin =
            createElement(
                "a",
                "secondary-button",
                "Login to Favorite"
            );


        favoriteLogin.href =
            "login.html?return=" +
            encodeURIComponent(
                getCurrentPageForLogin()
            );


        actions.appendChild(
            favoriteLogin
        );
    }


    // MEMBER

    if (isMember()) {

        if (
            String(
                listing.ownerId
            ) !==
            String(
                currentUser.id
            )
        ) {

            const buy =
                createElement(
                    "button",
                    "primary-button",
                    listing.status === "sold"
                        ? "Sold"
                        : "Buy Now"
                );


            buy.type =
                "button";


            buy.disabled =
                listing.status ===
                "sold";


            if (!buy.disabled) {

                buy.addEventListener(
                    "click",

                    () =>
                        purchaseListing(
                            listing
                        )
                );
            }


            actions.appendChild(
                buy
            );
        }


        const favorite =
            createElement(
                "button",
                "secondary-button"
            );


        favorite.type =
            "button";


        const updateFavoriteText =
            () => {

                favorite.textContent =
                    isFavorite(
                        listing.id
                    )
                        ? "Remove Favorite"
                        : "Add to Favorites";
            };


        updateFavoriteText();


        favorite.addEventListener(
            "click",

            () => {

                toggleFavorite(
                    listing.id
                );


                updateFavoriteText();
            }
        );


        actions.appendChild(
            favorite
        );


        if (
            String(
                listing.ownerId
            ) ===
            String(
                currentUser.id
            )
        ) {

            const edit =
                createElement(
                    "a",
                    "secondary-button",
                    "Edit Listing"
                );


            edit.href =
                "sell.html?id=" +
                encodeURIComponent(
                    listing.id
                );


            actions.appendChild(
                edit
            );
        }
    }


    // MODERATOR

    if (isModerator()) {

        const moderator =
            createElement(
                "a",
                "primary-button",
                "Moderator Dashboard"
            );


        moderator.href =
            "dashboard.html";


        actions.appendChild(
            moderator
        );
    }


    // REPORT

    if (
        !currentUser ||
        isMember()
    ) {

        const report =
            createElement(
                "button",
                "secondary-button",
                listing.reported
                    ? "Reported"
                    : "Report Listing"
            );


        report.type =
            "button";


        report.disabled =
            listing.reported;


        if (!report.disabled) {

            report.addEventListener(
                "click",

                () =>
                    reportListing(
                        listing,
                        report
                    )
            );
        }


        actions.appendChild(
            report
        );
    }


    content.appendChild(
        actions
    );


    card.append(
        image,
        content
    );


    container.appendChild(
        card
    );
}


// ============================================================
// PURCHASE
// Currently simulated and stored in localStorage
// ============================================================

async function purchaseListing(listing) {

    if (
        !isMember() ||
        listing.status !== "available"
    ) {
        return;
    }


    if (
        String(listing.ownerId) ===
        String(currentUser.id)
    ) {

        alert(
            "You cannot buy your own listing."
        );

        return;
    }


    if (
        !confirm(
            `Buy "${listing.title}" for €${listing.price}?`
        )
    ) {
        return;
    }


    const newOrder = {

        listingId:
            listing.id,

        title:
            listing.title,

        price:
            listing.price,

        seller:
            listing.seller,

        buyerId:
            currentUser.id,

        purchasedAt:
            new Date().toISOString()
    };


    try {

        // ====================================================
        // CREATE CLOUD ORDER
        // ====================================================

        const orderResponse =
            await fetch(
                `${ORDER_API_URL}/api/orders`,
                {
                    method: "POST",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            newOrder
                        )
                }
            );


        const savedOrder =
            await orderResponse.json();


        if (!orderResponse.ok) {

            throw new Error(
                savedOrder.error ||
                "Could not create order."
            );
        }


        // ====================================================
        // MARK LISTING AS SOLD IN CLOUD
        // ====================================================

        const updatedListing = {
            ...listing,

            status:
                "sold",

            soldTo:
                currentUser.id
        };


        const listingResponse =
            await fetch(
                `${LISTING_API_URL}/api/listings/${listing.id}`,
                {
                    method: "PUT",

                    headers: {
                        "Content-Type":
                            "application/json"
                    },

                    body:
                        JSON.stringify(
                            updatedListing
                        )
                }
            );


        const savedListing =
            await listingResponse.json();


        if (!listingResponse.ok) {

            throw new Error(
                savedListing.error ||
                "Could not mark listing as sold."
            );
        }


        // ====================================================
        // UPDATE LOCAL UI CACHE
        // ====================================================

        orders.push(
            savedOrder
        );


        Object.assign(
            listing,
            savedListing
        );


        saveOrders();

        saveListings();


        alert(
            "Purchase completed successfully."
        );


        window.location.reload();


    } catch (error) {

        alert(
            "Cloud purchase error: " +
            error.message
        );
    }
}

// ============================================================
// REPORT LISTING
// ============================================================

function reportListing(
    listing,
    button
) {

    const reason =
        prompt(
            "Why are you reporting this listing?"
        );


    if (
        reason === null
    ) {
        return;
    }


    const cleanReason =
        reason
            .trim()
            .slice(
                0,
                120
            );


    if (
        cleanReason.length < 3
    ) {

        alert(
            "Please enter a valid report reason."
        );


        return;
    }


    listing.reported =
        true;


    listing.reportReason =
        cleanReason;


    saveListings();


    button.textContent =
        "Reported";


    button.disabled =
        true;
}


// ============================================================
// INQUIRY FORM
// ============================================================

function initializeInquiryForm(
    listing
) {

    const form =
        document.getElementById(
            "inquiry-form"
        );


    if (!form) {
        return;
    }


    // Moderator cannot send inquiry

    if (isModerator()) {

        form.hidden =
            true;


        const message =
            document.getElementById(
                "inquiry-access-message"
            );


        if (message) {

            message.hidden =
                false;


            message.textContent =
                "Moderator accounts cannot send seller inquiries.";
        }


        return;
    }


    // Prefill member data

    if (isMember()) {

        document.getElementById(
            "inquiry-name"
        ).value =
            currentUser.name;


        document.getElementById(
            "inquiry-email"
        ).value =
            currentUser.email;
    }


    form.addEventListener(
        "submit",

        (event) => {

            event.preventDefault();


            clearErrors(
                form
            );


            const name =
                document
                    .getElementById(
                        "inquiry-name"
                    )
                    .value
                    .trim();


            const email =
                document
                    .getElementById(
                        "inquiry-email"
                    )
                    .value
                    .trim();


            const message =
                document
                    .getElementById(
                        "inquiry-message"
                    )
                    .value
                    .trim();


            const emailPattern =
                /^[^\s@]+@[^\s@]+\.[^\s@]+$/;


            let valid =
                true;


            if (
                name.length < 2
            ) {

                setError(
                    "inquiry-name-error",
                    "Please enter your name."
                );


                valid =
                    false;
            }


            if (
                !emailPattern.test(
                    email
                )
            ) {

                setError(
                    "inquiry-email-error",
                    "Please enter a valid email address."
                );


                valid =
                    false;
            }


            if (
                message.length < 10
            ) {

                setError(
                    "inquiry-message-error",
                    "Message must contain at least 10 characters."
                );


                valid =
                    false;
            }


            if (!valid) {
                return;
            }


            inquiries.push({

                id:
                    Date.now(),

                listingId:
                    listing.id,

                senderUserId:
                    currentUser
                        ? currentUser.id
                        : null,

                senderName:
                    name,

                email,

                message,

                dismissed:
                    false
            });


            saveInquiries();


            document.getElementById(
                "inquiry-success"
            ).hidden =
                false;


            form.reset();


            if (isMember()) {

                document.getElementById(
                    "inquiry-name"
                ).value =
                    currentUser.name;


                document.getElementById(
                    "inquiry-email"
                ).value =
                    currentUser.email;
            }

        }
    );
}


// ============================================================
// DASHBOARD
// ============================================================

function initializeDashboardPage() {

    if (
        !document.getElementById(
            "dashboard-root"
        )
    ) {
        return;
    }


    const loginPanel =
        document.getElementById(
            "dashboard-login-message"
        );


    const memberDashboard =
        document.getElementById(
            "member-dashboard"
        );


    const moderatorDashboard =
        document.getElementById(
            "moderator-dashboard"
        );


    if (loginPanel) {
        loginPanel.hidden =
            true;
    }


    if (memberDashboard) {
        memberDashboard.hidden =
            true;
    }


    if (moderatorDashboard) {
        moderatorDashboard.hidden =
            true;
    }


    // Visitor

    if (!currentUser) {

        if (loginPanel) {

            loginPanel.hidden =
                false;
        }


        return;
    }


    // Member

    if (isMember()) {

        memberDashboard.hidden =
            false;


        const welcome =
            document.getElementById(
                "member-welcome"
            );


        if (welcome) {

            welcome.textContent =
                `Welcome, ${currentUser.name}.`;
        }


        renderMyListings();

        renderFavorites();

        renderPurchases();

        renderMemberInquiries();


        return;
    }


    // Moderator

    if (isModerator()) {

        moderatorDashboard.hidden =
            false;


        renderReportedListings();
    }
}


// ============================================================
// DASHBOARD HELPER
// ============================================================

function makeDashboardItem(
    title,
    lines = []
) {

    const item =
        createElement(
            "article",
            "dashboard-item"
        );


    const content =
        createElement(
            "div",
            "dashboard-item-content"
        );


    content.appendChild(
        createElement(
            "h3",
            "",
            title
        )
    );


    lines.forEach(
        ({
            text,
            className = ""
        }) => {

            content.appendChild(
                createElement(
                    "p",
                    className,
                    text
                )
            );

        }
    );


    item.appendChild(
        content
    );


    return {
        item,
        content
    };
}


// ============================================================
// MY LISTINGS
// ============================================================

function renderMyListings() {

    const container =
        document.getElementById(
            "my-listings"
        );


    if (
        !container ||
        !isMember()
    ) {
        return;
    }


    container.replaceChildren();


    const owned =
        listings.filter(
            (listing) =>

                String(
                    listing.ownerId
                ) ===
                String(
                    currentUser.id
                )
        );


    if (!owned.length) {

        container.appendChild(
            createElement(
                "p",
                "empty-message",
                "You have not created any listings yet."
            )
        );


        return;
    }


    owned.forEach(
        (listing) => {

            const { item } =
                makeDashboardItem(
                    listing.title,
                    [
                        {
                            text:
                                `${listing.categoryName} • ${listing.status.toUpperCase()}`
                        },
                        {
                            text:
                                `€${listing.price}`,

                            className:
                                "price-small"
                        }
                    ]
                );


            const actions =
                createElement(
                    "div",
                    "dashboard-item-actions"
                );


            const view =
                createElement(
                    "a",
                    "secondary-button",
                    "View"
                );


            view.href =
                "details.html?id=" +
                encodeURIComponent(
                    listing.id
                );


            const edit =
                createElement(
                    "a",
                    "secondary-button",
                    "Edit"
                );


            edit.href =
                "sell.html?id=" +
                encodeURIComponent(
                    listing.id
                );


            const remove =
                createElement(
                    "button",
                    "danger-button",
                    "Delete"
                );


            remove.type =
                "button";


            remove.addEventListener(
                "click",

                async () => {

                    if (
                        !confirm(
                            `Delete "${listing.title}"?`
                        )
                    ) {
                        return;
                    }


                    const deleted =
                        await deleteListingFromCloud(
                            listing.id
                        );


                    if (deleted) {

                        renderMyListings();
                    }
                }
            );


            actions.append(
                view,
                edit,
                remove
            );


            item.appendChild(
                actions
            );


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// FAVORITES
// ============================================================

function renderFavorites() {

    const container =
        document.getElementById(
            "favorite-listings"
        );


    if (
        !container ||
        !isMember()
    ) {
        return;
    }


    container.replaceChildren();


    const favoriteListings =
        favorites

            .filter(
                (favorite) =>

                    String(
                        favorite.userId
                    ) ===
                    String(
                        currentUser.id
                    )
            )

            .map(
                (favorite) =>

                    getListingById(
                        favorite.listingId
                    )
            )

            .filter(Boolean);


    if (
        !favoriteListings.length
    ) {

        container.appendChild(
            createElement(
                "p",
                "empty-message",
                "You have no favorite listings."
            )
        );


        return;
    }


    favoriteListings.forEach(
        (listing) => {

            const { item } =
                makeDashboardItem(
                    listing.title,
                    [
                        {
                            text:
                                `€${listing.price}`,

                            className:
                                "price-small"
                        }
                    ]
                );


            const actions =
                createElement(
                    "div",
                    "dashboard-item-actions"
                );


            const view =
                createElement(
                    "a",
                    "secondary-button",
                    "View"
                );


            view.href =
                "details.html?id=" +
                encodeURIComponent(
                    listing.id
                );


            const remove =
                createElement(
                    "button",
                    "secondary-button",
                    "Remove"
                );


            remove.type =
                "button";


            remove.addEventListener(
                "click",

                () => {

                    toggleFavorite(
                        listing.id
                    );


                    renderFavorites();
                }
            );


            actions.append(
                view,
                remove
            );


            item.appendChild(
                actions
            );


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// PURCHASE HISTORY
// ============================================================

function renderPurchases() {

    const container =
        document.getElementById(
            "purchase-list"
        );


    if (
        !container ||
        !isMember()
    ) {
        return;
    }


    container.replaceChildren();


    const purchases =
        orders.filter(
            (order) =>

                String(
                    order.buyerId
                ) ===
                String(
                    currentUser.id
                )
        );


    if (!purchases.length) {

        container.appendChild(
            createElement(
                "p",
                "empty-message",
                "You have not purchased any accounts yet."
            )
        );


        return;
    }


    purchases.forEach(
        (order) => {

            const { item } =
                makeDashboardItem(
                    order.title,
                    [
                        {
                            text:
                                `Seller: ${order.seller}`
                        },
                        {
                            text:
                                `€${order.price}`,

                            className:
                                "price-small"
                        }
                    ]
                );


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// MEMBER INQUIRIES
// ============================================================

function renderMemberInquiries() {

    const container =
        document.getElementById(
            "member-inquiries"
        );


    if (
        !container ||
        !isMember()
    ) {
        return;
    }


    container.replaceChildren();


    const ownedIds =
        listings

            .filter(
                (listing) =>

                    String(
                        listing.ownerId
                    ) ===
                    String(
                        currentUser.id
                    )
            )

            .map(
                (listing) =>
                    Number(
                        listing.id
                    )
            );


    const received =
        inquiries.filter(
            (inquiry) =>

                ownedIds.includes(
                    Number(
                        inquiry.listingId
                    )
                )

                &&

                !inquiry.dismissed
        );


    if (!received.length) {

        container.appendChild(
            createElement(
                "p",
                "empty-message",
                "No active inquiries."
            )
        );


        return;
    }


    received.forEach(
        (inquiry) => {

            const listing =
                getListingById(
                    inquiry.listingId
                );


            const { item } =
                makeDashboardItem(
                    listing
                        ? listing.title
                        : "Unknown Listing",
                    [
                        {
                            text:
                                `From: ${inquiry.senderName}`
                        },
                        {
                            text:
                                inquiry.email
                        },
                        {
                            text:
                                inquiry.message,

                            className:
                                "inquiry-message-text"
                        }
                    ]
                );


            const dismiss =
                createElement(
                    "button",
                    "secondary-button",
                    "Dismiss"
                );


            dismiss.type =
                "button";


            dismiss.addEventListener(
                "click",

                () => {

                    inquiry.dismissed =
                        true;


                    saveInquiries();


                    renderMemberInquiries();
                }
            );


            item.appendChild(
                dismiss
            );


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// MODERATOR REPORTED LISTINGS
// ============================================================

function renderReportedListings() {

    const container =
        document.getElementById(
            "reported-listings"
        );


    if (
        !container ||
        !isModerator()
    ) {
        return;
    }


    container.replaceChildren();


    const reported =
        listings.filter(
            (listing) =>
                listing.reported
        );


    if (!reported.length) {

        container.appendChild(
            createElement(
                "p",
                "empty-message",
                "There are no reported listings."
            )
        );


        return;
    }


    reported.forEach(
        (listing) => {

            const { item } =
                makeDashboardItem(
                    listing.title,
                    [
                        {
                            text:
                                `Report reason: ${listing.reportReason}`
                        },
                        {
                            text:
                                `€${listing.price}`,

                            className:
                                "price-small"
                        }
                    ]
                );


            const actions =
                createElement(
                    "div",
                    "dashboard-item-actions"
                );


            const view =
                createElement(
                    "a",
                    "secondary-button",
                    "View"
                );


            view.href =
                "details.html?id=" +
                encodeURIComponent(
                    listing.id
                );


            const clear =
                createElement(
                    "button",
                    "secondary-button",
                    "Clear Report"
                );


            clear.type =
                "button";


            clear.addEventListener(
                "click",

                () => {

                    listing.reported =
                        false;


                    listing.reportReason =
                        "";


                    saveListings();


                    renderReportedListings();
                }
            );


            const remove =
                createElement(
                    "button",
                    "danger-button",
                    "Remove Listing"
                );


            remove.type =
                "button";


            remove.addEventListener(
                "click",

                () => {

                    if (
                        !confirm(
                            "Moderator: permanently remove this listing?"
                        )
                    ) {
                        return;
                    }


                    removeListingById(
                        listing.id
                    );


                    renderReportedListings();
                }
            );


            actions.append(
                view,
                clear,
                remove
            );


            item.appendChild(
                actions
            );


            container.appendChild(
                item
            );

        }
    );
}


// ============================================================
// START APPLICATION
// ============================================================

document.addEventListener(
    "DOMContentLoaded",

    async () => {

        await syncCurrentUser();
        await loadListingsFromCloud();


        initializeAuthHeader();

        initializeLoginPage();

        initializeRegisterPage();

        initializeHomepage();

        initializeSellPage();

        initializeDetailsPage();

        initializeDashboardPage();

    }
);