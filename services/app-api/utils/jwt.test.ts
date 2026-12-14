import { describe, expect, it, vi } from "vitest";
import { APIGatewayProxyEvent } from "../types/types";
import { handler } from "../libs/handler-lib";
import { forbidden, ok, StatusCodes } from "../libs/response-lib";
import { createSign, generateKeyPairSync, KeyObject } from "node:crypto";

/*
 * Unlike authentication.test.ts, here we do not mock the CognitoJwtVerifier.
 * Instead, we perform more realistic signature verification.
 * However, this is not as comprehensive as a true end-to-end test,
 * because these unit tests bypass the API Gateway.
 * So we supplement these tests with tests/playwright/api/jwt.spec.ts
 */

const { mockGetJwk } = vi.hoisted(() => ({ mockGetJwk: vi.fn() }));
const actualKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
const otherKeys = generateKeyPairSync("rsa", { modulusLength: 2048 });
mockGetJwk.mockResolvedValue(actualKeys.publicKey.export({ format: "jwk" }));

vi.mock("aws-jwt-verify/jwk", async (importOriginal) => ({
  ...(await importOriginal()),
  SimpleJwksCache: vi.fn(
    class {
      getJwk = mockGetJwk;
    }
  ),
}));

const mockHandler = handler(
  (event: APIGatewayProxyEvent) => ({ state: event.pathParameters!.state }),
  async (req) => (req.parameters.state === req.user.state ? ok() : forbidden())
);

function encodeJwt(claims: object, key: KeyObject) {
  const head = btoa(JSON.stringify({ alg: "RS256" })).replaceAll("=", "");
  const payload = btoa(JSON.stringify(claims)).replaceAll("=", "");
  const signer = createSign("RSA-SHA256");
  const data = [head, payload].join(".");
  const signature = signer.update(data).sign(key).toString("base64url");
  return [head, payload, signature].join(".");
}

const mockClaims = {
  given_name: "Eric",
  family_name: "Garner",
  "custom:cms_roles": "mdcthcbs-state-user",
  "custom:cms_state": "CO",
  sub: "mock-subject",
  iss: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_MockPoolId",
  token_use: "id",
  aud: "mock-user-pool-client-id",
};

const mockEvent: APIGatewayProxyEvent = {
  headers: { "x-api-key": encodeJwt(mockClaims, actualKeys.privateKey) },
  pathParameters: { state: "CO" },
  queryStringParameters: {},
  body: null,
  requestContext: {
    accountId: "mock-account-id",
    identity: {
      cognitoAuthenticationProvider: "foo:CognitoSignIn:mock-subject",
    },
  },
};

describe("JWT signature verification", () => {
  it("should accept a valid JWT", async () => {
    const response = await mockHandler(mockEvent);
    expect(response.statusCode).toBe(StatusCodes.Ok);
  });

  it("should reject a JWT with unexpected issuer", async () => {
    const event = structuredClone(mockEvent);
    event.headers["x-api-key"] = encodeJwt(
      { ...mockClaims, iss: "other-issuer" },
      actualKeys.privateKey
    );
    const response = await mockHandler(event);
    expect(response.statusCode).toBe(StatusCodes.Unauthenticated);
  });

  it("should reject a JWT with unexpected subject", async () => {
    const event = structuredClone(mockEvent);
    event.headers["x-api-key"] = encodeJwt(
      { ...mockClaims, sub: "other-subject" },
      actualKeys.privateKey
    );
    const response = await mockHandler(event);
    expect(response.statusCode).toBe(StatusCodes.Unauthenticated);
  });

  it("should reject a JWT signed by a different key", async () => {
    const event = structuredClone(mockEvent);
    event.headers["x-api-key"] = encodeJwt(mockClaims, otherKeys.privateKey);
    const response = await mockHandler(event);
    expect(response.statusCode).toBe(StatusCodes.Unauthenticated);
  });

  it("should reject an unsigned JWT", async () => {
    const event = structuredClone(mockEvent);
    const signedJwt = event.headers["x-api-key"]!;
    const payload = signedJwt.split(".")[1];
    const unsignedJwt = ["eyJhbGciOiJub25lIn0", payload, ""].join(".");
    event.headers["x-api-key"] = unsignedJwt;
    const response = await mockHandler(event);
    expect(response.statusCode).toBe(StatusCodes.Unauthenticated);
  });
});
