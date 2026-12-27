
/* =========================================
   FOLIOFORGE — SCRIPT.JS
   ========================================= */

const $ = id => document.getElementById(id);

const ACCOUNT_KEY = "folioforge_account";
const PORTFOLIO_KEY = "folioforge_data";

let registering = false;

let portfolio = {
    personal: {},
    education: [],
    skills: [],
    experience: [],
    projects: [],
    achievements: [],
    socials: {}
};

/* ---------- SAFE ELEMENT HELPERS ---------- */

function setText(id, value) {
    const element = $(id);
    if (element) element.textContent = value;
}

function showMessage(title, message) {
    setText("messageTitle", title);
    setText("messageText", message);

    $("messageModal")?.classList.remove("hidden");
}

function escapeHTML(value = "") {
    return String(value).replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#039;"
    })[char]);
}

function safeURL(value) {
    try {
        const url = new URL(value);
        return ["https:", "http:"].includes(url.protocol)
            ? url.href : "";
    } catch {
        return "";
    }
}

/* ---------- AUTHENTICATION ---------- */

function updateAuth() {
    setText("authTitle", registering
        ? "Create your account."
        : "Welcome back.");

    setText("authSubtitle", registering
        ? "Start building your professional portfolio."
        : "Sign in to continue building your portfolio.");

    $("nameField")?.classList.toggle("hidden", !registering);
    setText("switchText", registering
        ? "Already have an account?"
        : "Don't have an account?");

    setText("switchAuth", registering ? "Sign in" : "Create account");
    setText("authSubmit", registering ? "Create Account" : "Sign In");
}

$("switchAuth")?.addEventListener("click", () => {
    registering = !registering;
    setText("authMessage", "");
    updateAuth();
});

$("authForm")?.addEventListener("submit", event => {
    event.preventDefault();

    const email = $("authEmail").value.trim().toLowerCase();
    const password = $("authPassword").value;
    const name = $("ownerName")?.value.trim() || "";

    if (!email || !password) {
        setText("authMessage", "Please complete all required fields.");
        return;
    }

    if (registering) {
        if (!name) {
            setText("authMessage", "Please enter your name.");
            return;
        }

        const account = { name, email };

        try {
            localStorage.setItem(ACCOUNT_KEY, JSON.stringify({
                ...account,
                demoPassword: password
            }));

            sessionStorage.setItem("folioforge_logged_in", "true");
            openApp(account);
        } catch {
            setText("authMessage", "Could not save your demo account.");
        }

    } else {
        let account;

        try {
            account = JSON.parse(localStorage.getItem(ACCOUNT_KEY));
        } catch {
            account = null;
        }

        if (!account) {
            setText("authMessage", "Please create an account first.");
            return;
        }

        if (
            account.email !== email ||
            account.demoPassword !== password
        ) {
            setText("authMessage", "Incorrect email or password.");
            return;
        }

        sessionStorage.setItem("folioforge_logged_in", "true");
        openApp(account);
    }
});

function openApp(account) {
    $("authScreen")?.classList.add("hidden");
    $("app")?.classList.remove("hidden");

    setText("sidebarName", account.name);
    setText("sidebarAvatar", account.name.charAt(0).toUpperCase());

    if ($("settingsName")) $("settingsName").value = account.name;
    if ($("settingsEmail")) $("settingsEmail").value = account.email;

    loadPortfolio();
    fillForm();
    renderAll();
    showPage("dashboard");
}

$("logoutBtn")?.addEventListener("click", () => {
    sessionStorage.removeItem("folioforge_logged_in");

    $("app")?.classList.add("hidden");
    $("authScreen")?.classList.remove("hidden");
    $("authForm")?.reset();

    showMessage("Signed out", "You have signed out successfully.");
});

/* ---------- PAGE NAVIGATION ---------- */

function showPage(id) {
    const target = $(id);

    if (!target || !target.classList.contains("page")) return;

    document.querySelectorAll(".page").forEach(page => {
        page.classList.toggle("active", page === target);
    });

    document.querySelectorAll("[data-page]").forEach(button => {
        button.classList.toggle("active", button.dataset.page === id);
    });

    const names = {
        dashboard: "Dashboard",
        editor: "Portfolio Editor",
        preview: "Live Preview",
        settings: "Settings"
    };

    setText("pageHeading", names[id] || "Dashboard");
    setText("breadcrumbPage", names[id] || "Dashboard");

    if (id === "preview") renderPreview();
}

document.querySelectorAll("[data-page]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.page));
});

document.querySelectorAll("[data-go]").forEach(button => {
    button.addEventListener("click", () => showPage(button.dataset.go));
});

