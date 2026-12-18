import { Request, Response } from 'express';

export type RequestMethod = 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';

export interface EndpointConfig<
  Params = Record<string, string>,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any,
> {
  method: RequestMethod;
  path: string;
  callback: (req: Request<Params, ResBody, ReqBody, ReqQuery>, res: Response<ResBody>) => any;
}

const endpointRegistry = new Map<string, EndpointConfig<any, any, any, any>>();

function normalizePath(path: string): string {
  return path.replace(/:[a-zA-Z0-9_]+/g, ':param');
}

/**
 * Rejestruje nowy endpoint i dodaje go do globalnego rejestru.
 * Umożliwia ścisłe typowanie poszczególnych elementów żądania i odpowiedzi HTTP w Express.js.
 *
 * @template Params - Typ parametrów osadzonych w ścieżce URL (odczytywane z `req.params`, np. `{ id: string }` dla `/users/:id`).
 * @template ResBody - Typ struktury zwracanej w ciele odpowiedzi (wymusza poprawny format w `res.json()` lub `res.send()`).
 * @template ReqBody - Typ ciała żądania przychodzącego od klienta (odczytywane z `req.body`, głównie dla POST/PUT).
 * @template ReqQuery - Typ parametrów przekazywanych w łańcuchu zapytania (odczytywane z `req.query`, np. `{ sort: 'asc' | 'desc' }`).
 *
 * @param config - Obiekt konfiguracyjny endpointu zawierający metodę HTTP, ścieżkę oraz callback (handler).
 */
export function defineEndpoint<
  Params = Record<string, string>,
  ResBody = any,
  ReqBody = any,
  ReqQuery = any,
>(config: EndpointConfig<Params, ResBody, ReqBody, ReqQuery>): void {
  const { method, path, callback } = config;

  const normalizedPath = normalizePath(path);
  const collisionKey = `${method}:${normalizedPath}`;

  if (endpointRegistry.has(collisionKey)) {
    console.warn(
      `[Endpoint Registration Warning] Wykryto kolizję tras. Ścieżka ${method} ${path} pokrywa się z już zarejestrowanym wzorcem strukturalnym (${collisionKey}) i zostanie nadpisana.`,
    );
  }

  endpointRegistry.set(collisionKey, config as EndpointConfig<any, any, any, any>);
  console.log(`Successfully registered endpoint: ${method} ${path}`);
}

export function getAllEndpoints(): Array<EndpointConfig<any, any, any, any>> {
  return Array.from(endpointRegistry.values());
}
