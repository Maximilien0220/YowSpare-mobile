/** Un code lisible tiré d'un nom : « Pièces d'usure » donne « PIECES-D-USURE ». */
export const codeFrom = (name: string, length = 32) =>
  name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toUpperCase()
    .slice(0, length);

/** Le rayonnage est la première lettre de l'emplacement : A1, A-01-3. */
export const rackOf = (bin?: string) => bin?.trim().match(/^[A-Za-z]+/)?.[0].toUpperCase() ?? null;
