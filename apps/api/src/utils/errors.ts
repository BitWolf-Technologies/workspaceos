export class AppError extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function assert(
  value: unknown,
  status = 404,
  message = "Record not found",
): asserts value {
  if (!value) throw new AppError(status, message);
}
