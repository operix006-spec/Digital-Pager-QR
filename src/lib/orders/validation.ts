import type { OrderItem, OrderStatus, PushPlatform } from "@/types/order";

export class ValidationError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = "ValidationError";
    this.statusCode = statusCode;
  }
}

const VALID_STATUSES = new Set<OrderStatus>(["new", "preparing", "ready", "completed"]);
const VALID_PLATFORMS = new Set<PushPlatform>(["web", "android", "ios", "desktop"]);
const TOKEN_FORMAT_REGEX = /^[A-Za-z0-9_-]{24,128}$/;
const UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

const ALLOWED_TRANSITIONS: Record<OrderStatus, ReadonlyArray<OrderStatus>> = {
  new: ["preparing", "ready"],
  preparing: ["ready"],
  ready: ["completed"],
  completed: [],
};

export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_REGEX.test(value);
}

export function isValidOrderTokenFormat(token: unknown): token is string {
  return typeof token === "string" && TOKEN_FORMAT_REGEX.test(token);
}

export function parseOrderStatus(value: unknown): OrderStatus {
  if (typeof value !== "string" || !VALID_STATUSES.has(value as OrderStatus)) {
    throw new ValidationError("Invalid order status value.");
  }
  return value as OrderStatus;
}

export function assertValidStatusTransition(
  current: OrderStatus,
  next: OrderStatus,
): void {
  if (current === next) {
    return;
  }

  const allowed = ALLOWED_TRANSITIONS[current];
  if (!allowed.includes(next)) {
    throw new ValidationError(
      `Cannot transition order from "${current}" to "${next}".`,
      409,
    );
  }
}

export function validateCreateOrderItems(rawItems: unknown): OrderItem[] {
  if (!Array.isArray(rawItems) || rawItems.length === 0) {
    throw new ValidationError("Order must contain at least one item.");
  }

  if (rawItems.length > 25) {
    throw new ValidationError("Order cannot exceed 25 line items.");
  }

  const normalized: OrderItem[] = [];

  for (const rawItem of rawItems) {
    if (!rawItem || typeof rawItem !== "object") {
      throw new ValidationError("Each order item must be a valid object.");
    }

    const record = rawItem as Record<string, unknown>;
    const rawName = typeof record.name === "string" ? record.name.trim() : "";
    const rawQuantity = record.quantity;
    const rawNote = typeof record.note === "string" ? record.note.trim() : "";

    if (!rawName || rawName.length > 80) {
      throw new ValidationError("Item name must be between 1 and 80 characters.");
    }

    if (
      typeof rawQuantity !== "number" ||
      !Number.isInteger(rawQuantity) ||
      rawQuantity < 1 ||
      rawQuantity > 20
    ) {
      throw new ValidationError(
        `Invalid quantity for "${rawName}". Must be an integer between 1 and 20.`,
      );
    }

    if (rawNote.length > 120) {
      throw new ValidationError("Item note cannot exceed 120 characters.");
    }

    normalized.push(
      rawNote ? { name: rawName, quantity: rawQuantity, note: rawNote } : { name: rawName, quantity: rawQuantity },
    );
  }

  return normalized;
}

export function parsePushPlatform(value: unknown): PushPlatform {
  if (typeof value === "string" && VALID_PLATFORMS.has(value as PushPlatform)) {
    return value as PushPlatform;
  }
  return "web";
}
