// Remplace `base44:runtime` : les secrets viennent des variables d'environnement (Vercel).
export const secrets = {
  get(name) {
    return (typeof process !== "undefined" && process.env?.[name]) || undefined;
  },
};
