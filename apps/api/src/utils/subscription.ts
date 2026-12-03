/**
 * Canonical subscription-active check for a company profile.
 *
 * The relational subscription record is the source of truth. Legacy scalar
 * flags on the company profile are deliberately ignored so stale or manually
 * edited flags cannot bypass payment entitlement checks.
 */
export function isCompanySubscriptionActive(company: {
  /** Legacy display fields; never used for authorization. */
  subscriptionActive?: boolean | null;
  subscriptionExpiresAt?: Date | null;
  companySubscription?: { status: string; expiresAt: Date } | null;
}): boolean {
  const sub = company.companySubscription;
  return Boolean(sub && sub.status === "ACTIVE" && sub.expiresAt > new Date());
}
