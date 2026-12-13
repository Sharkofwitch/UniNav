import "./globals.css";
import localFont from "next/font/local";
import { connection } from "next/server";

const inter = localFont({
  src: "../../node_modules/@fontsource-variable/inter/files/inter-latin-wght-normal.woff2",
  variable: "--inter",
  weight: "100 900",
});

export const metadata = {
  title: "UniNav · Universität Paderborn",
  description:
    "Campuskarte der Universität Paderborn mit Gebäudesuche, Fußwegen und getrennter Indoor-Demo.",
  icons: { icon: "/nav-192.png" },
};

export default async function Layout({
  children,
}: {
  children: React.ReactNode;
}) {
  await connection();
  return (
    <html lang="de">
      <body className={inter.variable}>{children}</body>
    </html>
  );
}