/* ---------- STORAGE ---------- */

function savePortfolio() {
    try {
        localStorage.setItem(PORTFOLIO_KEY, JSON.stringify(portfolio));
        return true;
    } catch {
        showMessage("Storage full", "Your browser could not save this information.");
        return false;
    }
}

function loadPortfolio() {
    try {
        const data = JSON.parse(localStorage.getItem(PORTFOLIO_KEY));

        if (data && typeof data === "object") {
            portfolio = {
                personal: data.personal || {},
                education: Array.isArray(data.education) ? data.education : [],
                skills: Array.isArray(data.skills) ? data.skills : [],
                experience: Array.isArray(data.experience) ? data.experience : [],
                projects: Array.isArray(data.projects) ? data.projects : [],
                achievements: Array.isArray(data.achievements) ? data.achievements : [],
                socials: data.socials || {}
            };
        }
    } catch (error) {
        console.error("Portfolio loading error:", error);
    }
}

/* ---------- DYNAMIC ENTRIES ---------- */

function addEntry(containerId, fields, data = {}) {
    const container = $(containerId);
    if (!container) return;

    const entry = document.createElement("div");
    entry.className = "dynamic-entry";

    fields.forEach(field => {
        const group = document.createElement("div");
        group.className = "form-group";

        const label = document.createElement("label");
        label.textContent = field.label;

        const input = document.createElement(
            field.type === "textarea" ? "textarea" : "input"
        );

        if (field.type !== "textarea") {
            input.type = field.type || "text";
        }

        input.dataset.field = field.name;
        input.placeholder = field.placeholder || "";
        input.value = data[field.name] || "";

        group.append(label, input);
        entry.appendChild(group);
    });

    const remove = document.createElement("button");
    remove.type = "button";
    remove.className = "remove-entry";
    remove.textContent = "Remove Entry";

    remove.addEventListener("click", () => {
        entry.remove();
    });

    entry.appendChild(remove);
    container.appendChild(entry);
}

const educationFields = [
    { name: "institution", label: "School / Institution", placeholder: "Institution name" },
    { name: "qualification", label: "Qualification", placeholder: "Degree or class" },
    { name: "field", label: "Field of Study", placeholder: "Field of study" },
    { name: "start", label: "Start Year", placeholder: "2024" },
    { name: "end", label: "End Year", placeholder: "2028 or Present" }
];

const experienceFields = [
    { name: "role", label: "Role / Position", placeholder: "Your position" },
    { name: "organization", label: "Organization", placeholder: "Company name" },
    { name: "start", label: "Start Date", placeholder: "January 2026" },
    { name: "end", label: "End Date", placeholder: "Present" },
    { name: "description", label: "Description", type: "textarea", placeholder: "Describe your work..." }
];

const projectFields = [
    { name: "name", label: "Project Name", placeholder: "Project name" },
    { name: "category", label: "Category", placeholder: "Web Development" },
    { name: "link", label: "Project Link", type: "url", placeholder: "https://example.com" },
    { name: "description", label: "Description", type: "textarea", placeholder: "Describe your project..." }
];

const achievementFields = [
    { name: "title", label: "Achievement", placeholder: "Achievement title" },
    { name: "organization", label: "Awarded By", placeholder: "Organization" },
    { name: "date", label: "Date", placeholder: "2026" },
    { name: "description", label: "Description", type: "textarea", placeholder: "More details..." }
];

function addEducation(data = {}) {
    addEntry("educationList", educationFields, data);
}

function addExperience(data = {}) {
    addEntry("experienceList", experienceFields, data);
}

function addProject(data = {}) {
    addEntry("projectsList", projectFields, data);
}

function addAchievement(data = {}) {
    addEntry("achievementsList", achievementFields, data);
}

$("addEducation")?.addEventListener("click", () => addEducation());
$("addExperience")?.addEventListener("click", () => addExperience());
$("addProject")?.addEventListener("click", () => addProject());
$("addAchievement")?.addEventListener("click", () => addAchievement());

function collectEntries(id) {
    return [...($(id)?.querySelectorAll(".dynamic-entry") || [])]
        .map(entry => {
            const item = {};

            entry.querySelectorAll("[data-field]").forEach(input => {
                item[input.dataset.field] = input.value.trim();
            });

            return item;
        })
        .filter(item => Object.values(item).some(Boolean));
}

/* ---------- SKILLS ---------- */

