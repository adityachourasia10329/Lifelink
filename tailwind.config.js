/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./public/index.html",
    "./public/app.js"
  ],
  theme: {
    extend: {
      colors: {
        whitewash: {
          DEFAULT: "#EBE7E2",
          light: "#F7F4F0",
          alt: "#E2DCD5",
          border: "#D2C8BE",
          strong: "#B8ABA0"
        },
        espresso: {
          DEFAULT: "#38180A",
          dark: "#250F06",
          muted: "#624234",
          cocoa: "#8E4C2E"
        },
        bougainvillea: {
          DEFAULT: "#D8389A",
          btn: "#C42886",
          hover: "#A81F72",
          text: "#9E1C6B",
          plum: "#6D3856"
        }
      },
      fontFamily: {
        serif: ["Georgia", '"Iowan Old Style"', '"Palatino Linotype"', "Palatino", '"Times New Roman"', "serif"],
        sans: ["ui-sans-serif", "-apple-system", "BlinkMacSystemFont", '"Segoe UI"', "Roboto", '"Helvetica Neue"', "Arial", "sans-serif"]
      }
    }
  },
  plugins: []
};
