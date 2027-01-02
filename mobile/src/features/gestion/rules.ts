import type { StockLine } from "@/features/stock/rules";

export type MovementRow = {
  id: string;
  productId: string;
  movementType?: string;
  quantity?: number;
  referenceNumber?: string;
  sourceDocumentNumber?: string;
  status?: string;
  occurredAt?: string;
};

export const isEntry = (movement: { movementType?: string }) => /IN(BOUND)?$/.test(movement.movementType ?? "");

const DAY = 86_400_000;
const within = (movement: MovementRow, days: number, now: number) => {
  const at = Date.parse(movement.occurredAt ?? "");
  return Number.isFinite(at) && at > now - days * DAY;
};

/** Nombre de mouvements par jour, du plus ancien au plus récent, comme la courbe du tableau de bord du site. */
export const movementsPerDay = (movements: MovementRow[], days: number, now = Date.now()) => {
  const counts = new Array<number>(days).fill(0);
  const recent = movements.filter((movement) => {
    const age = Math.floor((now - Date.parse(movement.occurredAt ?? "")) / DAY);
    if (!(age >= 0 && age < days)) return false;
    counts[days - age - 1]! += 1;
    return true;
  });
  const at = (age: number) => new Date(now - age * DAY).toISOString();
  return { counts, recent, first: at(days - 1), middle: at(Math.floor((days - 1) / 2)), last: at(0) };
};

/** Quantité sortie par pièce sur la période. Un brouillon non validé ne compte pas. */
export const usageByPart = (movements: MovementRow[], days: number, now = Date.now()) => {
  const usage = new Map<string, number>();
  movements
    .filter((movement) => !isEntry(movement) && movement.status !== "DRAFT" && within(movement, days, now))
    .forEach((movement) => usage.set(movement.productId, (usage.get(movement.productId) ?? 0) + Math.abs(Number(movement.quantity ?? 0))));
  return usage;
};

export type Suggestion = { line: StockLine; daily: number; coverDays: number | null; suggested: number; urgent: boolean };

/** Même calcul que le planificateur du site : atteindre le seuil ou couvrir la consommation de la période. */
export const planFor = (lines: StockLine[], movements: MovementRow[], days: number, now = Date.now()): Suggestion[] => {
  const usage = usageByPart(movements, days, now);
  return lines
    .filter((line) => line.quantity !== null)
    .map((line) => {
      const onHand = line.quantity!;
      const min = line.product.minStockLevel ?? 0;
      const daily = (usage.get(line.product.id) ?? 0) / days;
      const coverDays = daily > 0 ? onHand / daily : null;
      const suggested = Math.max(0, Math.ceil(Math.max(min, Math.ceil(daily * days)) - onHand));
      return { line, daily, coverDays, suggested, urgent: line.state === "out" || (coverDays !== null && coverDays <= 3) };
    })
    .filter((row) => row.suggested > 0)
    .sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.suggested - a.suggested);
};

export const reportOf = (lines: StockLine[], movements: MovementRow[], days: number, now = Date.now()) => {
  const recent = movements.filter((movement) => movement.status !== "DRAFT" && within(movement, days, now));
  const sum = (rows: MovementRow[]) => rows.reduce((total, row) => total + Math.abs(Number(row.quantity ?? 0)), 0);
  const usage = usageByPart(movements, days, now);
  return {
    parts: lines.length,
    ok: lines.filter((line) => line.state === "ok").length,
    low: lines.filter((line) => line.state === "low").length,
    out: lines.filter((line) => line.state === "out").length,
    value: lines.reduce((total, line) => total + (line.quantity ?? 0) * (line.product.defaultCostPrice ?? 0), 0),
    entered: sum(recent.filter(isEntry)),
    left: sum(recent.filter((movement) => !isEntry(movement))),
    top: lines
      .map((line) => ({ line, quantity: usage.get(line.product.id) ?? 0 }))
      .filter((row) => row.quantity > 0)
      .sort((a, b) => b.quantity - a.quantity)
      .slice(0, 8),
  };
};

/** Droits que YowSpare sait utiliser, comme dans l'écran des rôles du site. */
const MODULES = ["administration", "organizations", "third-parties", "products", "inventory", "procurement", "resources", "settings", "hrm"];
export const isSparePermission = (permission: { code: string; system?: boolean; assignable?: boolean; deprecated?: boolean }) =>
  permission.assignable !== false && !permission.system && !permission.deprecated && MODULES.includes(permission.code.split(":")[0]!);

/** Règle du noyau pour un mot de passe provisoire. */
export const isStrongPassword = (password: string) =>
  password.length >= 10 && /[A-Z]/.test(password) && /[a-z]/.test(password) && /\d/.test(password) && /[^A-Za-z0-9]/.test(password);

const cell = (value: unknown) => `"${String(value ?? "").replace(/"/g, '""')}"`;
/** Point-virgule et marque d'encodage : Excel en français ouvre le fichier sans réglage. */
export const toCsv = (rows: unknown[][]) => rows.map((row) => row.map(cell).join(";")).join("\r\n");

/** Rôles fournis par la plateforme, que personne ne modifie. */
const PROTECTED_ROLES = new Set([
  "GENERAL_ADMIN", "SYSTEM_ADMIN", "IAM_ADMIN", "TENANT_ADMIN", "ORGANIZATION_ADMIN", "AGENCY_ADMIN", "SALES_MANAGER", "INVENTORY_MANAGER",
  "ACCOUNTANT", "TREASURY_OFFICER", "RESOURCE_MANAGER", "HR_MANAGER", "PAYROLL_MANAGER", "BLOCKCHAIN_OPERATOR",
]);
export const isProtectedRole = (role: { code?: string }) => PROTECTED_ROLES.has((role.code ?? "").toUpperCase().replace(/^ROLE_/, ""));
