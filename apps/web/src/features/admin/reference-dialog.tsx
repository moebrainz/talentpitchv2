'use client';

import {
  COMPETITION_LEVEL_LABELS,
  type ReferenceKind,
  SPORT_LABELS,
  TEAM_TYPE_LABELS,
} from '@unboxtalent/shared';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ApiForm, Checkbox, SelectField, Submit, TextField } from '@/components/ui/form';
import { type Option, toOptions } from '@/lib/format';

export type ReferenceRow = { id: string; name: string; active: boolean } & Record<string, unknown>;
interface FieldSpec {
  name: string;
  label: string;
  hint?: string;
  type?: 'text' | 'number' | 'date';
  optional?: boolean;
  options?: Option[] | 'countries';
}
const sport: FieldSpec = { name: 'sportId', label: 'Sport', options: toOptions(SPORT_LABELS) };
const country: FieldSpec = { name: 'countryId', label: 'Country', options: 'countries' };
const order: FieldSpec = { name: 'sortOrder', label: 'Order in lists', type: 'number' };

const FIELDS: Record<ReferenceKind, FieldSpec[]> = {
  countries: [{ name: 'code', label: '2-letter code' }],
  regions: [country],
  positions: [
    sport,
    { name: 'code', label: 'Short code', hint: 'For example, GK' },
    { name: 'group', label: 'Group', hint: 'For example, Defence' },
    order,
  ],
  metrics: [
    sport,
    { name: 'key', label: 'Key', hint: 'Used in links and exports. Do not change it once figures exist.' },
    { name: 'shortLabel', label: 'Short label' },
    {
      name: 'valueType',
      label: 'Kind of number',
      options: toOptions({ INTEGER: 'Whole number', DECIMAL: 'Decimal', PERCENT: 'Percentage' }),
    },
    { name: 'maxValue', label: 'Highest value allowed', type: 'number' },
    order,
  ],
  competitions: [
    sport,
    { name: 'level', label: 'Level', options: toOptions(COMPETITION_LEVEL_LABELS) },
    { name: 'organiser', label: 'Organiser', optional: true },
    { ...country, optional: true },
  ],
  seasons: [
    { name: 'startDate', label: 'Starts', type: 'date' },
    { name: 'endDate', label: 'Ends', type: 'date' },
  ],
  teams: [sport, { name: 'type', label: 'Kind of team', options: toOptions(TEAM_TYPE_LABELS) }, country],
};

export function ReferenceDialog({
  kind,
  noun,
  row,
  countries,
}: {
  kind: ReferenceKind;
  noun: string;
  row?: ReferenceRow;
  countries: Option[];
}) {
  return (
    <Dialog
      trigger={
        <Button
          size={row ? 'sm' : 'md'}
          variant={row ? 'secondary' : 'primary'}
          aria-label={row && `Edit ${row.name}`}
        >
          {row ? 'Edit' : `Add ${noun}`}
        </Button>
      }
      title={row ? `Edit ${row.name}` : `Add ${noun}`}
      description={row && 'Changes show up everywhere this is used.'}
    >
      {(close) => (
        <ApiForm
          method={row ? 'PUT' : 'POST'}
          path={`/admin/reference/${kind}${row ? `/${row.id}` : ''}`}
          success="Saved"
          onDone={close}
          body={(values) => ({ ...values, active: values.on('active') })}
        >
          <TextField name="name" label="Name" defaultValue={row?.name} maxLength={120} />
          {FIELDS[kind].map(({ options, type, ...field }) => {
            const value = row?.[field.name] == null ? undefined : String(row[field.name]);
            return options ? (
              <SelectField
                key={field.name}
                {...field}
                options={options === 'countries' ? countries : options}
                defaultValue={value}
                placeholder={field.optional ? 'None' : 'Choose…'}
              />
            ) : (
              <TextField key={field.name} {...field} type={type ?? 'text'} defaultValue={value} />
            );
          })}
          <Checkbox
            name="active"
            label="In use"
            hint="Switch off to stop people choosing it. Records that already use it are kept."
            defaultChecked={row?.active ?? true}
          />
          <Submit>Save</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}
