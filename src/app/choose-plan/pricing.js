"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { ErrorNotice, SiteFooter } from "@/app/components";
import { useAuth } from "@/app/providers";

const planIcons = {
  document: (
    <path d="M6 2h8l5 5v15H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Zm7 1.5V8h4.5M8 13h8M8 17h5" />
  ),
  plant: (
    <path d="M12 21v-8M5 21h14v-4a3 3 0 0 0-3-3H8a3 3 0 0 0-3 3v4ZM12 13C12 8 8 6 3 6c0 5 3 7 9 7Zm0 0c0-5 4-8 9-8 0 6-3 8-9 8Z" />
  ),
  handshake: (
    <path d="M2 7h3l4-2 3 2 3-2 4 2h3v8h-3l-4 3-3-1-3 1-4-3H2V7Zm6 3 4 4m-2-5 5 5" />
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
  const { user, openAuthModal, isPremium, subscriptionPlan } = useAuth();
  const [selectedPlan, setSelectedPlan] = useState("premium-plus");
  const [openFaq, setOpenFaq] = useState(0);
  const [errorMessage, setErrorMessage] = useState("");
  const [isCheckingOut, setIsCheckingOut] = useState(false);

  async function startCheckout() {
    setErrorMessage("");

    if (!user) {
      openAuthModal("/choose-plan");
      return;
    }

    setIsCheckingOut(true);

    try {
      const token = await user.getIdToken();
      const response = await fetch("/api/create-checkout-session", {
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
              <svg viewBox="0 0 24 24" aria-hidden="true">
                {planIcons[feature.icon]}
              </svg>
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
            disabled={isCheckingOut || isPremium}
            onClick={startCheckout}
          >
            {isCheckingOut
              ? "Opening secure checkout..."
              : isPremium
                ? "You are already subscribed"
                : selectedPlan === "premium-plus"
                  ? "Start your free 7-day trial"
                  : "Start your first month"}
          </button>
          <p>
            {selectedPlan === "premium-plus"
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
