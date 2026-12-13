import React from "react";
import { Outlet, useLocation } from "react-router-dom";
import Footer from "./Footer";
import Header from "./Header";
import { useTheme } from "../context/ThemeContext";
import useScrollReveal from "../hooks/useScrollReveal";

import { ToastContainer } from "react-toastify";
import "react-toastify/dist/ReactToastify.css";

const Layout = () => {
  const { theme } = useTheme();
  const { pathname } = useLocation();
  useScrollReveal(pathname);
  return (
    <>
      {/* Slow-moving colour glow behind every page (decorative). */}
      <div className="aurora" aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <Header />
      {/* Keyed by path, so each new page plays the fade-in once. */}
      <main id="main-content" key={pathname} className="page-enter" tabIndex={-1}>
        <Outlet />
      </main>
      <Footer />
      <ToastContainer
        position="top-right"
        autoClose={4000}
        newestOnTop
        closeOnClick
        pauseOnFocusLoss
        draggable
        pauseOnHover
        theme={theme === "dark" ? "dark" : "light"}
      />
    </>
  );
};

export default Layout;
