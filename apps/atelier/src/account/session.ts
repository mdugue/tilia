import { STATUS } from "./protocol";

type Request = (url: string, init?: RequestInit) => Promise<Response>;

/** `unavailable`: this deployment has no accounts. */
export type Session =
  | { kind: "unavailable" }
  | { kind: "signed-out" }
  | { kind: "signed-in"; email: string };

const emailOf = (answer: unknown): string | null =>
  typeof answer === "object" &&
  answer !== null &&
  "user" in answer &&
  typeof answer.user === "object" &&
  answer.user !== null &&
  "email" in answer.user &&
  typeof answer.user.email === "string"
    ? answer.user.email
    : null;

export const readSession = async (
  request: Request = fetch
): Promise<Session> => {
  const response = await request("/api/auth/get-session");
  if (response.status === STATUS.notSetUp) {
    return { kind: "unavailable" };
  }
  if (!response.ok) {
    throw new Error(`The session: status ${response.status}.`);
  }
  const email = emailOf(await response.json());
  return email ? { email, kind: "signed-in" } : { kind: "signed-out" };
};

const post = async (
  path: string,
  body: unknown,
  request: Request
): Promise<void> => {
  const response = await request(`/api/auth/${path}`, {
    body: JSON.stringify(body),
    headers: { "Content-Type": "application/json" },
    method: "POST",
  });
  if (!response.ok) {
    throw new Error(`${path}: status ${response.status}.`);
  }
};

export const requestLink = async (
  email: string,
  language: string,
  request: Request = fetch
): Promise<void> => {
  await post("sign-in/magic-link", { email, metadata: { language } }, request);
};

export const signOut = async (request: Request = fetch): Promise<void> => {
  await post("sign-out", {}, request);
};

const TOKEN = /^#sign-in=(?<token>[\w%-]+)$/u;

/** The token of a link from a mail, if the address is one. */
export const tokenIn = (hash: string): string | null =>
  TOKEN.exec(hash)?.groups?.token ?? null;

/** Where the server uses the token up and leads back into the app. */
export const verifyAddress = (token: string): string =>
  `/api/auth/magic-link/verify?token=${token}&callbackURL=%2F&errorCallbackURL=%2F%3Fsign-in%3Dexpired`;

/** Whether the server sent the reader back from a link that no longer holds. */
export const isExpired = (search: string): boolean =>
  new URLSearchParams(search).get("sign-in") === "expired";
