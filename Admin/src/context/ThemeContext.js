import React, { createContext, useContext, useEffect, useState } from "react";
import { ConfigProvider, theme as antdTheme } from "antd";

// Same idea as the storefront: the theme lives on <html data-theme>, set
// before first paint by the inline script in public/index.html, and React
// keeps it in sync. The admin has no animations, so there is no fade on switch.
const STORAGE_KEY = "admin-theme";
const META_COLORS = { dark: "#0a0a0a", light: "#f4f4f5" };

const ThemeContext = createContext({ theme: "dark", toggleTheme: () => {} });

const readInitialTheme = () =>
  document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";

// Ant Design reads its colours from these tokens, so every antd component
// (Table, Menu, Select, Modal, Steps...) follows the same black/white palette.
const antdConfig = (mode) => {
  const dark = mode === "dark";
  return {
    algorithm: dark ? antdTheme.darkAlgorithm : antdTheme.defaultAlgorithm,
    token: {
      colorPrimary: dark ? "#fafafa" : "#0a0a0a",
      colorInfo: dark ? "#fafafa" : "#0a0a0a",
      colorLink: dark ? "#ffffff" : "#0a0a0a",
      colorTextLightSolid: dark ? "#0a0a0a" : "#ffffff",
      colorBgLayout: dark ? "#0a0a0a" : "#f4f4f5",
      colorBgContainer: dark ? "#141414" : "#ffffff",
      colorBgElevated: dark ? "#1a1a1a" : "#ffffff",
      colorBorder: dark ? "#454545" : "#a1a1aa",
      colorBorderSecondary: dark ? "#2e2e2e" : "#d4d4d8",
      colorText: dark ? "#ededed" : "#0a0a0a",
      colorTextSecondary: dark ? "#a1a1aa" : "#52525b",
      colorSuccess: dark ? "#4ade80" : "#15803d",
      colorError: dark ? "#f87171" : "#b91c1c",
      colorWarning: dark ? "#facc15" : "#b45309",
      borderRadius: 10,
      fontFamily: '"Inter", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif',
      motion: false, // no animations anywhere in the admin
    },
    components: {
      // antd 5.6 token names (newer versions renamed these).
      Layout: {
        colorBgHeader: dark ? "#141414" : "#ffffff",
        colorBgBody: dark ? "#0a0a0a" : "#f4f4f5",
        colorBgTrigger: dark ? "#1a1a1a" : "#f4f4f5",
      },
      Menu: {
        itemBg: dark ? "#111111" : "#ffffff",
        subMenuItemBg: dark ? "#0d0d0d" : "#f7f7f8",
        itemColor: dark ? "#d4d4d8" : "#27272a",
        itemHoverColor: dark ? "#ffffff" : "#000000",
        itemHoverBg: dark ? "#1f1f1f" : "#f4f4f5",
        itemSelectedBg: dark ? "#fafafa" : "#0a0a0a",
        itemSelectedColor: dark ? "#0a0a0a" : "#ffffff",
        itemActiveBg: dark ? "#242424" : "#ececee",
      },
      Table: {
        colorFillAlter: dark ? "#1a1a1a" : "#f7f7f8",
      },
    },
  };
};

export const ThemeProvider = ({ children }) => {
  const [theme, setTheme] = useState(readInitialTheme);

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", META_COLORS[theme]);
    try {
      localStorage.setItem(STORAGE_KEY, theme);
    } catch {
      // Private mode / storage disabled: the theme still works for this visit.
    }
  }, [theme]);

  const toggleTheme = () => setTheme((t) => (t === "dark" ? "light" : "dark"));

  return (
    <ThemeContext.Provider value={{ theme, toggleTheme }}>
      <ConfigProvider theme={antdConfig(theme)}>{children}</ConfigProvider>
    </ThemeContext.Provider>
  );
};

export const useTheme = () => useContext(ThemeContext);
