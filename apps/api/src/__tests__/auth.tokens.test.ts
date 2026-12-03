import { createResetToken, hashResetToken } from "../modules/auth/auth.tokens";

describe("password reset tokens", () => {
  it("stores a deterministic digest instead of the bearer token", () => {
    const { token, digest } = createResetToken();

    expect(token).toHaveLength(64);
    expect(digest).toHaveLength(64);
    expect(digest).not.toBe(token);
    expect(hashResetToken(token)).toBe(digest);
  });
});
