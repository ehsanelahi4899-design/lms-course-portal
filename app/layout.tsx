import type { Metadata } from "next";
import Link from "next/link";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { ProgressProvider } from "../components/ProgressProvider";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "LearnSphere — Learn React, TypeScript & Machine Learning",
  description:
    "A learning portal with real courses, lesson tracking, timed quizzes and certificates. Built with Next.js App Router and TypeScript.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}>
      <body className="flex min-h-full flex-col bg-[#faf9f7] text-slate-900">
        <ProgressProvider>
          <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
            <div className="mx-auto flex w-full max-w-7xl items-center gap-6 px-4 py-3 sm:px-6">
              <Link href="/" className="flex items-center gap-2.5" aria-label="LearnSphere home">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-lg font-bold text-white" aria-hidden="true">
                  L
                </span>
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Learn<span className="text-violet-600">Sphere</span>
                </span>
              </Link>
              <nav className="flex items-center gap-1 text-sm font-medium" aria-label="Main navigation">
                <Link href="/" className="rounded-lg px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                  Catalogue
                </Link>
                <Link href="/bookmarks" className="rounded-lg px-3 py-2 text-slate-700 transition hover:bg-slate-100 hover:text-slate-900">
                  My bookmarks
                </Link>
              </nav>
              <div className="flex-1" />
              <span className="hidden items-center gap-2 rounded-full bg-violet-50 px-3 py-1.5 text-xs font-semibold text-violet-700 sm:flex">
                <span className="h-2 w-2 rounded-full bg-emerald-500" aria-hidden="true" />
                Ehsan Elahi · Student
              </span>
            </div>
          </header>
          <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-8 sm:px-6">{children}</main>
          <footer className="border-t border-slate-200 bg-white px-6 py-5 text-center text-xs text-slate-400">
            LearnSphere demo — courses load from a simulated API with realistic latency; your progress, bookmarks and quiz results are stored in your browser.
          </footer>
        </ProgressProvider>
      </body>
    </html>
  );
}
