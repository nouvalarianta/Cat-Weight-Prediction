import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["300", "400", "500", "600", "700", "800", "900"],
});

export const metadata = {
  title: "CatWeight AI — Estimate Your Cat's Weight with AI",
  description:
    "Upload a photo of your cat and get an instant AI-powered weight estimation using advanced computer vision and multimodal AI technology.",
  keywords: ["cat weight", "AI", "pet health", "veterinary", "YOLO", "Gemini"],
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>{children}</body>
    </html>
  );
}
