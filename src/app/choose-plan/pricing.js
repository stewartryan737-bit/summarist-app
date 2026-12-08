"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ErrorNotice, SiteFooter } from "@/app/components";
import { useAuth } from "@/app/providers";

const planIcons = {
  plant: (
    <>
      <path d="M12 14C5.8 14 3 10.2 3 3c6.2 0 9 3.8 9 11Zm0 0C12 7.8 15.8 3 22 3c0 7.2-3.8 11-10 11Z" />
      <path d="M5 14h14l-1.5 8h-11L5 14Z" />
    </>
  ),
  handshake: (
    <>
      <path d="M1.5 8h3v8h-3zm18 0h3v8h-3z" />
      <path d="m4.5 9 3.9-3a2 2 0 0 1 2.3-.1l1.5 1 1.5-1a2 2 0 0 1 2.3.1L19.5 9v5.5l-3.8 3.7a1.7 1.7 0 0 1-2.4 0l-.5-.5-.6.5a1.7 1.7 0 0 1-2.4-.1l-.4-.4-.5.3a1.7 1.7 0 0 1-2.3-.1l-2.1-2V9Z" />
      <path
        d="M5 9v6m14-6v6m-11-4 3.6 2.8a1.2 1.2 0 0 0 1.6-.1l1.3-1.3m-3.6 1.2 1.2 1a1.2 1.2 0 0 0 1.6-.1l1.4-1.4"
        fill="none"
        stroke="#fff"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  ),
};

const planFeatures = [
  {
    icon: "document",
    text: (
      <>
        <strong>Key ideas in few min</strong> with many books to read
      </>
    ),
  },
  {
    icon: "plant",
    text: (
      <>
        <strong>3 million</strong> people growing with Summarist everyday
      </>
    ),
  },
  {
    icon: "handshake",
    text: (
      <>
        <strong>Precise recommendations</strong> collections curated by experts
      </>
    ),
  },
];

const planFaqs = [
  {
    question: "How does the free 7-day trial work?",
    answer:
      "Begin your complimentary 7-day trial with a Summarist annual membership. You are under no obligation to continue your subscription, and you will only be billed when the trial period expires. With Premium access, you can learn at your own pace and as frequently as you desire, and you may terminate your subscription prior to the conclusion of the 7-day free trial.",
  },
  {
    question:
      "Can I switch subscriptions from monthly to yearly, or yearly to monthly?",
    answer:
      "While an annual plan is active, it cannot be switched to a monthly plan. However, once the annual plan expires, you can choose a monthly plan instead. You can also change from a monthly plan to an annual plan at any time.",
  },
  {
    question: "What's included in the Premium plan?",
    answer:
      "Premium membership provides you with the ultimate Summarist experience, including unlimited book summaries, audio versions, and the ability to save titles to your library.",
  },
  {
    question: "Can I cancel during my trial or subscription?",
    answer:
      "You will not be charged if you cancel your trial before its conclusion. While you will not have complete access to the entire Summarist library, you can still enjoy the free titles available.",
  },
];