function renderSkills() {
    const container = $("skillTags");
    if (!container) return;

    container.innerHTML = "";

    portfolio.skills.forEach((skill, index) => {
        const tag = document.createElement("div");
        tag.className = "skill-tag";

        const name = document.createElement("span");
        name.textContent = skill;

        const remove = document.createElement("button");
        remove.type = "button";
        remove.textContent = "×";
        remove.setAttribute("aria-label", "Remove " + skill);

        remove.addEventListener("click", () => {
            portfolio.skills.splice(index, 1);
            renderSkills();
            savePortfolio();
            updateDashboard();
        });

        tag.append(name, remove);
        container.appendChild(tag);
    });
}

function addSkill() {
    const input = $("skillInput");
    if (!input) return;

    const skill = input.value.trim();
    if (!skill) return;

    if (portfolio.skills.some(item =>
        item.toLowerCase() === skill.toLowerCase()
    )) {
        showMessage("Already added", "This skill is already in your list.");
        return;
    }

    portfolio.skills.push(skill);
    input.value = "";

    renderSkills();
    savePortfolio();
    updateDashboard();
}

$("addSkill")?.addEventListener("click", addSkill);

$("skillInput")?.addEventListener("keydown", event => {
    if (event.key === "Enter") {
        event.preventDefault();
        addSkill();
    }
});

/* ---------- FORM COLLECTION ---------- */

function collectPortfolio() {
    portfolio.personal = {
        name: $("fullName")?.value.trim() || "",
        title: $("professionalTitle")?.value.trim() || "",
        email: $("email")?.value.trim() || "",
        location: $("location")?.value.trim() || "",
        image: $("profileImage")?.value.trim() || "",
        about: $("about")?.value.trim() || ""
    };

    portfolio.education = collectEntries("educationList");
    portfolio.experience = collectEntries("experienceList");
    portfolio.projects = collectEntries("projectsList");
    portfolio.achievements = collectEntries("achievementsList");

    portfolio.socials = {
        linkedin: $("linkedin")?.value.trim() || "",
        github: $("github")?.value.trim() || "",
        website: $("website")?.value.trim() || ""
    };
}

function fillForm() {
    const p = portfolio.personal;

    const fields = {
        fullName: p.name,
        professionalTitle: p.title,
        email: p.email,
        location: p.location,
        profileImage: p.image,
        about: p.about,
        linkedin: portfolio.socials.linkedin,
        github: portfolio.socials.github,
        website: portfolio.socials.website
    };

    Object.entries(fields).forEach(([id, value]) => {
        if ($(id)) $(id).value = value || "";
    });

    const containers = [
        ["educationList", portfolio.education, addEducation],
        ["experienceList", portfolio.experience, addExperience],
        ["projectsList", portfolio.projects, addProject],
        ["achievementsList", portfolio.achievements, addAchievement]
    ];

    containers.forEach(([id, data, creator]) => {
        if ($(id)) {
            $(id).innerHTML = "";
            data.forEach(item => creator(item));
        }
    });

    renderSkills();
}

/* ---------- SAVE ---------- */

$("portfolioForm")?.addEventListener("submit", event => {
    event.preventDefault();

    collectPortfolio();

    if (savePortfolio()) {
        renderAll();
        showMessage("Portfolio saved!", "Your changes have been saved in this browser.");
    }
});

/* ---------- DASHBOARD ---------- */

function updateDashboard() {
    setText("projectCount", portfolio.projects.length);
    setText("skillCount", portfolio.skills.length);
    setText("educationCount", portfolio.education.length);
    setText("experienceCount", portfolio.experience.length);
}

/* ---------- PREVIEW ---------- */

