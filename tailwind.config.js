module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      colors: {
        cream: "#efeee9",
      },
      fontFamily: {
        // Hero only. Do not override sans/serif: the rest of the site depends on them.
        hn: ['"Helvetica Neue ME"', "Helvetica", "Arial", "sans-serif"],
      },
    },
  },
  plugins: [],
};
