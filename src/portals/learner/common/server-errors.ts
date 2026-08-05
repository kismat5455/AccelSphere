export class LearnerResourceNotFoundError extends Error {
  constructor(resource: string) {
    super(`${resource} not found`)
    this.name = 'LearnerResourceNotFoundError'
  }
}

export class LearnerConflictError extends Error {
  constructor(message = 'The resource changed. Reload and try again.') {
    super(message)
    this.name = 'LearnerConflictError'
  }
}

export class LearnerUpstreamError extends Error {
  constructor(
    message = 'The AI service could not complete this request.',
    options?: ErrorOptions,
  ) {
    super(message, options)
    this.name = 'LearnerUpstreamError'
  }
}
