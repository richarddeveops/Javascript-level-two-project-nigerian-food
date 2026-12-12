function loadTheme() {
    let savedTheme = localStorage.getItem("theme");
    let themeToggle = document.getElementById("theme-toggle");

    if (savedTheme === "dark") {
        themeToggle.checked = true;
    } else {
        themeToggle.checked = false;
    }
}

function saveTheme() {
    let themeToggle = document.getElementById("theme-toggle");

    if (themeToggle.checked) {
        localStorage.setItem("theme", "dark");
    } else {
        localStorage.setItem("theme", "light");
    }
}
