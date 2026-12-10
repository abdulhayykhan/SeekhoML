import "@testing-library/jest-dom/vitest";

/**
 * jsdom has no IntersectionObserver, but Framer Motion whileInView needs
 * one. This small mock reports every observed element as intersecting
 * right away, so scroll animations render in their final state in tests.
 * It does not change production behaviour, where the browser provides
 * the real observer.
 */
if (typeof window !== "undefined" && !("IntersectionObserver" in window)) {
  class MockIntersectionObserver {
    private callback: IntersectionObserverCallback;

    constructor(callback: IntersectionObserverCallback) {
      this.callback = callback;
    }

    observe(target: Element) {
      this.callback(
        [
          {
            boundingClientRect: target.getBoundingClientRect(),
            intersectionRatio: 1,
            intersectionRect: target.getBoundingClientRect(),
            isIntersecting: true,
            rootBounds: null,
            target,
            time: Date.now(),
          } as IntersectionObserverEntry,
        ],
        this as unknown as IntersectionObserver,
      );
    }

    unobserve() {}

    disconnect() {}

    takeRecords(): IntersectionObserverEntry[] {
      return [];
    }
  }

  const scope = window as unknown as Record<string, unknown>;
  scope.IntersectionObserver =
    MockIntersectionObserver as unknown as typeof IntersectionObserver;
}
