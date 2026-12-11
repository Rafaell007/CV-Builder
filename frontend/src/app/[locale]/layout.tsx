import type { Metadata } from "next";
import { hasLocale, NextIntlClientProvider } from "next-intl";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { DemoReturnKey } from "@/features/demo-return";
import { DeviceErrorGate } from "@/features/device-error";
import { NoInternetGate } from "@/features/no-internet";
import { ApolloClientProvider } from "@/shared/apollo";
import { NavigationLoader } from "@/shared/navigationStatus";
// The folder, not the shared/components barrel: a Server Component would pull every component into the server graph.
import { ToastProvider } from "@/shared/components/Toast";
import { routing } from "@/shared/i18n";
import { PreferencesProvider, PreferencesScript } from "@/shared/preferences";
import { roboto } from "@/shared/styles";
import "@/shared/styles/global.css";

// Builds every page once per language at build time (static rendering with root params).
// https://next-intl.dev/blog/nextjs-root-params
export function generateStaticParams() {
  return routing.locales.map((locale) => ({ locale }));
}

export async function generateMetadata(): Promise<Metadata> {
  const t = await getTranslations("common");
  return {
    title: t("appName"),
    description: t("appDescription"),
    // Same colours as the logo in the sidebar. These two follow the OS; applyTheme overrides them for a theme chosen in the app.
    icons: [
      {
        url: "/icons/icon-light.svg",
        type: "image/svg+xml",
        media: "(prefers-color-scheme: light)",
      },
      { url: "/icons/icon-dark.svg", type: "image/svg+xml", media: "(prefers-color-scheme: dark)" },
    ],
  };
}

// The root layout: every route lives under /[locale] (PLAN D27).
export default async function RootLayout({ children, params }: LayoutProps<"/[locale]">) {
  const { locale } = await params;
  if (!hasLocale(routing.locales, locale)) notFound();
  const t = await getTranslations("common");

  return (
    // suppressHydrationWarning: PreferencesScript changes data-theme before React hydrates
    <html lang={locale} className={roboto.variable} suppressHydrationWarning>
      <head>
        <PreferencesScript />
      </head>
      <body>
        {/* Rendered on the server, it passes this request's locale and messages to Client Components. */}
        <NextIntlClientProvider>
          <ApolloClientProvider>
            <PreferencesProvider>
              <ToastProvider
                closeLabel={t("toast.close")}
                label={t("toast.label")}
                viewportLabel={t("toast.viewport")}
              >
                <DemoReturnKey />
                <DeviceErrorGate>
                  <NoInternetGate>{children}</NoInternetGate>
                </DeviceErrorGate>
                {/* Once for every page: the signed-in pages and the sign-in pages show the loader while a link waits. */}
                <NavigationLoader label={t("loading")} />
              </ToastProvider>
            </PreferencesProvider>
          </ApolloClientProvider>
        </NextIntlClientProvider>
      </body>
    </html>
  );
}
