/**
 * Causes UserMenu to refresh credits from Firestore.
 */
export function triggerCreditsRefresh(newCredits?: number) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("credits-updated", {
        detail: newCredits !== undefined ? { credits: newCredits } : {},
      }),
    );
  }
}