export function Pricing() {
  const { user, openAuthModal, isPremium, subscription, subscriptionPlan } =
    useAuth();
  const [selectedPlan, setSelectedPlan] = useState("premium-plus");
  const [openFaq, setOpenFaq] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);
  const isMockPaymentsEnabled =
    process.env.NODE_ENV !== "production" &&
    process.env.NEXT_PUBLIC_MOCK_PAYMENTS === "true";
  const canReplaceMockPlan = isMockPaymentsEnabled && subscription?.isMock;

  async function startCheckout() {
    setErrorMessage("");

    if (!user) {
      openAuthModal("/choose-plan");
      return;
    }

    setIsCheckingOut(true);

    try {
      const token = await user.getIdToken();
      const endpoint = isMockPaymentsEnabled
        ? "/api/mock-checkout-session"
        : "/api/create-checkout-session";
      const response = await fetch(endpoint, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: selectedPlan }),
      });
      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || "Checkout could not be started.");
      }

      if (!result.url) {
        throw new Error("Stripe did not return a checkout link.");
      }

      window.location.assign(result.url);
    } catch (error) {
      setErrorMessage(error.message);
      setIsCheckingOut(false);
    }
  }

  return (
    <div className="plan-page">
      <header className="plan-hero">
        <h1>Get unlimited access to many amazing books to read</h1>
        <p>Turn ordinary moments into amazing learning opportunities</p>
        <div className="plan-hero__image">
          <Image
            src="/images/pricing-top.png"
            alt=""
            width={860}
            height={722}
            priority
          />
        </div>
      </header>
      <div className="plan-content">
        <ul className="plan-features-row">
          {planFeatures.map((feature) => (
            <li key={feature.icon}>
              {feature.icon === "document" ? (
                <Image src="/file.svg" alt="" width={48} height={48} />
              ) : (
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  {planIcons[feature.icon]}
                </svg>
              )}
              <p>{feature.text}</p>
            </li>
          ))}
        </ul>
        <h2 className="plan-title">Choose the plan that fits you</h2>
        {isPremium && (
          <p className="notice notice--success">
            You already have{" "}
            {subscriptionPlan === "premium-plus" ? "Premium Plus" : "Premium"}.
          </p>
        )}
        {isMockPaymentsEnabled && (
          <p className="notice">
            Mock checkout is enabled for local testing. No payment will be
            taken.
          </p>
        )}
        <div className="plan-options" role="radiogroup" aria-label="Plan">
          <button
            className={`plan-card${selectedPlan === "premium-plus" ? " plan-card--active" : ""}`}
            type="button"
            role="radio"
            aria-checked={selectedPlan === "premium-plus"}
            onClick={() => setSelectedPlan("premium-plus")}
          >
            <span className="plan-card__radio" aria-hidden="true" />
            <span>
              <span className="plan-card__name">Premium Plus Yearly</span>
              <span className="plan-card__price">$99.99/year</span>
              <span className="plan-card__note">7-day free trial included</span>
            </span>
          </button>
          <div className="plan-or">
            <span>or</span>
          </div>
          <button
            className={`plan-card${selectedPlan === "premium" ? " plan-card--active" : ""}`}
            type="button"
            role="radio"
            aria-checked={selectedPlan === "premium"}
            onClick={() => setSelectedPlan("premium")}
          >
            <span className="plan-card__radio" aria-hidden="true" />
            <span>
              <span className="plan-card__name">Premium Monthly</span>
              <span className="plan-card__price">$9.99/month</span>
              <span className="plan-card__note">No trial included</span>
            </span>
          </button>
        </div>
        {errorMessage && <ErrorNotice>{errorMessage}</ErrorNotice>}
        <div className="plan-cta">
          <button
            className="btn"
            type="button"
            disabled={isCheckingOut || (isPremium && !canReplaceMockPlan)}
            onClick={startCheckout}
          >
            {isCheckingOut
              ? isMockPaymentsEnabled
                ? "Activating mock plan..."
                : "Opening secure checkout..."
              : isMockPaymentsEnabled
                ? "Simulate checkout success"
                : isPremium
                  ? "You are already subscribed"
                  : selectedPlan === "premium-plus"
                    ? "Start your free 7-day trial"
                    : "Start your first month"}
          </button>
          <p>
            {isMockPaymentsEnabled
              ? "Choose either plan and simulate checkout to activate it for local testing."
              : selectedPlan === "premium-plus"
                ? "Cancel your trial at any time before it ends, and you won't be charged."
                : "30-day money back guarantee, no questions asked."}
          </p>
        </div>
        <section className="plan-faq">
          {planFaqs.map((faq, index) => (
            <div
              className={`plan-faq__item${openFaq === index ? " is-open" : ""}`}
              key={faq.question}
            >
              <button
                className="plan-faq__question"
                type="button"
                aria-expanded={openFaq === index}
                onClick={() => setOpenFaq(openFaq === index ? -1 : index)}
              >
                <span>{faq.question}</span>
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="m5 9 7 7 7-7" />
                </svg>
              </button>
              {openFaq === index && (
                <p className="plan-faq__answer">{faq.answer}</p>
              )}
            </div>
          ))}
        </section>
      </div>
      <SiteFooter />
    </div>
  );
}
