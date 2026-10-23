import { useEffect, useState, type ReactNode } from "react";
import { readStoredSession } from "@/lib/customer-session";
import { SAMPLE_ENTRY_PATH, sampleSignInHref } from "@/lib/sample-access";

/** Anonymous click goes to the free-trial sign-in. A stored session opens /sample/*. */
export function SampleEntryLink({
  children,
  className,
  path = SAMPLE_ENTRY_PATH,
}: {
  children: ReactNode;
  className?: string;
  path?: string;
}) {
  const signedOut = sampleSignInHref(path);
  const [href, setHref] = useState(signedOut);

  useEffect(() => {
    if (readStoredSession()) setHref(path);
  }, [path]);

  return (
    <a href={href} className={className}>
      {children}
    </a>
  );
}
