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
export class OfferNotFoundError extends DomainError {
  constructor() { super("OFFER_NOT_FOUND", "Offre introuvable"); }
}
export class NotOfferOwnerError extends DomainError {
  constructor() { super("NOT_OFFER_OWNER", "Cette offre ne vous appartient pas"); }
}
export class TooManyTasksError extends DomainError {
  constructor() { super("TOO_MANY_TASKS", "Une offre contient 10 tâches au maximum"); }
}
export class TaskNameTakenError extends DomainError {
  constructor() { super("TASK_NAME_TAKEN", "Ce nom de tâche existe déjà dans l'offre"); }
}
export class InvalidDeadlineError extends DomainError {
  constructor() { super("INVALID_DEADLINE", "La deadline doit être au plus tôt demain"); }
}
export class UnknownSkillError extends DomainError {
  constructor() { super("UNKNOWN_SKILL", "Compétence inconnue"); }
}