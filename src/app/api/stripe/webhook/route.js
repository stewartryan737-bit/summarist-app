import Stripe from "stripe";
import { getFirebaseAdminServices } from "../../../../lib/firebase-admin";

export const runtime = "nodejs";

export async function POST(request) {
  const signature = request.headers.get("stripe-signature");

  if (!signature) {
    return Response.json({ error: "Missing Stripe signature." }, { status: 400 });
  }

  if (!process.env.STRIPE_SECRET_KEY || !process.env.STRIPE_WEBHOOK_SECRET) {
    return Response.json(
      { error: "Stripe webhook secrets are not configured on the server." },
      { status: 503 },
    );
  }

  let adminServices;

  try {
    adminServices = getFirebaseAdminServices();
  } catch (error) {
    return Response.json({ error: error.message }, { status: 503 });
  }

  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY);
  const payload = await request.text();
  let event;

  try {
    event = stripe.webhooks.constructEvent(
      payload,
      signature,
      process.env.STRIPE_WEBHOOK_SECRET,
    );
  } catch (error) {
    return Response.json(
      { error: `Stripe webhook signature is invalid: ${error.message}` },
      { status: 400 },
    );
  }

  const subscriptionEvents = [
    "customer.subscription.created",
    "customer.subscription.updated",
    "customer.subscription.deleted",
  ];

  if (subscriptionEvents.includes(event.type)) {
    const subscription = event.data.object;
    const firebaseUid = subscription.metadata?.firebaseUid;
    const plan = subscription.metadata?.plan;

    if (!firebaseUid || !["premium", "premium-plus"].includes(plan)) {
      console.warn(
        `Ignored ${event.type} because its Firebase user or plan metadata is missing.`,
      );
      return Response.json({ received: true, ignored: true });
    }

    try {
      await adminServices.db.collection("users").doc(firebaseUid).set(
        {
          subscription: {
            plan,
            status: subscription.status,
            currentPeriodEnd: subscription.current_period_end
              ? new Date(subscription.current_period_end * 1000).toISOString()
              : null,
            cancelAtPeriodEnd: subscription.cancel_at_period_end,
            stripeCustomerId:
              typeof subscription.customer === "string"
                ? subscription.customer
                : subscription.customer?.id || null,
            stripeSubscriptionId: subscription.id,
          },
        },
        { merge: true },
      );
    } catch (error) {
      console.error("Could not update a user's subscription from Stripe:", error.message);
      return Response.json(
        { error: "Subscription status could not be saved." },
        { status: 500 },
      );
    }
  }

  return Response.json({ received: true });
}
