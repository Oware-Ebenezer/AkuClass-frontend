import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { expect, it } from 'vitest';
import type { Audience } from '../../../types/announcement';
import type { ClassListItem } from '../../../types/class';
import { AudiencePicker } from './AudiencePicker';

const classes = [{ id: 'j', name: 'JHS 1A', division: 'JHS' }, { id: 's', name: 'SHS 1 Business', division: 'SHS' }] as ClassListItem[];
let value: Audience[] = [];
function Form() {
  const [v, set] = useState<Audience[]>([]);
  return <AudiencePicker offered={['SCHOOL', 'JHS', 'SHS', 'CLASS', 'STAFF']} classes={classes} value={v} disabled={false} onChange={(next) => { value = next; set(next); }} />;
}

it('combines groups and classes without repeating a class already covered', async () => {
  render(<Form />);
  await userEvent.selectOptions(screen.getByLabelText('Add a class'), 'JHS 1A');
  await userEvent.selectOptions(screen.getByLabelText('Add a class'), 'SHS 1 Business');
  await userEvent.click(screen.getByLabelText('JHS 1–3'));
  expect(value).toEqual([{ audience_type: 'CLASS', target_id: 's' }, { audience_type: 'JHS', target_id: null }]);
  await userEvent.click(screen.getByRole('button', { name: 'Remove SHS 1 Business' }));
  expect(value).toEqual([{ audience_type: 'JHS', target_id: null }]);
  await userEvent.click(screen.getByLabelText('Entire School'));
  expect(value).toEqual([{ audience_type: 'SCHOOL', target_id: null }]);
  expect(screen.queryByLabelText('Add a class')).toBeNull();
});
