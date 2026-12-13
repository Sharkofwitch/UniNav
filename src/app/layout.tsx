import "./globals.css";
import localFont from "next/font/local";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  weight: "100 900",
});

export const metadata = { title: "UniNav · Universität Paderborn" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}
