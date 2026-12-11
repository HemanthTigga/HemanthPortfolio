import React, { createContext, useContext, useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { themeWave } from "../lib/themeWave";

const ThemeContext = createContext({ theme: "dark", toggle: () => {} });

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(() => {
    // Always default to dark. Only respect saved preference if user has explicitly toggled.
    if (typeof window === "undefined") return "dark";
    const saved = localStorage.getItem("theme-explicit");
    if (saved === "light" || saved === "dark") return saved;
    return "dark";
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "dark") {
      root.classList.add("dark");
    } else {
      root.classList.remove("dark");
    }
    localStorage.setItem("theme-explicit", theme);
  }, [theme]);

  // toggle(event): the wave starts at the clicked button. Without an event it just switches.
  const toggle = (evt) => {
    const next = theme === "dark" ? "light" : "dark";
    const el = evt?.currentTarget;
    if (!el?.getBoundingClientRect) {
      setTheme(next);
      return;
    }
    const r = el.getBoundingClientRect();
    themeWave(r.left + r.width / 2, r.top + r.height / 2, () => {
      document.documentElement.classList.toggle("dark", next === "dark");
      flushSync(() => setTheme(next));
    });
  };

  return (
    <ThemeContext.Provider value={{ theme, toggle, setTheme }}>
      {children}
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
