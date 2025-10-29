import type { Metadata, Viewport } from "next";
import { Inter, Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/ThemeProvider";
import { MUIThemeProvider } from "@/components/MUIThemeProvider";
import { FirebaseProvider } from "@/contexts/FirebaseContext";
import { MaintenanceProvider } from "@/contexts/MaintenanceContext";
import MaintenanceWrapper from "@/components/MaintenanceWrapper";
import { FloatingWhatsAppButton } from "@/components";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
});

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

         export const metadata: Metadata = {
           title: "Earn with Ads - Watch Ads & Earn PKR",
           description: "A mobile-optimized platform for networking and earning Pakistani Rupees through ad watching. Join our community and start earning today!",
           keywords: ["earn money", "watch ads", "networking", "mobile app", "online earning", "PKR", "Pakistani Rupees"],
           authors: [{ name: "Earn with Ads Team" }],
           manifest: "/manifest.json",
           openGraph: {
             title: "Earn with Ads - Watch Ads & Earn PKR",
             description: "A mobile-optimized platform for networking and earning Pakistani Rupees through ad watching.",
             type: "website",
             locale: "en_US",
           },
           twitter: {
             card: "summary_large_image",
             title: "Earn with Ads - Watch Ads & Earn PKR",
             description: "A mobile-optimized platform for networking and earning Pakistani Rupees through ad watching.",
           },
         };

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  themeColor: "#6366f1",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="scroll-smooth">
      <body
        className={`${inter.variable} ${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <FirebaseProvider>
          <MaintenanceProvider>
            <ThemeProvider>
              <MUIThemeProvider>
                <MaintenanceWrapper>
                  {children}
                  <FloatingWhatsAppButton />
                </MaintenanceWrapper>
              </MUIThemeProvider>
            </ThemeProvider>
          </MaintenanceProvider>
        </FirebaseProvider>
      </body>
    </html>
  );
}
