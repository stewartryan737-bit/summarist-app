import { getFirebaseAdminServices } from "../../../lib/firebase-admin";

export const runtime = "nodejs";

function jsonError(message, status) {
  return Response.json({ error: message }, { status });
}

export async function POST(request) {
  if (
    process.env.NODE_ENV === "production" ||
    process.env.NEXT_PUBLIC_MOCK_PAYMENTS !== "true"
  ) {
    return jsonError("Mock checkout is not enabled.", 404);
  }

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

  if (!["premium", "premium-plus"].includes(plan)) {
    return jsonError("Choose a valid subscription plan.", 400);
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

  try {
    const now = Date.now();
    const periodDays = plan === "premium-plus" ? 7 : 30;

    await adminServices.db.collection("users").doc(firebaseUser.uid).set(
      {
        subscription: {
          plan,
          status: plan === "premium-plus" ? "trialing" : "active",
          currentPeriodEnd: new Date(
            now + periodDays * 24 * 60 * 60 * 1000,
          ).toISOString(),
          cancelAtPeriodEnd: false,
          isMock: true,
          stripeCustomerId: null,
          stripeSubscriptionId: null,
        },
      },
      { merge: true },
    );
  } catch (error) {
    console.error("Could not save the mock subscription:", error.message);
    return jsonError("The mock subscription could not be saved.", 500);
  }

  return Response.json({
    url: "/settings?checkout=success&mock=true",
  });
}
