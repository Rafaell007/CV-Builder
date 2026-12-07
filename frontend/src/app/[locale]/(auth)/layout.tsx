import { RestoreFocus } from "@/shared/navigationFocus";

// Public routes: sign in, sign up, verification, password recovery.
// RestoreFocus keeps the keyboard focus on the page when a client navigation removes the link that had it (see its README).
export default function AuthLayout({ children }: LayoutProps<"/[locale]">) {
  return (
    <>
      <RestoreFocus />
      {children}
    </>
  );
}
