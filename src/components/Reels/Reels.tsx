import { useEffect, useMemo, useRef, useState } from "react";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import useRevealOnScroll from "../../hooks/useRevealOnScroll";

import { categories, fallbackReels } from "./reelsData";

import type { Reel, ReelCategory } from "./reelsData";

import "./Reels.css";

const PAGE_SIZE = 8;

const Reels = () => {
  const [reels, setReels] = useState<Reel[]>(fallbackReels);

  const [activeCategory, setActiveCategory] = useState<ReelCategory | null>(
    null,
  );

  const [playingVideo, setPlayingVideo] = useState<string | null>(null);

  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const [catalogUnavailable, setCatalogUnavailable] = useState(false);

  const videoRefs = useRef<Record<string, HTMLVideoElement | null>>({});

  const activeVideoRef = useRef<string | null>(null);

  const manuallyPausedRef = useRef<string | null>(null);

  const shouldReduceMotion = useReducedMotion();

  useRevealOnScroll({
    selector: ".reels .fade-up",
    threshold: 0.1,
  });

  useEffect(() => {
    const controller = new AbortController();

    const loadCatalog = async () => {
      try {
        const response = await fetch("/api/reels", {
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error("Catalog unavailable");
        }

        const data = (await response.json()) as {
          reels: Reel[];
        };

        if (!Array.isArray(data.reels)) {
          throw new Error("Invalid catalog");
        }

        if (!controller.signal.aborted) {
          setReels(data.reels);
        }
      } catch {
        if (!controller.signal.aborted) {
          setCatalogUnavailable(true);
        }
      }
    };

    void loadCatalog();

    return () => {
      controller.abort();
    };
  }, []);

  const categoryCounts = useMemo(() => {
    const counts = Object.fromEntries(
      categories.map(({ value }) => [value, 0]),
    ) as Record<ReelCategory, number>;

    reels.forEach((reel) => {
      counts[reel.category] += 1;
    });

    return counts;
  }, [reels]);

  const filteredReels = useMemo(() => {
    if (activeCategory) {
      return reels.filter((reel) => reel.category === activeCategory);
    }

    const featured = reels.filter((reel) => reel.featured);

    return featured.length ? featured : reels;
  }, [reels, activeCategory]);

  const visibleReels = useMemo(
    () => filteredReels.slice(0, visibleCount),
    [filteredReels, visibleCount],
  );

  const activeCategoryLabel = activeCategory
    ? categories.find(({ value }) => value === activeCategory)?.label
    : "Featured work";

  const stopAllVideos = () => {
    activeVideoRef.current = null;

    manuallyPausedRef.current = null;

    Object.values(videoRefs.current).forEach((video) => {
      video?.pause();
    });

    setPlayingVideo(null);
  };

  useEffect(() => {
    const currentVideoRefs = videoRefs.current;

    const handleVisibilityChange = () => {
      if (!document.hidden) {
        return;
      }

      activeVideoRef.current = null;

      Object.values(currentVideoRefs).forEach((video) => {
        video?.pause();
      });

      setPlayingVideo(null);
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);

      Object.values(currentVideoRefs).forEach((video) => {
        video?.pause();
      });
    };
  }, []);

  useEffect(() => {
    if (!("IntersectionObserver" in window)) {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting && entry.target instanceof HTMLVideoElement) {
          entry.target.pause();
        }
      });
    });

    Object.values(videoRefs.current).forEach((video) => {
      if (video) {
        observer.observe(video);
      }
    });

    return () => {
      observer.disconnect();
    };
  }, [visibleReels]);

  const playVideo = (video: HTMLVideoElement, reel: Reel) => {
    if (document.hidden) {
      return;
    }

    activeVideoRef.current = reel.id;

    Object.entries(videoRefs.current).forEach(([id, other]) => {
      if (id !== reel.id) {
        other?.pause();
      }
    });

    if (!video.hasAttribute("src")) {
      video.src = reel.video;
    }

    void video
      .play()
      .then(() => {
        if (activeVideoRef.current !== reel.id) {
          video.pause();
        }
      })
      .catch(() => {
        if (activeVideoRef.current === reel.id) {
          activeVideoRef.current = null;

          setPlayingVideo(null);
        }
      });
  };

  const toggleVideo = (video: HTMLVideoElement, reel: Reel) => {
    if (video.paused) {
      manuallyPausedRef.current = null;

      playVideo(video, reel);

      return;
    }

    manuallyPausedRef.current = reel.id;

    activeVideoRef.current = null;

    video.pause();
  };

  const handleCategoryChange = (category: ReelCategory | null) => {
    stopAllVideos();

    setVisibleCount(PAGE_SIZE);

    setActiveCategory((previous) => (previous === category ? null : category));
  };

  return (
    <section className="reels" id="reels" aria-labelledby="reels-title">
      <div className="reels__header fade-up">
        <p className="reels__label">Work</p>
      </div>

      <div className="reels__intro">
        <div className="fade-up">
          <span className="reels__eyebrow">Selected short-form work</span>

          <h2 id="reels-title" className="reels__title">
            Made to be watched.
          </h2>
        </div>

        <p className="reels__subtitle fade-up">
          A selection of reels I&apos;ve created across beauty, fashion,
          lifestyle, food, hospitality and branded content.
        </p>
      </div>

      <div className="reels__filters-wrapper fade-up">
        <div
          className="reels__filters"
          role="group"
          aria-label="Filter reels by category"
        >
          {categories.map((category) => {
            const count = categoryCounts[category.value];

            const isActive = activeCategory === category.value;

            return (
              <button
                key={category.value}
                type="button"
                className={`reels__filter ${
                  isActive ? "reels__filter--active" : ""
                }`}
                onClick={() => handleCategoryChange(category.value)}
                aria-pressed={isActive}
                aria-controls="reels-grid"
                aria-label={`${category.label}, ${count} ${
                  count === 1 ? "reel" : "reels"
                }`}
              >
                <span>{category.label}</span>

                <sup aria-hidden="true">{String(count).padStart(2, "0")}</sup>
              </button>
            );
          })}
        </div>
      </div>

      <div className="reels__current fade-up">
        <span aria-live="polite" aria-atomic="true">
          {activeCategoryLabel}
        </span>

        {activeCategory && (
          <button
            type="button"
            aria-controls="reels-grid"
            onClick={() => handleCategoryChange(null)}
          >
            Back to featured
          </button>
        )}
      </div>

      <motion.div
        id="reels-grid"
        layout={!shouldReduceMotion}
        className="reels__grid"
        role="list"
        aria-label={`${activeCategoryLabel}, ${visibleReels.length} projects`}
      >
        <AnimatePresence mode="popLayout" initial={false}>
          {visibleReels.map((reel, index) => {
            const isPlaying = playingVideo === reel.id;

            const categoryLabel = categories.find(
              ({ value }) => value === reel.category,
            )?.label;

            const titleId = `reel-title-${reel.id}`;

            const metaId = `reel-meta-${reel.id}`;

            return (
              <motion.article
                key={reel.id}
                layout={!shouldReduceMotion}
                className={`reel-card ${isPlaying ? "reel-card--playing" : ""}`}
                role="listitem"
                aria-labelledby={titleId}
                aria-describedby={metaId}
                initial={
                  shouldReduceMotion
                    ? false
                    : {
                        opacity: 0,
                        y: 16,
                        scale: 0.99,
                      }
                }
                animate={{
                  opacity: 1,
                  y: 0,
                  scale: 1,
                }}
                exit={
                  shouldReduceMotion
                    ? {
                        opacity: 0,
                      }
                    : {
                        opacity: 0,
                        y: 10,
                        scale: 0.99,
                      }
                }
                transition={{
                  duration: shouldReduceMotion ? 0 : 0.4,

                  delay: shouldReduceMotion ? 0 : Math.min(index * 0.03, 0.15),

                  ease: [0.22, 1, 0.36, 1],
                }}
              >
                <div className="reel-card__media">
                  <video
                    ref={(element) => {
                      videoRefs.current[reel.id] = element;
                    }}
                    className="reel-card__video"
                    poster={reel.poster}
                    muted
                    playsInline
                    loop
                    preload="none"
                    aria-label={`${reel.title} video`}
                    onPlay={() => {
                      setPlayingVideo(reel.id);
                    }}
                    onPause={() => {
                      if (activeVideoRef.current === reel.id) {
                        activeVideoRef.current = null;
                      }

                      setPlayingVideo((previous) =>
                        previous === reel.id ? null : previous,
                      );
                    }}
                    onMouseEnter={(event) => {
                      if (
                        !shouldReduceMotion &&
                        manuallyPausedRef.current !== reel.id &&
                        window.matchMedia("(hover: hover) and (pointer: fine)")
                          .matches
                      ) {
                        playVideo(event.currentTarget, reel);
                      }
                    }}
                    onMouseLeave={(event) => {
                      if (
                        window.matchMedia("(hover: hover) and (pointer: fine)")
                          .matches
                      ) {
                        if (activeVideoRef.current === reel.id) {
                          activeVideoRef.current = null;
                        }

                        event.currentTarget.pause();
                      }
                    }}
                    onClick={(event) => toggleVideo(event.currentTarget, reel)}
                  />

                  <button
                    className={`reel-card__control ${
                      isPlaying ? "reel-card__control--hidden" : ""
                    }`}
                    type="button"
                    aria-label={`${
                      isPlaying ? "Pause" : "Play"
                    } ${reel.title} video`}
                    aria-pressed={isPlaying}
                    onClick={() => {
                      const video = videoRefs.current[reel.id];

                      if (video) {
                        toggleVideo(video, reel);
                      }
                    }}
                  >
                    {isPlaying ? (
                      <span className="reel-card__pause" aria-hidden="true">
                        <span />
                        <span />
                      </span>
                    ) : (
                      <span className="reel-card__play" aria-hidden="true" />
                    )}
                  </button>

                  <span className="reel-card__index" aria-hidden="true">
                    {String(index + 1).padStart(2, "0")}
                  </span>
                </div>

                <div className="reel-card__info">
                  <div>
                    <h3 id={titleId}>{reel.title}</h3>

                    {reel.client && <p>{reel.client}</p>}
                  </div>

                  <span id={metaId} className="reel-card__category">
                    {categoryLabel}
                  </span>
                </div>
              </motion.article>
            );
          })}
        </AnimatePresence>
      </motion.div>

      {filteredReels.length > visibleCount && (
        <div className="reels__current">
          <button
            type="button"
            aria-controls="reels-grid"
            onClick={() => {
              setVisibleCount((count) => count + PAGE_SIZE);
            }}
          >
            Load more
          </button>
        </div>
      )}

      {visibleReels.length === 0 && (
        <p className="reels__empty" role="status">
          {catalogUnavailable
            ? "More work is temporarily unavailable."
            : "More work coming soon."}
        </p>
      )}
    </section>
  );
};

export default Reels;
