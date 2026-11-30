export class AppError extends Error {
  constructor(
    message,
    statusCode = 400,
    code = "BAD_REQUEST",
    publicMessage = null,
  ) {
    super(message);

    this.name = "AppError";
    this.statusCode = statusCode;
    this.code = code;
    this.publicMessage = publicMessage || message;
    this.isOperational = true;

    Error.captureStackTrace?.(this, this.constructor);
  }
}
