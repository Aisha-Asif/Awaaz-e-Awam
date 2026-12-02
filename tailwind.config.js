/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Brand palette: white ground, green as the main colour, mustard as the small accent that pops.
        // Page = near-white with a green tint; cards and the form being filled are pure white "sheets" on top.
        // Text colours keep 4.5:1 or better on both. Mustard is a fill/accent colour; use mustard-dark for text.
        ink: "#0E2A1C",
        "ink-2": "#08170F",
        paper: "#F5F9F6",
        "paper-card": "#FFFFFF",
        "paper-subtle": "#EAF3ED",
        line: "#DDE8E1",
        "line-strong": "#B9CCC0",
        brand: "#1B7A47",
        "brand-light": "#E3F3E9",
        "brand-hover": "#145C35",
        leaf: "#2E9C5E",
        "leaf-light": "#E6F5EC",
        "leaf-hover": "#1E6B41",
        mustard: "#E3A82B",
        "mustard-light": "#FDF4DC",
        "mustard-hover": "#C98F14",
        "mustard-dark": "#8A6200",
        alert: "#B42318",
        "alert-light": "#FDECEA",
        "alert-hover": "#8F1C13",
        text: "#0F1F17",
        "text-muted": "#4A5D52",
        "on-ink": "#F2F8F4",
        "on-ink-muted": "#B9D3C3",
      },
      fontFamily: {
        // One family for Latin text. It was designed for legibility, which matters for low-vision and novice readers.
        display: ['"Plus Jakarta Sans"', '"Atkinson Hyperlegible Next"', "system-ui", "sans-serif"],
        body: ['"Atkinson Hyperlegible Next"', "system-ui", "sans-serif"],
        urdu: ['"Noto Nastaliq Urdu"', "serif"],
      },
      borderRadius: {
        card: "16px",
        pill: "9999px",
      },
      boxShadow: {
        soft: "0 1px 2px rgba(14, 42, 28, 0.04), 0 8px 24px -8px rgba(14, 42, 28, 0.10)",
        float: "0 2px 4px rgba(14, 42, 28, 0.04), 0 24px 48px -16px rgba(14, 42, 28, 0.18)",
      },
      animation: {
        "pulse-subtle": "pulse 2.5s cubic-bezier(0.4, 0, 0.6, 1) infinite",
        "wave-bar": "waveBar 1.2s ease-in-out infinite alternate",
      },
      keyframes: {
        waveBar: {
          "0%": { transform: "scaleY(0.3)" },
          "100%": { transform: "scaleY(1.0)" },
        },
      },
    },
  },
  plugins: [],
};
