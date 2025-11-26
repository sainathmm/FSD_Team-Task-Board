/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: '#0079bf',
                secondary: '#ebecf0',
                dark: '#172b4d',
            }
        },
    },
    plugins: [],
    darkMode: 'class',
}
