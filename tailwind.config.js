// tailwind.config.js
module.exports = {
    content: [
        "./src/**/*.{js,jsx,ts,tsx}",
    ],
    theme: {
        extend: {
            fontSize: {
                title: ["40px", {lineHeight: "1.2"}],
                h2: ["32px", {lineHeight: "1.25"}],
                "field-value": ["20px", {lineHeight: "1.4"}],
                body: ["18px", {lineHeight: "1.5"}],
                "field-label": ["16px", {lineHeight: "1.5"}],
                "text-button": ["18px", {lineHeight: "1.4"}],
                "navbar-enabled": ["22px", {lineHeight: "1.3"}],
                "navbar-normal": ["22px", {lineHeight: "1.3"}],
                "table-title": ["18px", {lineHeight: "1.5"}],
                "table-body": ["18px", {lineHeight: "1.5"}],
            },
            fontWeight: {
                regular: 400,
                medium: 500,
                bold: 700,
            },
        },
    },
    plugins: [],
};
