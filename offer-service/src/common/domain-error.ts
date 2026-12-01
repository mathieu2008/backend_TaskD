export class DomainError extends Error {
  constructor(public readonly code: string, message: string) {
    super(message);
  }
}
export class InvalidBudgetError extends DomainError {
  constructor() { super("INVALID_BUDGET", "Le budget minimum doit être inférieur au maximum"); }
}
export class NotDelegatorError extends DomainError {
  constructor() { super("NOT_DELEGATOR", "Seul un délégueur peut créer une offre"); }
}