 import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "SHOPPA",
  description: "SHOPPA Customer and Business Portal",
  manifest: "/manifest.json",
  applicationName: "SHOPPA",
  appleWebApp: {
    capable: true,
    title: "SHOPPA",
    statusBarStyle: "default",
  },
  icons: {
    icon: "/shoppa-icon-192.png",
    apple: "/shoppa-icon-192.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        {children}

        <Script id="shoppa-service-worker" strategy="afterInteractive">
          {`
            if ("serviceWorker" in navigator) {
              window.addEventListener("load", function () {
                navigator.serviceWorker.register("/sw.js")
                  .then(function (registration) {
                    console.log("SHOPPA service worker registered:", registration.scope);
                  })
                  .catch(function (error) {
                    console.error("SHOPPA service worker registration failed:", error);
                  });
              });
            }
          `}
        </Script>
      </body>
    </html>
  );
}
