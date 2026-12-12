import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserPlus, X } from "lucide-react";

// Storage key remembering that a reader dismissed the membership banner.
const MEMBERSHIP_BANNER_KEY = "membership_banner_dismissed";

/**
 * Slim, dismissible strip inviting readers to join the association.
 * Shown on the home page and the RHCA / IGM / ADC landing pages;
 * the dismissal choice is remembered in localStorage (same pattern
 * as the welcome modal).
 */
export const MembershipBanner = () => {
  const [isVisible, setIsVisible] = useState(false);

  useEffect(() => {
    if (!localStorage.getItem(MEMBERSHIP_BANNER_KEY)) {
      setIsVisible(true);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem(MEMBERSHIP_BANNER_KEY, "true");
    setIsVisible(false);
  };

  if (!isVisible) {
    return null;
  }

  return (
    <div
      role="region"
      aria-label="Devenir membre"
      className="bg-primary/10 border-b border-primary/20"
    >
      <div className="container mx-auto px-4 py-2.5 flex items-center justify-center gap-3">
        <UserPlus className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
        <p className="text-sm text-foreground text-center">
          Devenez membre de l'association : le formulaire d'adhésion est
          maintenant en ligne.{" "}
          <Link
            to="/adhesion"
            className="font-semibold text-primary underline-offset-4 hover:underline whitespace-nowrap"
          >
            Devenir membre
          </Link>
        </p>
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="Fermer"
          className="shrink-0 rounded-md p-1 text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

export default MembershipBanner;
