import { expect, test } from "@playwright/test";
import { stateUserAuthPath } from "../utils/consts";
import { SignatureV4 } from "@smithy/signature-v4";
import { HttpRequest } from "@smithy/protocol-http";
import { Sha256 } from "@aws-crypto/sha256-js";
import { URL } from "node:url";
import { readFileSync } from "node:fs";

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

const userState = process.env.TEST_STATE!;
const otherState = userState === "TX" ? "CO" : "TX";
const Status = {
  Ok: 200,
  Unauthenticated: 401,
  Forbidden: 403,
} as const;

test("should accept a valid JWT", async ({ baseURL }) => {
  // This test confirms that the process works, so we know the other tests are valid
  const baseRequest = await buildRequest(baseURL, userState);
  const signedRequest = await createSignedRequest(baseRequest);
  const response = await fetch(signedRequest);
  expect(response.status).toBe(Status.Ok);
});

test("should reject an unsigned request with valid JWT", async ({
  baseURL,
}) => {
  // This tests the behavior of the API Gateway
  const baseRequest = await buildRequest(baseURL, userState);
  test.skip(
    baseRequest.url.includes("localstack"),
    "Localstack does not verify request signatures"
  );
  const response = await fetch(baseRequest);
  expect(response.status).toBe(Status.Unauthenticated);
});

test("should reject a request for the wrong state", async ({ baseURL }) => {
  // This test confirms that the permission check inside the lambda is working
  const baseRequest = await buildRequest(baseURL, otherState);
  const signedRequest = await createSignedRequest(baseRequest);
  const response = await fetch(signedRequest);
  expect(response.status).toBe(Status.Forbidden);
});

test("should reject a request with an unsigned JWT", async ({ baseURL }) => {
  // This tests the behavior of our JWT verifier in api/utils/authentication.ts
  const baseRequest = await buildRequest(baseURL, userState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const unsignedJwt = `eyJhbGciOiJub25lIn0.${signedJwt.split(".")[1]}.`;
  baseRequest.headers.set("x-api-key", unsignedJwt);

  const signedRequest = await createSignedRequest(baseRequest);
  const response = await fetch(signedRequest);
  expect(response.status).toBe(Status.Unauthenticated);
});

test("should be able to rebuild a valid JWT", async ({ baseURL }) => {
  // This test confirms that we can parse + rebuild the JWT, validating the next test
  const baseRequest = await buildRequest(baseURL, otherState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const [validHead, validPayload, validSignature] = signedJwt.split(".");
  const claims = JSON.parse(atob(validPayload));

  // Here is where we COULD mess with the claims. And will, in the next test.

  const rebuiltPayload = btoa(JSON.stringify(claims)).replace(/=+$/, "");
  const rebuiltJwt = [validHead, rebuiltPayload, validSignature].join(".");
  baseRequest.headers.set("x-api-key", rebuiltJwt);

  const signedRequest = await createSignedRequest(baseRequest);
  const response = await fetch(signedRequest);
  expect(response.status).toBe(Status.Forbidden); // 403 comes from the lambda
});

test("should reject a request with tampered JWT", async ({ baseURL }) => {
  // This tests the behavior of our JWT verifier in api/utils/authentication.ts
  const baseRequest = await buildRequest(baseURL, otherState);

  const signedJwt = baseRequest.headers.get("x-api-key")!;
  const [validHead, validPayload, validSignature] = signedJwt.split(".");
  const claims = JSON.parse(atob(validPayload));

  // Changing the payload means the JWT signature will no longer match
  claims["custom:cms_state"] = otherState;

  const rebuiltPayload = btoa(JSON.stringify(claims)).replace(/=+$/, "");
  const rebuiltJwt = [validHead, rebuiltPayload, validSignature].join(".");
  baseRequest.headers.set("x-api-key", rebuiltJwt);

  const signedRequest = await createSignedRequest(baseRequest);
  const response = await fetch(signedRequest);
  expect(response.status).toBe(Status.Unauthenticated); // 401 comes from authentication
});

/** Create a Request to getReportsForState, including a valid JWT */
async function buildRequest(
  uiBaseUrl: string | undefined,
  stateAbbreviation: string
) {
  const { API_URL } = await fetchEnvConfig(uiBaseUrl!);
  const cognitoJwt = getIdTokenFromFile(stateUserAuthPath);
  return new Request(`${API_URL}/reports/QMS/${stateAbbreviation}`, {
    headers: { "x-api-key": cognitoJwt },
  });
}

/** Copy the given request, adding valid signature headers */
async function createSignedRequest(request: Request) {
  // We want to call the builtin fetch(), with the builtin Request type.
  // But the AWS SignatureV4 signer takes an AWS HttpRequest type.
  // So we need to translate from one type to the other before signing.
  const url = URL.parse(request.url)!;
  const httpRequest = new HttpRequest({
    headers: Object.fromEntries(request.headers.entries()),
    port: url.port ? Number(url.port) : undefined,
    path: url.pathname,
  });
  const signer = new SignatureV4({
    region: "us-east-1",
    credentials: {
      accessKeyId: process.env.AWS_ACCESS_KEY_ID ?? "test",
      secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY ?? "test",
    },
    service: "execute-api", // ApiGateway
    sha256: Sha256,
  });
  const signedHttpRequest = await signer.sign(httpRequest);
  return new Request(request, { headers: signedHttpRequest.headers });
}

/** Read the env-config.js file from the current hosted environment */
async function fetchEnvConfig(baseUrl: string) {
  if (cachedEnvConfig) return cachedEnvConfig;

  // TODO this feels a bit strange and indirect.
  // We generated and deployed a file to Cloudfront with the values we need,
  // so now we fetch it and parse it from there.
  // Can we feed this data to playwright from the deployment code, somehow?
  // See also deployment/stacks/deployFrontend.ts@deployTimeConfig
  if (baseUrl.endsWith("/")) {
    baseUrl = baseUrl.slice(0, -1);
  }
  const url = `${baseUrl}/env-config.js`;
  const response = await fetch(url);
  const body = await response.text();
  if (!body) {
    throw new Error(`Failed to fetch env config at ${url}`);
  }
  const keyValuePairs = body
    .split("\n")
    .map((line) => /^\s*(\S+): "(.*)",$/.exec(line))
    .filter((match) => !!match)
    .map((match) => match.slice(1));
  const config = Object.fromEntries(keyValuePairs);
  cachedEnvConfig = config;
  return config;
}
let cachedEnvConfig: Record<string, string> | undefined = undefined;

/** Read JWT from the session storage file created during the setup tests */
function getIdTokenFromFile(path: string) {
  type Storage = {
    origins: [{ localStorage: { name: string; value: string }[] }];
  };
  const json = readFileSync(path, { encoding: "utf8" });
  const storage = JSON.parse(json) as Storage;
  const items = storage.origins[0].localStorage;
  const item = items.find((item: any) => item.name.endsWith(".idToken"))!;
  return item.value;
}
