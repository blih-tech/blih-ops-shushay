import { decodeState, encodeState } from "../services/google.service";

describe("Google OAuth state", () => {
  it("round-trips a signed, unexpired state", () => {
    const encoded = encodeState({
      role: "TALENT",
      nonce: "nonce-123",
      returnTo: "/profile",
      expiresAt: Date.now() + 60_000,
    });

    expect(decodeState(encoded)).toMatchObject({
      role: "TALENT",
      nonce: "nonce-123",
      returnTo: "/profile",
    });
  });

  it("rejects a state payload after it is altered", () => {
    const encoded = encodeState({ role: "COMPANY", nonce: "nonce-123" });
    const [payload, signature] = encoded.split(".");
    const parsed = JSON.parse(Buffer.from(payload, "base64url").toString("utf8"));
    parsed.role = "TALENT";
    const alteredPayload = Buffer.from(JSON.stringify(parsed)).toString("base64url");

    expect(() => decodeState(`${alteredPayload}.${signature}`)).toThrow(
      "Invalid OAuth state parameter",
    );
  });

  it("rejects an expired state", () => {
    const encoded = encodeState({
      role: "TALENT",
      nonce: "nonce-123",
      expiresAt: Date.now() - 1,
    });

    expect(() => decodeState(encoded)).toThrow("Invalid OAuth state parameter");
  });
});
