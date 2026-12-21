export type UserRole = "admin" | "manager";

export interface SessionUser {
  userId: string;
  email: string;
  name: string;
  role: UserRole;
}

export interface SessionPayload extends SessionUser {
  exp: number;
}

export interface DemoAccount {
  id: string;
  email: string;
  password: string;
  name: string;
  role: UserRole;
  roleLabel: string;
  summary: string;
}

export const SESSION_COOKIE_NAME = "ptp_session";
export const SESSION_DURATION_SECONDS = 60 * 60 * 24 * 7; // 7 days

export const DEMO_ACCOUNTS: DemoAccount[] = [
  {
    id: "usr_admin_01",
    email: "admin@ptpconnect.in",
    password: "admin123",
    name: "PTP Admin",
    role: "admin",
    roleLabel: "Admin",
    summary: "Full access to all modules including transport, maintenance & inventory",
  },
  {
    id: "usr_manager_01",
    email: "manager@ptpconnect.in",
    password: "manager123",
    name: "Operations Manager",
    role: "manager",
    roleLabel: "Manager",
    summary: "Full access to Generators, Customers, Rental Orders & Site Monitoring",
  },
];

export function authenticateDemoUser(
  emailInput: string,
  passwordInput: string
): SessionUser | null {
  const normalizedEmail = emailInput.trim().toLowerCase();
  const match = DEMO_ACCOUNTS.find(
    (acc) => acc.email.toLowerCase() === normalizedEmail && acc.password === passwordInput
  );
  if (!match) return null;
  return {
    userId: match.id,
    email: match.email,
    name: match.name,
    role: match.role,
  };
}

export function getDefaultRouteForRole(role: UserRole): string {
  void role;
  return "/dashboard";
}

export function canAccessPath(role: UserRole, pathname: string): boolean {
  if (
    process.env.NODE_ENV === "production" &&
    (pathname === "/finance" || pathname.startsWith("/finance/"))
  ) {
    return false;
  }

  if (role === "admin") {
    return true;
  }

  // Manager has full access to Generators, Customers, Rental Orders, and Site Monitoring.
  // Transport, Maintenance, Inventory, and Finance remain Admin-only.
  const managerAllowedPrefixes = [
    "/dashboard",
    "/generators",
    "/customers",
    "/rentals",
    "/monitoring",
    "/site-monitoring",
  ];

  return managerAllowedPrefixes.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

const SESSION_SECRET =
  process.env.SESSION_SECRET || "ptp-connect-dev-session-secret-change-in-prod";

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(base64Url: string): Uint8Array {
  const base64 = base64Url.replace(/-/g, "+").replace(/_/g, "/");
  const padded = base64 + "=".repeat((4 - (base64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(usage: KeyUsage[]): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return crypto.subtle.importKey(
    "raw",
    encoder.encode(SESSION_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    usage
  );
}

export async function signSessionToken(payload: SessionPayload): Promise<string> {
  const encoder = new TextEncoder();
  const payloadBytes = encoder.encode(JSON.stringify(payload));
  const payloadEncoded = bytesToBase64Url(payloadBytes);

  const key = await getHmacKey(["sign"]);
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encoder.encode(payloadEncoded)
  );
  const signatureEncoded = bytesToBase64Url(new Uint8Array(signature));
  return `${payloadEncoded}.${signatureEncoded}`;
}

export async function verifySessionToken(
  token: string | undefined | null
): Promise<SessionPayload | null> {
  if (!token || typeof token !== "string") return null;
  const parts = token.split(".");
  if (parts.length !== 2) return null;

  const [payloadEncoded, signatureEncoded] = parts;
  if (!payloadEncoded || !signatureEncoded) return null;

  try {
    const encoder = new TextEncoder();
    const key = await getHmacKey(["verify"]);
    const signatureBytes = base64UrlToBytes(signatureEncoded);
    const isValid = await crypto.subtle.verify(
      "HMAC",
      key,
      signatureBytes.buffer as ArrayBuffer,
      encoder.encode(payloadEncoded)
    );
    if (!isValid) return null;

    const payloadJson = new TextDecoder().decode(base64UrlToBytes(payloadEncoded));
    const parsed = JSON.parse(payloadJson) as Partial<SessionPayload>;

    if (
      !parsed ||
      typeof parsed.userId !== "string" ||
      typeof parsed.email !== "string" ||
      typeof parsed.name !== "string" ||
      (parsed.role !== "admin" && parsed.role !== "manager") ||
      typeof parsed.exp !== "number"
    ) {
      return null;
    }

    if (Date.now() > parsed.exp) {
      return null;
    }

    return {
      userId: parsed.userId,
      email: parsed.email,
      name: parsed.name,
      role: parsed.role,
      exp: parsed.exp,
    };
  } catch {
    return null;
  }
}
