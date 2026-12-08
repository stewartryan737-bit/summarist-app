"use client";

import Image from "next/image";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ErrorNotice, LoadingPage } from "@/app/components";
import { useAuth } from "@/app/providers";

export function Settings() {
  const {
    user,
    authLoading,
    openAuthModal,
    subscription,
    subscriptionPlan,
    firebaseError,
  } = useAuth();
  const searchParams = useSearchParams();
  const checkout = searchParams.get("checkout");
  const mockCheckout = searchParams.get("mock") === "true";

  if (authLoading) {
    return <LoadingPage title="Loading your account..." />;
  }

  if (!user) {
    return (
      <div className="screen settings-logged-out">
        <Image
          src="/images/security-illustration.png"
          alt=""
          width={300}
          height={260}
        />
        <h1>Your account settings</h1>
        <p>Log in to see your subscription and account details.</p>
        <button className="btn" onClick={() => openAuthModal("/settings")}>
          Log in
        </button>
        {firebaseError && <ErrorNotice>{firebaseError}</ErrorNotice>}
      </div>
    );
  }

  return (
    <div className="screen settings-screen">
      <div className="screen-heading">
        <p className="eyebrow">Your account</p>
        <h1>Settings</h1>
        <p>Manage your Summarist account and subscription.</p>
      </div>
      {checkout === "success" && (
        <p className="notice notice--success">
          {mockCheckout
            ? "Mock checkout completed. Your plan is active for this local test."
            : "Checkout completed. Your plan will update as soon as Stripe confirms it."}
        </p>
      )}
      {checkout === "canceled" && (
        <p className="notice">
          Checkout was canceled. You have not been charged.
        </p>
      )}
      {firebaseError && <ErrorNotice>{firebaseError}</ErrorNotice>}
      <section className="settings-card">
        <h2>Subscription</h2>
        <div className="settings-card__row">
          <div>
            <p className="muted-copy">Current plan</p>
            <p className="settings-card__value">
              {subscriptionPlan === "premium-plus"
                ? "Premium Plus"
                : subscriptionPlan === "premium"
                  ? "Premium"
                  : "Basic"}
            </p>
          </div>
          <span
            className={`status-pill${subscription?.status ? " status-pill--active" : ""}`}
          >
            {subscription?.status || "No active subscription"}
          </span>
        </div>
        {subscription?.currentPeriodEnd && (
          <p className="settings-card__note">
            Current period ends{" "}
            {new Date(subscription.currentPeriodEnd).toLocaleDateString()}.
          </p>
        )}
        {subscriptionPlan === "basic" && (
          <Link className="btn settings-card__button" href="/choose-plan">
            Upgrade your plan
          </Link>
        )}
      </section>
      <section className="settings-card">
        <h2>Account details</h2>
        <p className="muted-copy">Email address</p>
        <p className="settings-card__value">
          {user.isAnonymous ? "Guest account" : user.email}
        </p>
        <p className="settings-card__note">
          {user.isAnonymous
            ? "Create an account to keep your library when you switch devices."
            : "Your account is secured by Firebase Authentication."}
        </p>
      </section>
    </div>
  );
}
