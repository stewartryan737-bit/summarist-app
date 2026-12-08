import { Suspense } from "react";
import { LoadingPage } from "@/app/components";
import { Settings } from "./settings";

export const metadata = { title: "Settings | Summarist" };

export default function SettingsPage() {
  // SettingsScreen reads the URL query string, which needs a Suspense boundary
  return (
    <Suspense fallback={<LoadingPage title="Loading your account..." />}>
      <Settings />
    </Suspense>
  );
}
