"use client";

import { Suspense, type AnchorHTMLAttributes, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";

const DEFAULT_LOUNGE_URL = "https://dl.thedesirelounge.com";

type LoungeLinkProps = Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href"> & {
  baseUrl: string;
  href: string;
  children: ReactNode;
};

function getLoungePageUrl(baseUrl: string, path: string, search = "") {
  const base = baseUrl || DEFAULT_LOUNGE_URL;
  const target = new URL(path.replace(/^\/+/, ""), `${base.replace(/\/+$/, "")}/`);
  target.search = search;
  return target.toString();
}

function LoungeLinkWithSearch({ baseUrl, href, children, ...anchorProps }: LoungeLinkProps) {
  const searchParams = useSearchParams();
  return (
    <a {...anchorProps} href={getLoungePageUrl(baseUrl, href, searchParams.toString())}>
      {children}
    </a>
  );
}

export function LoungeLink({ baseUrl, href, children, ...anchorProps }: LoungeLinkProps) {
  return (
    <Suspense fallback={<a {...anchorProps} href={getLoungePageUrl(baseUrl, href)}>{children}</a>}>
      <LoungeLinkWithSearch baseUrl={baseUrl} href={href} {...anchorProps}>
        {children}
      </LoungeLinkWithSearch>
    </Suspense>
  );
}
