import "./globals.css";
import { AuthProvider } from "./providers";

export const metadata = {
  title: "Summarist",
  description: "Discover key ideas from the best books in less time.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