function renderPreview() {
    const preview = $("portfolioPreview");
    if (!preview) return;

    const p = portfolio.personal;

    const section = (title, content) => content ? `
        <section style="margin-top:35px;">
            <h2 style="border-bottom:1px solid #eae7e0;padding-bottom:10px;margin-bottom:18px;">
                ${title}
            </h2>
            ${content}
        </section>` : "";

    const education = portfolio.education.map(item => `
        <div style="margin-bottom:20px;">
            <h3>${escapeHTML(item.qualification)}</h3>
            <strong>${escapeHTML(item.institution)}</strong>
            <p style="color:#999;">${escapeHTML(item.field)} · ${escapeHTML(item.start)} – ${escapeHTML(item.end)}</p>
        </div>
    `).join("");

    const experience = portfolio.experience.map(item => `
        <div style="margin-bottom:20px;">
            <h3>${escapeHTML(item.role)}</h3>
            <strong>${escapeHTML(item.organization)}</strong>
            <p style="color:#999;">${escapeHTML(item.start)} – ${escapeHTML(item.end)}</p>
            <p>${escapeHTML(item.description)}</p>
        </div>
    `).join("");

    const projects = portfolio.projects.map(item => {
        const link = safeURL(item.link);

        return `
            <div style="padding:18px;border:1px solid #eae7e0;border-radius:10px;margin-bottom:12px;">
                <p style="color:#c75d2b;font-size:12px;">${escapeHTML(item.category)}</p>
                <h3>${escapeHTML(item.name)}</h3>
                <p>${escapeHTML(item.description)}</p>
                ${link ? `<a href="${escapeHTML(link)}" target="_blank" rel="noopener noreferrer">View Project →</a>` : ""}
            </div>
        `;
    }).join("");

    const skills = portfolio.skills.map(skill => `
        <span style="display:inline-block;padding:8px 12px;margin:4px;background:#fff0e6;color:#c75d2b;border-radius:6px;">
            ${escapeHTML(skill)}
        </span>
    `).join("");

    const achievements = portfolio.achievements.map(item => `
        <div style="margin-bottom:18px;">
            <h3>${escapeHTML(item.title)}</h3>
            <p>${escapeHTML(item.organization)} · ${escapeHTML(item.date)}</p>
            <p>${escapeHTML(item.description)}</p>
        </div>
    `).join("");

    const socials = Object.entries(portfolio.socials)
        .filter(([, value]) => safeURL(value))
        .map(([name, value]) => `
            <a style="color:#c75d2b;margin-right:15px;"
               href="${escapeHTML(safeURL(value))}"
               target="_blank" rel="noopener noreferrer">
                ${escapeHTML(name)}
            </a>
        `).join("");

    const image = safeURL(p.image);

    preview.innerHTML = `
        <div style="max-width:850px;margin:auto;padding:45px 30px;font-family:Arial,sans-serif;color:#292722;">
            ${image ? `<img src="${escapeHTML(image)}" alt="Profile" style="width:100px;height:100px;border-radius:50%;object-fit:cover;">` : ""}
            <p style="color:#c75d2b;margin-top:20px;font-weight:bold;">${escapeHTML(p.title || "PORTFOLIO")}</p>
            <h1 style="font-size:42px;margin:8px 0;">${escapeHTML(p.name || "Your Name")}</h1>
            <p style="color:#888;">${escapeHTML(p.location)} ${p.email ? " · " + escapeHTML(p.email) : ""}</p>
            <p style="margin-top:20px;line-height:1.8;">${escapeHTML(p.about)}</p>
            ${section("Education", education)}
            ${section("Experience", experience)}
            ${section("Projects", projects)}
            ${section("Skills", skills)}
            ${section("Achievements", achievements)}
            ${section("Connect", socials)}
            <footer style="margin-top:40px;color:#999;border-top:1px solid #eae7e0;padding-top:15px;">
                Created with FolioForge.
            </footer>
        </div>
    `;
}

/* ---------- SETTINGS ---------- */

$("saveSettings")?.addEventListener("click", () => {
    const name = $("settingsName").value.trim();

    if (!name) {
        showMessage("Missing name", "Please enter your name.");
        return;
    }

    try {
        const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY) || "{}");
        account.name = name;

        localStorage.setItem(ACCOUNT_KEY, JSON.stringify(account));

        setText("sidebarName", name);
        setText("sidebarAvatar", name.charAt(0).toUpperCase());

        showMessage("Settings saved", "Your name has been updated.");
    } catch {
        showMessage("Error", "Could not save your settings.");
    }
});

/* ---------- COPY LINK ---------- */

$("copyPortfolioLink")?.addEventListener("click", () => {
    showMessage(
        "Not published yet",
        "This is a local preview. Publishing will need a hosting setup."
    );
});

/* ---------- MODAL ---------- */

$("messageOkBtn")?.addEventListener("click", () => {
    $("messageModal")?.classList.add("hidden");
});

$("messageModal")?.addEventListener("click", event => {
    if (event.target === $("messageModal")) {
        $("messageModal").classList.add("hidden");
    }
});

/* ---------- RENDER ---------- */

function renderAll() {
    renderSkills();
    renderPreview();
    updateDashboard();
}

/* ---------- START ---------- */

function initializeApp() {
    updateAuth();

    if (
        sessionStorage.getItem("folioforge_logged_in") === "true"
    ) {
        try {
            const account = JSON.parse(localStorage.getItem(ACCOUNT_KEY));

            if (account) {
                openApp(account);
            }
        } catch (error) {
            console.error("Account loading error:", error);
        }
    }
}

initializeApp();
