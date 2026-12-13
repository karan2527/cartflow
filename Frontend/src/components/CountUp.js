import React, { useEffect, useRef, useState } from "react";
import { prefersReducedMotion } from "../utils/motion";

// Counts from 0 up to `value` once the number is on screen.
const CountUp = ({ value = 0, duration = 1200, suffix = "" }) => {
  const ref = useRef(null);
  const [shown, setShown] = useState(0);

  useEffect(() => {
    const end = Number(value) || 0;
    if (prefersReducedMotion() || !("IntersectionObserver" in window)) {
      setShown(end);
      return undefined;
    }
    let frame;
    const run = () => {
      const start = performance.now();
      const tick = (now) => {
        const progress = Math.min((now - start) / duration, 1);
        const eased = 1 - Math.pow(1 - progress, 3); // ease-out
        setShown(Math.round(end * eased));
        if (progress < 1) frame = requestAnimationFrame(tick);
      };
      frame = requestAnimationFrame(tick);
    };
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        run();
        observer.disconnect();
      }
    });
    if (ref.current) observer.observe(ref.current);
    return () => {
      observer.disconnect();
      cancelAnimationFrame(frame);
    };
  }, [value, duration]);

  return (
    <span ref={ref}>
      {shown.toLocaleString("en-IN")}
      {suffix}
    </span>
  );
};

export default CountUp;
