import "./globals.css";

export const metadata = { title: "UniNav · Universität Paderborn" };

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="de">
      <body>{children}</body>
    </html>
  );
}
