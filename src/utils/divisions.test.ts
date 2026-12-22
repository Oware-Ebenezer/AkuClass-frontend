import { describe, expect, it } from 'vitest';
import { managedDivisions } from './divisions';

describe('the divisions an admin manages (§8.1)', () => {
  it.each([
    ['JHS', 'JHS', ['JHS']], ['SHS', 'SHS', ['SHS']], ['JHS_SHS', 'JHS', ['JHS']], ['JHS_SHS', 'SHS', ['SHS']], ['JHS_SHS', 'BOTH', ['JHS', 'SHS']],
    ['JHS', 'SHS', []], ['JHS_SHS', null, []],
  ] as const)('%s school, %s scope', (type, scope, expected) => {
    expect(managedDivisions(type, scope)).toEqual(expected);
  });
});
