import React, { createContext, useCallback, useContext, useEffect, useState } from "react";

// Dark is the default. The choice is saved in localStorage and applied as
// <html data-theme="dark|light">; every colour in the CSS reads from variables
// defined per theme, so switching is one attribute change, not a re-render
// of styles. public/index.html applies the saved theme before React loads.
const STORAGE_KEY = "theme";
const META_COLORS = { dark: "#0a0a0a", light: "#f4f4f5" };

const readInitialTheme = () => {
  const current = document.documentElement.getAttribute("data-theme");
  return current === "light" ? "light" : "dark";
};

const ThemeContext = createContext({ theme: "dark", toggleTheme: () => {} });

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLORS[theme]);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch (e) {
      // Private mode / storage disabled: the theme still works for this visit.
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    const root = document.documentElement;
    // Animate colours only while switching (a permanent transition on every
    // element would slow down hovers and page loads).
    root.classList.add("theme-transition");
    window.setTimeout(() => root.classList.remove("theme-transition"), 400);
    setTheme((current) => (current === "dark" ? "light" : "dark"));
  }, []);

  return <ThemeContext.Provider value={{ theme, toggleTheme }}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => useContext(ThemeContext);
