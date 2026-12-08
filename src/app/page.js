"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useAuth } from "./providers";

const iconPaths = {
  fileText: (
    <>
      <path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 1.5V8h4.5" />
      <path
        d="M8 12h8M8 16h8M8 8h1"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
      />
    </>
  ),
  bulb: (
    <path d="M12 2a7 7 0 0 0-4.5 12.36c.9.76 1.5 1.73 1.5 2.64h6c0-.91.6-1.88 1.5-2.64A7 7 0 0 0 12 2Zm-3 17h6v1H9v-1Zm1 3h4v-1h-4v1Z" />
  ),
  audio: (
    <>
      <path d="M4 9v6h4l5 4V5L8 9H4Z" />
      <path
        d="M16 9a5 5 0 0 1 0 6m2-9a9 9 0 0 1 0 12"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
      />
    </>
  ),
  star: (
    <path d="m12 2 3.09 6.26 6.91 1-5 4.87 1.18 6.87L12 17.76l-6.18 3.24L7 14.13 2 9.26l6.91-1L12 2Z" />
  ),
  starHalf: (
    <>
      <path d="M12 2v15.76l-6.18 3.24L7 14.13 2 9.26l6.91-1L12 2Z" />
      <path
        d="m12 2 3.09 6.26 6.91 1-5 4.87 1.18 6.87L12 17.76l-6.18 3.24L7 14.13 2 9.26l6.91-1L12 2Z"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
    </>
  ),
  crown: (
    <path d="m2 7 5 4 5-7 5 7 5-4-2 13H4L2 7Zm3.7 11h12.6l.9-6-3.8 3-4.4-6.16L6.6 15l-3.5-2.8.6 5.8Z" />
  ),
  leaf: (
    <path
      d="M20 3C10 3 4 5 4 14c0 3 2 5 5 5 8 0 11-7 11-16ZM4 22c1-5 4-9 10-12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  ),
};

function Icon({ name }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 24 24" fill="currentColor">
      {iconPaths[name]}
    </svg>
  );
}

const features = [
  {
    icon: "fileText",
    title: "Read or listen",
    description: "Save time by getting the core ideas from the best books.",
  },
  {
    icon: "bulb",
    title: "Find your next read",
    description: "Explore book lists and personalized recommendations.",
  },
  {
    icon: "audio",
    title: "Briefcasts",
    description: "Gain valuable insights from briefcasts",
  },
];

const reviews = [
  {
    name: "Hanna M.",
    text: (
      <>
        This app has been a <b>game-changer</b> for me! It&apos;s saved me so
        much time and effort in reading and comprehending books. Highly
        recommend it to all book lovers.
      </>
    ),
  },
  {
    name: "David B.",
    text: (
      <>
        I love this app! It provides <b>concise and accurate summaries</b> of
        books in a way that is easy to understand. It&apos;s also very
        user-friendly and intuitive.
      </>
    ),
  },
  {
    name: "Nathan S.",
    text: (
      <>
        This app is a great way to get the main takeaways from a book without
        having to read the entire thing.{" "}
        <b>The summaries are well-written and informative.</b> Definitely worth
        downloading.
      </>
    ),
  },
  {
    name: "Ryan R.",
    text: (
      <>
        If you&apos;re a busy person who{" "}
        <b>loves reading but doesn&apos;t have the time</b> to read every book
        in full, this app is for you! The summaries are thorough and provide a
        great overview of the book&apos;s content.
      </>
    ),
  },
];

const footerGroups = [
  {
    title: "Actions",
    links: ["Summarist Magazine", "Cancel Subscription", "Help", "Contact us"],
  },
  {
    title: "Useful Links",
    links: [
      "Pricing",
      "Summarist Business",
      "Gift Cards",
      "Authors & Publishers",
    ],
  },
  {
    title: "Company",
    links: ["About", "Careers", "Partners", "Code of Conduct"],
  },
  {
    title: "Other",
    links: ["Sitemap", "Legal Notice", "Terms of Service", "Privacy Policies"],
  },
];

