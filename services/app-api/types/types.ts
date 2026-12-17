import { HttpResponse } from "../libs/response-lib";
import { StateAbbr } from "../utils/constants";
import { URL } from "node:url";

export enum UserRoles {
  ADMIN = "mdcthcbs-bor", // "MDCT HCBS Business Owner Representative"
  APPROVER = "mdcthcbs-approver", // "MDCT HCBS Approver"
  CMS_REVIEWER = "mdcthcbs-cms-reviewer", // "CMS Reviewer"
  HELP_DESK = "mdcthcbs-hd", // "MDCT HCBS Help Desk"
  INTERNAL = "mdcthcbs-internal-user", // "MDCT HCBS Internal User"
  STATE_USER = "mdcthcbs-state-user", // "MDCT HCBS State User"
}
export const isUserRole = (role: string): role is UserRoles => {
  return Object.values(UserRoles).includes(role as UserRoles);
};

export interface User {
  role: UserRoles;
  state?: StateAbbr;
  email: string;
  fullName: string;
}

export type UrlString = string;
export const isValidUrl = (x: unknown): x is UrlString => {
  try {
    const url = new URL(x as string);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
};

/** A date, formatted like `2026-02-17` */
export type IsoDateString = string;
export const isIsoDateString = (x: unknown): x is IsoDateString => {
  if ("string" !== typeof x) {
    return false;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(x)) {
    return false;
  }
  // The date constructor never throws, even given impossible values.
  // But invalid values like "2001-02-31T00:00:00.000Z" do not round-trip,
  // so we can use that fact for validation.
  return new Date(x).toISOString().slice(0, 10) === x;
};

/** A date and time, formatted like `2026-02-17T02:50:44.752Z` */
export type IsoDateTimeString = string;
export const isIsoDateTimeString = (x: unknown): x is IsoDateTimeString => {
  if ("string" !== typeof x) {
    return false;
  }
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}\.\d{3}Z$/.test(x)) {
    return false;
  }
  // The date constructor never throws, even given impossible values.
  // But invalid values like "2001-02-31T00:00:00.000Z" do not round-trip,
  // so we can use that fact for validation.
  return new Date(x).toISOString() === x;
};

/**
 * Abridged definition of the type receieved by our lambdas in AWS.
 * We use only a handful of these properties.
 *
 * For official documentation, see https://docs.aws.amazon.com/lambda/latest/dg/services-apigateway.html#apigateway-example-event
 *
 * For more details, see https://github.com/DefinitelyTyped/DefinitelyTyped/blob/97a6cb3f8272fe9915c2152c964e607557906f30/types/aws-lambda/trigger/api-gateway-proxy.d.ts#L135-L148
 */
export interface APIGatewayProxyEvent {
  body: string | null;
  headers: Record<string, string | undefined>;
  pathParameters: Record<string, string | undefined> | null;
  queryStringParameters: Record<string, string | undefined> | null;
  /* This context is very complex; we won't reproduce the full type here. */
  requestContext?: any;
}

/**
 * Given an event, pull out all necessary parameters.
 * Returns undefined if parsing fails (due to a missing or invalid param).
 *
 * Usually, these extract reportType and state from the event's pathParameters,
 * but exact needs will vary from endpoint to endpoint.
 *
 * If parsing fails, parsers should log which parameter was missing or invalid.
 *
 * At this time none of our endpoints use queryParameters,
 * but in theory those should be extracted & validated here as well.
 */
export type ParameterParser<TParams> = (
  event: APIGatewayProxyEvent
) => TParams | undefined;

/**
 * Represents a request that:
 *   1. Was made by an authenticated user
 *   2. Has valid values for all necessary parameters
 *   3. Has a sanitized body (or none at all)
 *
 * This is a more refined object than `APIGatewayProxyEvent`,
 * which makes no such guarantees.
 */
export interface AuthenticatedRequest<TParams> {
  body: object | undefined;
  user: User;
  parameters: TParams;
}

/**
 * Performs all the necessary operations for an API endpoint. This includes:
 *   1. Checking user permissions
 *   2. Validating the request body (if applicable)
 *   3. Creating, reading, updating, and/or deleting appropriate resources
 *   4. Returning an HTTP Response (complete with status and headers)
 */
export type HandlerLambda<TParams> = (
  request: AuthenticatedRequest<TParams>
) => Promise<HttpResponse>;
