import { expect, test } from "@playwright/test";
import { stateUserAuthPath } from "../utils/consts";
import {
  buildContext,
  Context,
  createSignedRequest,
  makeRequestThroughPlaywright,
} from "../utils/networkUtils";

/*
 * Every request sent from the frontend to the backend has two signatures.
 * One is the signature on the Cognito JWT, which is in the x-api-key header.
 * The JWT contains information like the user's role and state,
 * which we use for permission checks.
 *
 * The other is a signature on the request itself,
 * contained in the x-amz-date, x-amz-content-sha256, and authorization headers.
 * This is checked by the API Gateway.
 * It ensures that only logged-in users can call our API.
 *
 * The only proper way to test this security system is end-to-end;
 * it does no good to unit test the role checks of a single endpoint,
 * if that endpoint can be called with forged JWTs from arbitrary (non-)users.
 *
 * That's why these tests attempt a bunch of security bypasses,
 * and confirm that they all fail at some point between this end and that end.
 * But there are some details of JWT verification that we can't test from here,
 * so we supplement these tests with services/app-api/utils/jwt.test.ts
 */

const userState = true;
const otherState = false;
const Status = {
  Ok: 200,
  Unauthenticated: 401,
  Forbidden: 403,
} as const;

test("should accept a valid JWT", async ({ baseURL }) => {
  // This test confirms that the process works, so we know the other tests are valid
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, userState);
  const signedRequest = await createSignedRequest(context, baseRequest);
  const response = await makeRequestThroughPlaywright(signedRequest);
  expect(response.status).toBe(Status.Ok);
});

test("should reject an unsigned request with valid JWT", async ({
  baseURL,
}) => {
  // This tests the behavior of the API Gateway
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, userState);
  test.skip(
    baseRequest.url.includes("localstack"),
    "Localstack does not verify request signatures"
  );
  const response = await makeRequestThroughPlaywright(baseRequest);
  expect(response.status).toBe(Status.Forbidden);
});

test("should reject a request for the wrong state", async ({ baseURL }) => {
  // This test confirms that the permission check inside the lambda is working
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, otherState);
  const signedRequest = await createSignedRequest(context, baseRequest);
  const response = await makeRequestThroughPlaywright(signedRequest);
  expect(response.status).toBe(Status.Forbidden);
});

test("should reject a request with an unsigned JWT", async ({ baseURL }) => {
  // This tests the behavior of our JWT verifier in api/utils/authentication.ts
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, userState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const unsignedJwt = `eyJhbGciOiJub25lIn0.${signedJwt.split(".")[1]}.`;
  baseRequest.headers.set("x-api-key", unsignedJwt);

  const signedRequest = await createSignedRequest(context, baseRequest);
  const response = await makeRequestThroughPlaywright(signedRequest);
  expect(response.status).toBe(Status.Unauthenticated);
});

test("should be able to rebuild a valid JWT", async ({ baseURL }) => {
  // This test confirms that we can parse + rebuild the JWT, validating the next test
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, otherState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const [validHead, validPayload, validSignature] = signedJwt.split(".");
  const claims = JSON.parse(atob(validPayload));

  // Here is where we COULD mess with the claims. And will, in the next test.

  const rebuiltPayload = btoa(JSON.stringify(claims)).replace(/=+$/, "");
  const rebuiltJwt = [validHead, rebuiltPayload, validSignature].join(".");
  baseRequest.headers.set("x-api-key", rebuiltJwt);

  const signedRequest = await createSignedRequest(context, baseRequest);
  const response = await makeRequestThroughPlaywright(signedRequest);
  expect(response.status).toBe(Status.Forbidden); // 403 comes from the lambda
});

test("should reject a request with tampered JWT", async ({ baseURL }) => {
  // This tests the behavior of our JWT verifier in api/utils/authentication.ts
  const context = await buildContext(baseURL, stateUserAuthPath);
  const baseRequest = await buildRequest(context, otherState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const [validHead, validPayload, validSignature] = signedJwt.split(".");
  const claims = JSON.parse(atob(validPayload));

  // Changing the payload means the JWT signature will no longer match
  claims["custom:cms_state"] = otherState;

  const rebuiltPayload = btoa(JSON.stringify(claims)).replace(/=+$/, "");
  const rebuiltJwt = [validHead, rebuiltPayload, validSignature].join(".");
  baseRequest.headers.set("x-api-key", rebuiltJwt);

  const signedRequest = await createSignedRequest(context, baseRequest);
  const response = await makeRequestThroughPlaywright(signedRequest);
  expect(response.status).toBe(Status.Unauthenticated); // 401 comes from authentication
});

/** Create a Request to getReportsForState, including a valid JWT */
async function buildRequest(context: Context, useSameState: boolean) {
  let state = JSON.parse(atob(context.jwt.split(".")[1]))["custom:cms_state"];
  if (!useSameState) state = state === "TX" ? "CO" : "TX";
  const API_URL = context.environment.API_URL;
  return new Request(`${API_URL}/reports/QMS/${state}`, {
    headers: { "x-api-key": context.jwt },
  });
}
