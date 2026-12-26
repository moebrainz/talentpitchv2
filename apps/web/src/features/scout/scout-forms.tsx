'use client';

import {
  CONNECTION_PURPOSE_LABELS,
  type EvaluationNoteDto,
  type ShortlistSummaryDto,
  type SportId,
} from '@unboxtalent/shared';
import { BookmarkPlus, Send } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Skeleton } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { ActionButton, Dialog } from '@/components/ui/dialog';
import { ApiForm, Checkbox, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { RequestError, send } from '@/lib/api-client';
import { toOptions } from '@/lib/format';

const NEW = 'new';

export function SaveToShortlist({
  publicId,
  name,
  size = 'sm',
}: {
  publicId: string;
  name: string;
  size?: 'sm' | 'md';
}) {
  return (
    <Dialog
      trigger={
        <Button variant="secondary" size={size} aria-label={`Save ${name} to a shortlist`}>
          <BookmarkPlus aria-hidden /> Save
        </Button>
      }
      title={`Save ${name}`}
      description="Shortlists are private to you. The player only sees how many scouts have saved them."
    >
      {(close) => <ShortlistPicker publicId={publicId} onDone={close} />}
    </Dialog>
  );
}

function ShortlistPicker({ publicId, onDone }: { publicId: string; onDone: () => void }) {
  const [lists, setLists] = useState<ShortlistSummaryDto[]>();
  const [chosen, setChosen] = useState(NEW);
  useEffect(() => {
    send<ShortlistSummaryDto[]>('GET', '/shortlists').then(
      (found) => {
        setLists(found);
        setChosen(found[0]?.id ?? NEW);
      },
      (error: Error) => {
        toast.error(error.message);
        onDone();
      },
    );
    // Runs once each time the dialog opens.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  if (!lists) return <Skeleton className="h-40" />;
  const creating = chosen === NEW;
  return (
    <ApiForm<{ id: string }>
      path={creating ? '/shortlists' : `/shortlists/${chosen}/athletes`}
      body={(values) => (creating ? { name: values.name } : { athleteId: publicId, note: values.note })}
      onDone={async (created, values) => {
        try {
          if (creating)
            await send('POST', `/shortlists/${created.id}/athletes`, {
              athleteId: publicId,
              note: values.note,
            });
          toast.success('Saved to your shortlist');
        } catch (error) {
          if (!(error instanceof RequestError)) throw error;
          toast.error(error.message);
        }
        onDone();
      }}
    >
      {lists.length > 0 && (
        <SelectField
          name="list"
          label="Shortlist"
          options={[
            ...lists.map(({ id, name }) => ({ value: id, label: name })),
            { value: NEW, label: 'New shortlist' },
          ]}
          value={chosen}
          onChange={(event) => setChosen(event.target.value)}
          placeholder={null}
        />
      )}
      {creating && (
        <TextField
          name="name"
          label="Name of the new shortlist"
          hint="For example, Left backs for pre-season"
          maxLength={80}
        />
      )}
      <TextArea name="note" label="Why this player?" optional rows={2} maxLength={500} />
      <Submit>Save player</Submit>
    </ApiForm>
  );
}

export function NewShortlist() {
  const router = useRouter();
  return (
    <Dialog trigger={<Button>New shortlist</Button>} title="New shortlist">
      {() => (
        <ApiForm<{ id: string }>
          path="/shortlists"
          success="Shortlist created"
          refresh={false}
          onDone={({ id }) => router.push(`/scout/shortlists/${id}`)}
        >
          <TextField name="name" label="Name" maxLength={80} />
          <Submit>Create shortlist</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

export function DeleteShortlist({ id }: { id: string }) {
  const router = useRouter();
  return (
    <ActionButton
      method="DELETE"
      variant="secondary"
      path={`/shortlists/${id}`}
      success="Shortlist deleted"
      onDone={() => router.push('/scout/shortlists')}
      confirm={{
        title: 'Delete this shortlist?',
        text: 'The players are not told. This cannot be undone.',
        action: 'Delete',
      }}
    >
      Delete shortlist
    </ActionButton>
  );
}

export function RequestContact({
  publicId,
  name,
  guardian,
}: {
  publicId: string;
  name: string;
  guardian: boolean;
}) {
  return (
    <Dialog
      trigger={
        <Button className="w-full">
          <Send aria-hidden /> Request contact
        </Button>
      }
      title={`Contact ${name}`}
      description={
        guardian
          ? 'This player is under age, so your request goes to their parent or guardian.'
          : 'The player decides whether to answer. You see an email address only if they choose to share it.'
      }
    >
      {(close) => (
        <ApiForm
          path="/connections"
          success="Request sent"
          onDone={close}
          body={(values) => ({ athleteId: publicId, purpose: values.purpose, message: values.message })}
        >
          <SelectField name="purpose" label="Purpose" options={toOptions(CONNECTION_PURPOSE_LABELS)} />
          <TextArea
            name="message"
            label="Message"
            rows={5}
            hint="Say who you are, what you saw and what would happen next. Leave out phone numbers, emails and links."
            maxLength={1000}
          />
          <p className="text-sm text-muted">
            Never ask for money, travel documents or private photos. We suspend scouts who do.
          </p>
          <Submit>Send request</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

export function NoteForm({
  publicId,
  note,
  onDone,
}: {
  publicId?: string;
  note?: EvaluationNoteDto;
  onDone?: () => void;
}) {
  const [version, setVersion] = useState(0);
  return (
    <ApiForm
      key={version}
      method={note ? 'PATCH' : 'POST'}
      path={note ? `/evaluation-notes/${note.id}` : `/athletes/${publicId}/evaluation-notes`}
      success="Note saved"
      body={(values) => ({ body: values.body, sharedWithOrganisation: values.on('sharedWithOrganisation') })}
      onDone={() => {
        setVersion(version + 1);
        onDone?.();
      }}
    >
      <TextArea
        name="body"
        label="Evaluation note"
        rows={4}
        hint="The player never sees this. They can ask for a copy of information about them, so keep it fair."
        defaultValue={note?.body}
        maxLength={4000}
      />
      <Checkbox
        name="sharedWithOrganisation"
        label="Share with verified colleagues in my organisation"
        defaultChecked={note?.sharedWithOrganisation}
      />
      <Submit size="sm">Save note</Submit>
    </ApiForm>
  );
}

export function EditNote({ note }: { note: EvaluationNoteDto }) {
  return (
    <div className="mt-3 flex gap-2">
      <Dialog
        trigger={
          <Button variant="secondary" size="sm">
            Edit
          </Button>
        }
        title="Edit note"
      >
        {(close) => <NoteForm note={note} onDone={close} />}
      </Dialog>
      <ActionButton
        method="DELETE"
        variant="ghost"
        size="sm"
        path={`/evaluation-notes/${note.id}`}
        success="Note deleted"
        confirm={{ title: 'Delete this note?', text: 'This cannot be undone.', action: 'Delete' }}
      >
        Delete
      </ActionButton>
    </div>
  );
}

export function SaveComparison({ sport, ids }: { sport: SportId; ids: string[] }) {
  return (
    <Dialog trigger={<Button variant="secondary">Save comparison</Button>} title="Save this comparison">
      {(close) => (
        <ApiForm
          path="/comparisons"
          success="Comparison saved"
          onDone={close}
          body={(values) => ({ name: values.name, sport, athleteIds: ids })}
        >
          <TextField name="name" label="Name" maxLength={80} />
          <Submit>Save</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}
