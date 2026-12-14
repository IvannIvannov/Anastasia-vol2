import { useState } from "react";

import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import MoreAbout from "../MoreAbout/MoreAbout";

import useRevealOnScroll from "../../hooks/useRevealOnScroll";

import "./About.css";

const aboutImage =
  "https://res.cloudinary.com/dznyfk4z6/image/upload/f_auto,q_auto,c_limit,w_1200/v1797239251/IMG_2705_r5sdpa.jpg";

const aboutImageMobile =
  "https://res.cloudinary.com/dznyfk4z6/image/upload/f_auto,q_auto,c_limit,w_640/v1797239251/IMG_2705_r5sdpa.jpg";

const About = () => {
  const [showMore, setShowMore] = useState(false);

  const shouldReduceMotion = useReducedMotion();

  useRevealOnScroll({
    selector: ".about .fade-up",
    threshold: 0.15,
  });

  const handleCloseMoreAbout = () => {
    setShowMore(false);
  };

  return (
    <>
      <section id="about" className="about" aria-labelledby="about-title">
        <div className="about__header fade-up">
          <p className="about__label">About</p>
        </div>

        <div className="about__layout">
          <div className="about__image-wrapper fade-up">
            <img
              src={aboutImage}
              srcSet={`
                ${aboutImageMobile} 640w,
                ${aboutImage} 1200w
              `}
              sizes="(max-width: 768px) 100vw, 50vw"
              alt="Portrait of Anastasia Paskaleva"
              className="about__image"
              loading="lazy"
              decoding="async"
            />
          </div>

          <div className="about__content">
            <h2 id="about-title" className="about__title fade-up">
              Ideas shaped
              <br />
              into something visual.
            </h2>

            <div className="about__text fade-up">
              <p>
                I&apos;m Anastasia — a creative working across video editing,
                graphic design, UGC creation and social media.
              </p>

              <p>
                I love turning ideas into content that feels polished, natural
                and true to the brand behind it. For me, the details matter —
                from the first concept to the final frame.
              </p>
            </div>

            <button
              type="button"
              className="about__link fade-up"
              onClick={() => setShowMore((current) => !current)}
              aria-expanded={showMore}
              aria-controls="more-about-section"
            >
              <span>{showMore ? "Show less" : "More about me"}</span>

              <span className="about__link-arrow" aria-hidden="true">
                ↓
              </span>
            </button>
          </div>
        </div>
      </section>

      <AnimatePresence
        initial={false}
        onExitComplete={() => {
          document.getElementById("services")?.scrollIntoView({
            behavior: shouldReduceMotion ? "auto" : "smooth",
            block: "start",
          });
        }}
      >
        {showMore && (
          <motion.div
            id="more-about-section"
            key="more-about"
            initial={{
              height: 0,
            }}
            animate={{
              height: "auto",
            }}
            exit={{
              height: 0,
            }}
            transition={{
              height: {
                duration: shouldReduceMotion ? 0 : 0.75,
                ease: [0.22, 1, 0.36, 1],
              },
            }}
            style={{
              overflow: "hidden",
            }}
          >
            <MoreAbout onClose={handleCloseMoreAbout} />
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default About;
