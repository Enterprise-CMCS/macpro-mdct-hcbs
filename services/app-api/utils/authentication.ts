import { APIGatewayProxyEvent, isUserRole, User } from "../types/types";
import { logger } from "../libs/debug-lib";
import { isStateAbbreviation } from "./constants";
import { CognitoJwtVerifier } from "aws-jwt-verify";
import { CognitoIdTokenPayload } from "aws-jwt-verify/jwt-model";
import { SimpleJwksCache } from "aws-jwt-verify/jwk";
import { SimpleFetcher } from "aws-jwt-verify/https";

/**
 * Extract user information from the event's auth headers.
 *
 * Returns `undefined` if the headers are invalid.
 */
export const authenticatedUser = async (
  event: APIGatewayProxyEvent
): Promise<User | undefined> => {
  const token = await verifyAndParseToken(event);
  if (!token) {
    return undefined;
  }

  return parseUserFromToken(token);
};

/** Verify the signature on the JWT */
const verifyAndParseToken = async (event: APIGatewayProxyEvent) => {
  const isLocalStack = event.requestContext?.accountId === "000000000000";
  const callerSub =
    event.requestContext?.identity?.cognitoAuthenticationProvider?.split(
      ":CognitoSignIn:"
    )[1] as string | undefined;
  if (!isLocalStack && !callerSub) {
    // We skip the sub check in localstack mode, but must run it in production.
    logger.error("Missing required request context!");
    return undefined;
  }

  const userPoolId = process.env.COGNITO_USER_POOL_ID!;
  const clientId = process.env.COGNITO_USER_POOL_CLIENT_ID!;
  if (!userPoolId || !clientId) {
    logger.error("Missing required Cognito environment variables!");
    return undefined;
  }
  const verifier = CognitoJwtVerifier.create(
    { userPoolId, tokenUse: "id", clientId },
    {
      jwksCache: new SimpleJwksCache({
        fetcher: new SimpleFetcher({
          defaultRequestOptions: { responseTimeout: 1500 },
        }),
      }),
    }
  );

  try {
    const payload = await verifier.verify(event.headers?.["x-api-key"]!);

    // TODO, is this check necessary? What kind of attack does it mitigate?
    const expectedIssuer = `https://cognito-idp.us-east-1.amazonaws.com/${userPoolId}`;
    if (payload.iss !== expectedIssuer) {
      throw new Error("Unexpected issuer in auth token!");
    }

    // TODO, is this check necessary? What kind of attack does it mitigate?
    if (callerSub && payload.sub !== callerSub) {
      throw new Error("Unexpected sub in auth token!");
    }

    return payload;
  } catch (error: any) {
    logger.error(error.message);
    return undefined;
  }
};

export const parseUserFromToken = (token: CognitoIdTokenPayload) => {
  return {
    role: parseRoleFromToken(token),
    state: parseStateFromToken(token),
    /*
     * We expect email to always be present & valid for all users,
     * even though email_verified is not always true for our test users.
     */
    email: token.email as string,
    fullName: parseFullNameFromToken(token),
  };
};

const parseRoleFromToken = (token: CognitoIdTokenPayload) => {
  if (!("custom:cms_roles" in token)) {
    throw new Error(`Token is missing key "custom:cms_roles"`);
  }
  const rolesString = token["custom:cms_roles"] as string;
  const role = rolesString.split(",").find(isUserRole);
  if (!role) {
    throw new Error(`No HCBS role defined: ${rolesString}`);
  }
  return role;
};

const parseStateFromToken = (token: CognitoIdTokenPayload) => {
  if (!("custom:cms_state" in token)) {
    return undefined;
  }
  const state = token["custom:cms_state"] as string;
  if (!isStateAbbreviation(state)) {
    throw new Error(`Invalid state abbreviation: ${state}`);
  }
  return state;
};

const parseFullNameFromToken = (token: CognitoIdTokenPayload) => {
  return [token.given_name, token.family_name]
    .filter((name) => !!name)
    .join(" ");
};
