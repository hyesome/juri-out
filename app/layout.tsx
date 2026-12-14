import type { Metadata, Viewport } from "next";
import { Black_Han_Sans, Noto_Sans_KR } from "next/font/google";
import "./globals.css";
import KakaoExternal from "./KakaoExternal";

const display = Black_Han_Sans({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const body = Noto_Sans_KR({ weight: ["400", "500", "700", "900"], subsets: ["latin"], variable: "--font-body", display: "swap" });

export const metadata: Metadata = {
  title: "서주리 회장 퇴임 촉구 본부",
  description: "서주리 회장의 퇴임을 촉구합니다!",
  robots: { index: false, follow: false },
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#111111" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko" className={`${display.variable} ${body.variable}`}>
      <body>
        <KakaoExternal />
        <div className="shell">{children}</div>
      </body>
    </html>
  );
}
