// Small animation helpers. Everything here animates only transform and
// opacity (cheap for the browser: no layout work), and does nothing for
// people who asked their OS for reduced motion.

export const prefersReducedMotion = () =>
  typeof window !== "undefined" &&
  window.matchMedia &&
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

const MAX_TILT = 6; // degrees

// Card tilt + spotlight that follows the mouse. The handler only writes CSS
// variables; the CSS (signature.css) turns them into a transform and a
// radial-gradient "light" under the cursor.
export const onTiltMove = (e) => {
  if (e.pointerType !== "mouse" || prefersReducedMotion()) return;
  const card = e.currentTarget;
  const rect = card.getBoundingClientRect();
  const x = (e.clientX - rect.left) / rect.width; // 0..1
  const y = (e.clientY - rect.top) / rect.height;
  card.style.setProperty("--mx", `${(x * 100).toFixed(1)}%`);
  card.style.setProperty("--my", `${(y * 100).toFixed(1)}%`);
  card.style.setProperty("--ry", `${((x - 0.5) * MAX_TILT * 2).toFixed(2)}deg`);
  card.style.setProperty("--rx", `${((0.5 - y) * MAX_TILT * 2).toFixed(2)}deg`);
};

export const onTiltLeave = (e) => {
  const card = e.currentTarget;
  card.style.setProperty("--rx", "0deg");
  card.style.setProperty("--ry", "0deg");
};

// A dot flies in an arc from `fromEl` to the cart icon in the header.
// Resolves when it lands (or at once with reduced motion / no cart icon), so
// the caller can wait for it before navigating.
export const flyToCart = (fromEl) =>
  new Promise((resolve) => {
    const target = document.querySelector("[data-cart-target]");
    if (!fromEl || !target || prefersReducedMotion() || !document.body.animate) {
      resolve();
      return;
    }
    const from = fromEl.getBoundingClientRect();
    const to = target.getBoundingClientRect();
    const startX = from.left + from.width / 2;
    const startY = from.top + from.height / 2;
    const dx = to.left + to.width / 2 - startX;
    const dy = to.top + to.height / 2 - startY;

    const dot = document.createElement("span");
    dot.className = "fly-dot";
    dot.style.left = `${startX - 9}px`;
    dot.style.top = `${startY - 9}px`;
    document.body.appendChild(dot);

    const animation = dot.animate(
      [
        { transform: "translate(0, 0) scale(1)", opacity: 1 },
        { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 120}px) scale(1.3)`, opacity: 1, offset: 0.5 },
        { transform: `translate(${dx}px, ${dy}px) scale(0.4)`, opacity: 0.6 },
      ],
      { duration: 700, easing: "cubic-bezier(0.5, 0, 0.3, 1)" }
    );
    const done = () => {
      dot.remove();
      target.animate(
        [{ transform: "scale(1)" }, { transform: "scale(1.25)" }, { transform: "scale(1)" }],
        { duration: 350, easing: "ease-out" }
      );
      resolve();
    };
    animation.onfinish = done;
    animation.oncancel = done;
  });
