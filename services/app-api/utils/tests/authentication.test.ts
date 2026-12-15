import { beforeEach, describe, expect, it, vi } from "vitest";
import { authenticatedUser, parseUserFromToken } from "../authentication";
import { APIGatewayProxyEvent, UserRoles } from "../../types/types";

const { mockVerify } = vi.hoisted(() => ({
  mockVerify: vi.fn().mockImplementation((apiKey: string) =>
    // Our mock verifier will not verify; it will only parse.
    JSON.parse(atob(apiKey.split(".")[1]))
  ),
}));

vi.mock("aws-jwt-verify", async (importOriginal) => ({
  ...(await importOriginal()),
  CognitoJwtVerifier: {
    create: (_: unknown, additionalProperties: unknown) => {
      expect(additionalProperties).toBeDefined();
      return { verify: mockVerify };
    },
  },
}));

const encodeJwt = (x: any) => `eyJhbGciOiJub25lIn0.${btoa(JSON.stringify(x))}.`;

const mockToken = {
  "custom:cms_roles": "other-role,mdcthcbs-state-user,another-role",
  "custom:cms_state": "CO",
  email: "stateuser@test.com",
  given_name: "Helen Hunt",
  family_name: "Jackson",
  iss: "https://cognito-idp.us-east-1.amazonaws.com/us-east-1_MockPoolId",
  sub: "mock-cognito-sub",
} as any;
const apiKeyEvent = {
  headers: {
    "x-api-key": encodeJwt(mockToken),
  } as Record<string, string>,
  requestContext: {
    identity: {
      cognitoAuthenticationProvider: "foo:CognitoSignIn:mock-cognito-sub",
    },
  },
} as APIGatewayProxyEvent;
const noKeyEvent = {
  headers: { "x-api-key": "" } as Record<string, string>,
  requestContext: {
    identity: {
      cognitoAuthenticationProvider: "foo:CognitoSignIn:mock-cognito-sub",
    },
  },
} as APIGatewayProxyEvent;

describe("Authentication methods", () => {
  describe("Test authorization with api key and environment variables", () => {
    beforeEach(() => {
      vi.clearAllMocks();
    });

    it("should not authorize when token is missing or invalid", async () => {
      const authStatus = await authenticatedUser(noKeyEvent);
      expect(authStatus).toBeFalsy();
    });

    it("should authorize when api key is passed and environment variables are set", async () => {
      const authStatus = await authenticatedUser(apiKeyEvent);
      expect(authStatus).toBeTruthy();
    });

    it("should not authorize when token issuer does not match", async () => {
      const badIssuerEvent = {
        headers: {
          "x-api-key": encodeJwt({ ...mockToken, iss: "invalid-issuer" }),
        } as Record<string, string>,
      } as APIGatewayProxyEvent;
      const authStatus = await authenticatedUser(badIssuerEvent);
      expect(authStatus).toBeFalsy();
    });

    it("should not authorize when Cognito environment variables are missing", async () => {
      const { COGNITO_USER_POOL_ID, COGNITO_USER_POOL_CLIENT_ID } = process.env;
      try {
        delete process.env.COGNITO_USER_POOL_ID;
        delete process.env.COGNITO_USER_POOL_CLIENT_ID;

        const authStatus = await authenticatedUser(apiKeyEvent);
        expect(authStatus).toBeFalsy();
      } finally {
        process.env.COGNITO_USER_POOL_ID = COGNITO_USER_POOL_ID;
        process.env.COGNITO_USER_POOL_CLIENT_ID = COGNITO_USER_POOL_CLIENT_ID;
      }
    });

    it("should not authorize when signature verification fails", async () => {
      mockVerify.mockImplementationOnce(async () => {
        throw new Error("no");
      });
      const authStatus = await authenticatedUser(apiKeyEvent);
      expect(authStatus).toBeFalsy();
    });

    it("should not authorize when sub does not match request context", async () => {
      const badSubEvent = {
        headers: {
          "x-api-key": encodeJwt(mockToken),
        } as Record<string, string>,
        requestContext: {
          identity: {
            cognitoAuthenticationProvider: "foo:CognitoSignIn:the-wrong-sub",
          },
        },
      } as APIGatewayProxyEvent;
      const authStatus = await authenticatedUser(badSubEvent);
      expect(authStatus).toBeFalsy();
    });
  });

  describe("User token parsing", () => {
    it("should successfully parse a valid token", () => {
      const user = parseUserFromToken(mockToken);

      expect(user).toBeTruthy();
      expect(user.role).toBe(UserRoles.STATE_USER);
      expect(user.email).toBe("stateuser@test.com");
      expect(user.fullName).toBe("Helen Hunt Jackson");
    });

    it("should fail if the roles key is missing", () => {
      const noRoleToken = { ...mockToken };
      delete noRoleToken["custom:cms_roles"];
      expect(() => parseUserFromToken(noRoleToken)).toThrow();
    });

    it("should fail if the role is invalid", () => {
      const badRoleToken = { ...mockToken, "custom:cms_roles": "invalid" };
      expect(() => parseUserFromToken(badRoleToken)).toThrow();
    });

    it("should succeed with no state if user has none", () => {
      const noStateToken = { ...mockToken };
      delete noStateToken["custom:cms_state"];
      const user = parseUserFromToken(noStateToken);
      expect(user.state).toBeUndefined();
    });

    it("should fail if state is invalid", () => {
      const badStateToken = { ...mockToken, "custom:cms_state": "invalid" };
      expect(() => parseUserFromToken(badStateToken)).toThrow();
    });

    it("should omit first name if it is not in the token", () => {
      const noGivenNameToken = { ...mockToken, given_name: undefined };
      const user = parseUserFromToken(noGivenNameToken);
      expect(user.fullName).toBe("Jackson");
    });
  });
});
