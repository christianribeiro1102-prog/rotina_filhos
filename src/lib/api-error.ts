/** Erro de API compartilhado entre o cliente HTTP e o modo local (sem banco). */
export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
    this.name = "ApiError";
  }
}
