import Stripe from "stripe";
import { getFirebaseAdminServices } from "../../../lib/firebase-admin";

export const runtime = "nodejs";

function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

export async function POST(request) {
  const authorization = request.headers.get("authorization") || "";
  const token = authorization.startsWith("Bearer ")
    ? authorization.slice("Bearer ".length)
    : "";

  if (!token) {
    return jsonError("Please sign in before starting checkout.", 401);
  }

  let body;

  try {
    body = await request.json();
  } catch {
    return jsonError("The checkout request was not valid JSON.", 400);
  }

  const plan = body?.plan;
  const planPriceIds = {
    premium: process.env.STRIPE_PREMIUM_PRICE_ID,
    "premium-plus": process.env.STRIPE_PREMIUM_PLUS_PRICE_ID,
  };

  if (!Object.prototype.hasOwnProperty.call(planPriceIds, plan)) {
    return jsonError("Choose a valid subscription plan.", 400);
  }

  const priceId = planPriceIds[plan];

  if (!priceId) {
    return jsonError(
      "Set STRIPE_PREMIUM_PRICE_ID and STRIPE_PREMIUM_PLUS_PRICE_ID in your server environment.",
      503,
    );
  }

  if (!process.env.STRIPE_SECRET_KEY || !process.env.APP_URL) {
    return jsonError(
      "Set STRIPE_SECRET_KEY and APP_URL in your server environment before using checkout.",
      503,
    );
  }

  let adminServices;

  try {
    adminServices = getFirebaseAdminServices();
  } catch (error) {
    return jsonError(error.message, 503);
  }

  let firebaseUser;

  try {
    firebaseUser = await adminServices.auth.verifyIdToken(token);
  } catch {
    return jsonError("Your sign-in expired. Please log in again.", 401);
  }

  let tooManyCheckoutRequests = false;

  try {
    const now = Date.now();
    const rateLimitRef = adminServices.db
      .collection("_checkoutRateLimits")
      .doc(firebaseUser.uid);

    await adminServices.db.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(rateLimitRef);
      const previousWindow = snapshot.exists
        ? snapshot.data().startedAt
        : null;
      const isWithinWindow =
        typeof previousWindow === "number" && now - previousWindow < 60_000;
      const attempts =
        isWithinWindow && typeof snapshot.data().attempts === "number"
          ? snapshot.data().attempts
          : 0;

      if (attempts >= 3) {
        tooManyCheckoutRequests = true;
        return;
      }

      transaction.set(rateLimitRef, {
        startedAt: isWithinWindow ? previousWindow : now,
        attempts: attempts + 1,
      });
    });
  } catch (error) {
    console.error("Could not check the Stripe checkout request limit:", error.message);
    return jsonError("Checkout is temporarily unavailable. Please try again.", 503);
  }

  if (tooManyCheckoutRequests) {
    return jsonError("Please wait a minute before trying checkout again.", 429);
  }

  let appUrl;

  try {
    const configuredUrl = new URL(process.env.APP_URL);

    if (
      configuredUrl.protocol !== "https:" &&
      configuredUrl.hostname !== "localhost"
    ) {
      return jsonError("APP_URL must use HTTPS outside local development.", 503);
    }

    appUrl = configuredUrl.origin;
  } catch {
    return jsonError("APP_URL must be a valid website URL.", 503);
  }

  try {
    const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
    const subscriptionData = {
      metadata: {
        firebaseUid: firebaseUser.uid,
        plan,
      },
    };

    if (plan === "premium-plus") {
      subscriptionData.trial_period_days = 7;
    }

    const session = await stripe.checkout.sessions.create({
      mode: "subscription",
      line_items: [{ price: priceId, quantity: 1 }],
      success_url: `${appUrl}/settings?checkout=success`,
      cancel_url: `${appUrl}/choose-plan?checkout=canceled`,
      client_reference_id: firebaseUser.uid,
      customer_email: firebaseUser.email || undefined,
      metadata: {
        firebaseUid: firebaseUser.uid,
        plan,
      },
      subscription_data: subscriptionData,
    });

    if (!session.url) {
      return jsonError("Stripe did not return a checkout link.", 502);
    }

    return Response.json({ url: session.url });
  } catch (error) {
    console.error("Could not create Stripe Checkout session:", error.message);
    return jsonError(
      "Stripe could not start checkout. Check your Stripe secret key and price IDs.",
      502,
    );
  }
}
