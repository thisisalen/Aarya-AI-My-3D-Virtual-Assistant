/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
        "./components/**/*.{js,ts,jsx,tsx}",
        "./App.tsx"
    ],
    theme: {
        extend: {
            colors: {
                theme: {
                    400: 'rgb(var(--theme-400) / <alpha-value>)',
                    500: 'rgb(var(--theme-500) / <alpha-value>)',
                    600: 'rgb(var(--theme-600) / <alpha-value>)',
                    glow: 'rgb(var(--theme-glow))', // Kept for compat, but usually <alpha-value> handles it
                }
            }
        },
    },
    plugins: [],
}
