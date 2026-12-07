import "./globals.css";
import type { Metadata } from "next";
import { StoreProvider } from "@/lib/store";
import Nav from "./nav";

export const metadata: Metadata = {
  title: "LefToken — AI API credit marketplace (demo)",
  description: "Mock demo: trade expiring AI API credits through escrow, use them via one OpenAI-compatible key.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <StoreProvider>
          <div className="banner">
            <b>DEMO</b> · Mock data only — no real payments, provider accounts, or model calls. State is saved in your browser.
          </div>
          <Nav />
          <main>{children}</main>
          <footer>LefToken · Team 10 · prototype for the 1st presentation</footer>
        </StoreProvider>
      </body>
    </html>
  );
}
