import { v6 as uuidv6 } from 'uuid';

export function generateUUID(): string {
  return uuidv6();
}
