import { isCompanySubscriptionActive } from "../utils/subscription";

describe("company subscription entitlements", () => {
  it("does not trust a legacy company-profile active flag", () => {
    expect(
      isCompanySubscriptionActive({
        subscriptionActive: true,
        subscriptionExpiresAt: new Date(Date.now() + 86_400_000),
        companySubscription: null,
      }),
    ).toBe(false);
  });

  it("requires an active, unexpired subscription record", () => {
    expect(
      isCompanySubscriptionActive({
        companySubscription: {
          status: "ACTIVE",
          expiresAt: new Date(Date.now() + 86_400_000),
        },
      }),
    ).toBe(true);
    expect(
      isCompanySubscriptionActive({
        companySubscription: {
          status: "ACTIVE",
          expiresAt: new Date(Date.now() - 1),
        },
      }),
    ).toBe(false);
  });
});
