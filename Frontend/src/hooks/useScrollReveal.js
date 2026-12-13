import { useEffect } from "react";
import { prefersReducedMotion } from "../utils/motion";

// Sections fade and slide up the first time they scroll into view.
// One IntersectionObserver watches every <section> of the current page
// (no animation library). It "fails open": a section only gets the hidden
// starting style from the .reveal class this hook adds, so anything it
// doesn't handle (reduced motion, very old browsers, sections that appear
// later) is simply shown as normal.
const useScrollReveal = (pageKey) => {
  useEffect(() => {
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) return undefined;
    const sections = document.querySelectorAll("#main-content section");
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -40px 0px" }
    );
    sections.forEach((section) => {
      section.classList.add("reveal");
      observer.observe(section);
    });
    return () => observer.disconnect();
  }, [pageKey]);
};

export default useScrollReveal;
