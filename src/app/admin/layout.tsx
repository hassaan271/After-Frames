import type { Metadata } from "next";
import { siteConfig } from "@config";

export const metadata: Metadata = {
  title: { default: "Admin", template: `%s | ${siteConfig.name} Admin` },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: LayoutProps<"/admin">) {
  return <div className="flex min-h-full flex-1 flex-col">{children}</div>;
}
