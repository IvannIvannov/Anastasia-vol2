import { useEffect } from "react";

interface UseRevealOnScrollOptions {
  selector: string;
  threshold?: number;
}

const useRevealOnScroll = ({
  selector,
  threshold = 0.12,
}: UseRevealOnScrollOptions) => {
  useEffect(() => {
    const elements = document.querySelectorAll(selector);

    if (elements.length === 0) {
      return;
    }

    const prefersReducedMotion = window.matchMedia(
      "(prefers-reduced-motion: reduce)",
    ).matches;

    if (prefersReducedMotion || !("IntersectionObserver" in window)) {
      elements.forEach((element) => {
        element.classList.add("show");
      });

      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) {
            return;
          }

          entry.target.classList.add("show");

          observer.unobserve(entry.target);
        });
      },
      {
        threshold,
      },
    );

    elements.forEach((element) => {
      if (!element.classList.contains("show")) {
        observer.observe(element);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [selector, threshold]);
};

export default useRevealOnScroll;