function Stat({ number, children }) {
  return (
    <div className="statistics__data">
      <div className="statistics__data--number">{number}</div>
      <div className="statistics__data--title">{children}</div>
    </div>
  );
}

export default function Home() {
  const { openAuthModal, user } = useAuth();
  const router = useRouter();
  const [activeHeading, setActiveHeading] = useState(0);

  useEffect(() => {
    const timer = setInterval(() => {
      setActiveHeading((current) => (current + 1) % 6);
    }, 2400);

    return () => clearInterval(timer);
  }, []);

  function openApp() {
    if (user) {
      router.push("/for-you");
    } else {
      openAuthModal("/for-you");
    }
  }

  return (
    <main>
      <nav className="nav" aria-label="Main navigation">
        <div className="nav__wrapper">
          <figure className="nav__img--mask">
            <Image
              className="nav__img"
              src="/images/summarist-logo.png"
              alt="Summarist"
              width={495}
              height={114}
              priority
            />
          </figure>
          <ul className="nav__list--wrapper">
            <li className="nav__list nav__list--login">
              <button type="button" onClick={openApp}>
                {user ? "Open app" : "Login"}
              </button>
            </li>
            <li className="nav__list nav__list--mobile">About</li>
            <li className="nav__list nav__list--mobile">Contact</li>
            <li className="nav__list nav__list--mobile">Help</li>
          </ul>
        </div>
      </nav>

      <section id="landing">
        <div className="container">
          <div className="row">
            <div className="landing__wrapper">
              <div className="landing__content">
                <h1 className="landing__content__title">
                  Gain more knowledge <br className="remove--tablet" />
                  in less time
                </h1>
                <p className="landing__content__subtitle">
                  Great summaries for busy people,
                  <br className="remove--tablet" />
                  individuals who barely have time to read,
                  <br className="remove--tablet" />
                  and even people who don&apos;t like to read.
                </p>
                <button
                  className="btn home__cta--btn"
                  type="button"
                  onClick={openApp}
                >
                  {user ? "Go to your books" : "Login"}
                </button>
              </div>
              <figure className="landing__image--mask">
                <Image
                  src="/images/login-illustration.png"
                  alt=""
                  width={779}
                  height={740}
                  priority
                />
              </figure>
            </div>
          </div>
        </div>
      </section>

      <section id="features">
        <div className="container">
          <div className="row">
            <h2 className="section__title">Understand books in few minutes</h2>
            <div className="features__wrapper">
              {features.map((feature) => (
                <div className="features" key={feature.title}>
                  <div className="features__icon">
                    <Icon name={feature.icon} />
                  </div>
                  <h3 className="features__title">{feature.title}</h3>
                  <p className="features__sub--title">{feature.description}</p>
                </div>
              ))}
            </div>

            <div className="statistics__wrapper">
              <div className="statistics__content--header">
                <div
                  className={`statistics__heading${activeHeading === 0 ? " statistics__heading--active" : ""}`}
                >
                  Enhance your knowledge
                </div>
                <div
                  className={`statistics__heading${activeHeading === 1 ? " statistics__heading--active" : ""}`}
                >
                  Achieve greater success
                </div>
                <div
                  className={`statistics__heading${activeHeading === 2 ? " statistics__heading--active" : ""}`}
                >
                  Improve your health
                </div>
                <div
                  className={`statistics__heading${activeHeading === 3 ? " statistics__heading--active" : ""}`}
                >
                  Develop better parenting skills
                </div>
                <div
                  className={`statistics__heading${activeHeading === 4 ? " statistics__heading--active" : ""}`}
                >
                  Increase happiness
                </div>
                <div
                  className={`statistics__heading${activeHeading === 5 ? " statistics__heading--active" : ""}`}
                >
                  Be the best version of yourself!
                </div>
              </div>
              <div className="statistics__content--details">
                <Stat number="93%">
                  of Summarist members <b>significantly increase</b> reading
                  frequency.
                </Stat>
                <Stat number="96%">
                  of Summarist members <b>establish better</b> habits.
                </Stat>
                <Stat number="90%">
                  have made <b>significant positive</b> change to their lives.
                </Stat>
              </div>
            </div>

            <div className="statistics__wrapper">
              <div className="statistics__content--details statistics__content--details-second">
                <Stat number="91%">
                  of Summarist members <b>report feeling more productive</b>{" "}
                  after incorporating the service into their daily routine.
                </Stat>
                <Stat number="94%">
                  of Summarist members have <b>noticed an improvement</b> in
                  their overall comprehension and retention of information.
                </Stat>
                <Stat number="88%">
                  of Summarist members <b>feel more informed</b> about current
                  events and industry trends since using the platform.
                </Stat>
              </div>
              <div className="statistics__content--header statistics__content--header-second">
                <div
                  className={`statistics__heading${activeHeading === 0 ? " statistics__heading--active" : ""}`}
                >
                  Expand your learning
                </div>
                <div
                  className={`statistics__heading${activeHeading === 1 ? " statistics__heading--active" : ""}`}
                >
                  Accomplish your goals
                </div>
                <div
                  className={`statistics__heading${activeHeading === 2 ? " statistics__heading--active" : ""}`}
                >
                  Strengthen your vitality
                </div>
                <div
                  className={`statistics__heading${activeHeading === 3 ? " statistics__heading--active" : ""}`}
                >
                  Become a better caregiver
                </div>
                <div
                  className={`statistics__heading${activeHeading === 4 ? " statistics__heading--active" : ""}`}
                >
                  Improve your mood
                </div>
                <div
                  className={`statistics__heading${activeHeading === 5 ? " statistics__heading--active" : ""}`}
                >
                  Maximize your abilities
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="reviews">
        <div className="row">
          <div className="container">
            <h2 className="section__title">What our members say</h2>
            <div className="reviews__wrapper">
              {reviews.map((review) => (
                <article className="review" key={review.name}>
                  <div className="review__header">
                    <div className="review__name">{review.name}</div>
                    <div
                      className="review__stars"
                      role="img"
                      aria-label="5 out of 5 stars"
                    >
                      <Icon name="star" />
                      <Icon name="star" />
                      <Icon name="star" />
                      <Icon name="star" />
                      <Icon name="star" />
                    </div>
                  </div>
                  <div className="review__body">{review.text}</div>
                </article>
              ))}
            </div>
            <div className="reviews__btn--wrapper">
              <button
                className="btn home__cta--btn"
                type="button"
                onClick={openApp}
              >
                {user ? "Go to your books" : "Login"}
              </button>
            </div>
          </div>
        </div>
      </section>

      <section id="numbers">
        <div className="container">
          <div className="row">
            <h2 className="section__title">Start growing with Summarist now</h2>
            <div className="numbers__wrapper">
              <div className="numbers">
                <div className="numbers__icon">
                  <Icon name="crown" />
                </div>
                <div className="numbers__title">3 Million</div>
                <div className="numbers__sub--title">
                  Downloads on all platforms
                </div>
              </div>
              <div className="numbers">
                <div className="numbers__icon numbers__star--icon">
                  <Icon name="star" />
                  <Icon name="star" />
                  <Icon name="star" />
                  <Icon name="star" />
                  <Icon name="starHalf" />
                </div>
                <div className="numbers__title">4.5 Stars</div>
                <div className="numbers__sub--title">
                  Average ratings on iOS and Google Play
                </div>
              </div>
              <div className="numbers">
                <div className="numbers__icon">
                  <Icon name="leaf" />
                </div>
                <div className="numbers__title">97%</div>
                <div className="numbers__sub--title">
                  Of Summarist members create a better reading habit
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <footer id="footer">
        <div className="container">
          <div className="row">
            <div className="footer__top--wrapper">
              {footerGroups.map((group) => (
                <div className="footer__block" key={group.title}>
                  <h2 className="footer__link--title">{group.title}</h2>
                  <ul>
                    {group.links.map((link) => (
                      <li className="footer__link--wrapper" key={link}>
                        <span className="footer__link">{link}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
            <div className="footer__copyright--wrapper">
              <div className="footer__copyright">
                Copyright &copy; 2023 Summarist.
              </div>
            </div>
          </div>
        </div>
      </footer>
    </main>
  );
}
