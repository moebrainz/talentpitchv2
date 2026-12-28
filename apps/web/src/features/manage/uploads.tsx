'use client';

import {
  DOCUMENT_MIME_TYPES,
  IMAGE_MIME_TYPES,
  MAX_DOCUMENT_BYTES,
  MAX_IMAGE_BYTES,
  type SportId,
  SPORT_LABELS,
} from '@unboxtalent/shared';
import { FileCheck2, Upload } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useId, useRef, useState } from 'react';
import { toast } from 'sonner';
import { Alert } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import { ApiForm, Checkbox, Choices, SelectField, Submit, TextArea, TextField } from '@/components/ui/form';
import { RequestError, shrinkImage, upload } from '@/lib/api-client';

const megabytes = (bytes: number) => Math.round(bytes / 1024 / 1024);

function Progress({ percent }: { percent: number }) {
  return (
    <div>
      <div
        role="progressbar"
        aria-label="Upload progress"
        aria-valuenow={percent}
        aria-valuemin={0}
        aria-valuemax={100}
        className="h-2.5 overflow-hidden rounded-full bg-line"
      >
        <div className="h-full bg-pitch-500 transition-[width]" style={{ width: `${percent}%` }} />
      </div>
      <p className="mt-1 text-sm text-muted">
        {percent < 100 ? `Uploading, ${percent}%` : 'Checking the file…'}
      </p>
    </div>
  );
}

export function PhotoDialog({ athleteRef, minor }: { athleteRef: string; minor: boolean }) {
  return (
    <Dialog
      trigger={<Button variant="secondary">Add a photo</Button>}
      title="Add a photo"
      description="We make the photo smaller before sending it, and remove location details."
    >
      {(close) => <PhotoForm athleteRef={athleteRef} minor={minor} onDone={close} />}
    </Dialog>
  );
}

function PhotoForm({
  athleteRef,
  minor,
  onDone,
}: {
  athleteRef: string;
  minor: boolean;
  onDone: () => void;
}) {
  const router = useRouter();
  const id = useId();
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState('');
  async function submit(event: React.SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (percent !== null) return;
    const values = new FormData(event.currentTarget);
    const file = values.get('file') as File;
    if (!file.size) return setError('Choose a photo.');
    if (values.get('rightsConfirmed') !== 'on')
      return setError('Confirm that you have the right to share this photo.');
    setError('');
    setPercent(0);
    try {
      const small = await shrinkImage(file);
      if (small.size > MAX_IMAGE_BYTES)
        throw new RequestError({
          statusCode: 413,
          code: 'TOO_LARGE',
          message: `Choose a photo smaller than ${megabytes(MAX_IMAGE_BYTES)} MB.`,
        });
      // Text fields go first, because the server reads the form in order.
      const form = new FormData();
      form.set('purpose', String(values.get('purpose')));
      form.set('title', String(values.get('title')));
      form.set('rightsConfirmed', 'true');
      form.set('file', small, 'photo');
      await upload(`/athletes/${athleteRef}/photos`, form, setPercent);
      toast.success('Photo uploaded. It appears once a moderator approves it.');
      onDone();
      router.refresh();
    } catch (problem) {
      if (!(problem instanceof RequestError)) throw problem;
      setError(problem.message);
      setPercent(null);
    }
  }
  return (
    <form onSubmit={submit} noValidate className="space-y-5">
      <Choices
        legend="What is it for?"
        name="purpose"
        columns="sm:grid-cols-2"
        defaultValue="PROFILE_PHOTO"
        options={[
          { value: 'PROFILE_PHOTO', label: 'Profile photo', hint: 'A clear picture of your face' },
          { value: 'GALLERY', label: 'Gallery', hint: 'Action shots and team photos' },
        ]}
      />
      <div>
        <label htmlFor={id} className="mb-1.5 block font-medium">
          Photo
        </label>
        <input
          id={id}
          name="file"
          type="file"
          accept={IMAGE_MIME_TYPES.join(',')}
          className="w-full rounded-control border border-field p-2 file:mr-3 file:min-h-9 file:rounded-control file:border-0 file:bg-pitch-100 file:px-3 file:font-semibold file:text-pitch-900"
        />
      </div>
      <TextField name="title" label="Caption" optional maxLength={100} />
      <Checkbox
        name="rightsConfirmed"
        label="I have the right to share this photo, and everyone who can be recognised in it has agreed."
        hint={minor ? 'If other children are in the photo, their parents must have agreed too.' : undefined}
      />
      {error && <Alert tone="bad">{error}</Alert>}
      {percent !== null && <Progress percent={percent} />}
      <Button type="submit" aria-disabled={percent !== null}>
        {error ? 'Try again' : 'Upload photo'}
      </Button>
    </form>
  );
}

export function VideoDialog({ athleteRef, sports }: { athleteRef: string; sports: SportId[] }) {
  return (
    <Dialog
      trigger={<Button>Add a video</Button>}
      title="Add a highlight video"
      description="Paste a link from YouTube or Vimeo."
    >
      {(close) => (
        <ApiForm
          path={`/athletes/${athleteRef}/videos`}
          success="Video added. It appears once a moderator approves it."
          onDone={close}
          body={(values) => ({
            ...values,
            all: undefined,
            on: undefined,
            rightsConfirmed: values.on('rightsConfirmed'),
          })}
        >
          {sports.length > 1 ? (
            <SelectField
              name="sport"
              label="Sport"
              options={sports.map((sport) => ({ value: sport, label: SPORT_LABELS[sport] }))}
              placeholder={null}
            />
          ) : (
            <input type="hidden" name="sport" value={sports[0]} />
          )}
          <TextField
            name="url"
            label="Video link"
            type="url"
            inputMode="url"
            placeholder="https://www.youtube.com/watch?v=…"
          />
          <TextField
            name="title"
            label="Title"
            hint="For example, Two goals in the state league final"
            maxLength={100}
          />
          <div className="grid gap-5 sm:grid-cols-2">
            <TextField name="eventDate" label="Match date" type="date" optional />
            <TextField name="competitionName" label="Competition" optional maxLength={120} />
          </div>
          <TextArea
            name="description"
            label="What should scouts look for?"
            optional
            rows={2}
            hint="For example, I am number 11 in green."
            maxLength={400}
          />
          <Checkbox name="rightsConfirmed" label="I have the right to share this video." />
          <Submit>Add video</Submit>
        </ApiForm>
      )}
    </Dialog>
  );
}

/** Uploads proof straight away and hands the document ids to the form around it. */
export function EvidenceUpload({ label, hint }: { label: string; hint: string }) {
  const id = useId();
  const input = useRef<HTMLInputElement>(null);
  const [files, setFiles] = useState<{ id: string; name: string }[]>([]);
  const [percent, setPercent] = useState<number | null>(null);
  const [error, setError] = useState('');
  async function add(file: File | undefined) {
    if (!file) return;
    setError('');
    setPercent(0);
    try {
      // Phone photos of documents are often too big to send as they are. The server keeps 2400 pixels.
      const small = file.type.startsWith('image/') ? await shrinkImage(file, 2400) : file;
      if (small.size > MAX_DOCUMENT_BYTES)
        throw new RequestError({
          statusCode: 413,
          code: 'TOO_LARGE',
          message: `This file is larger than ${megabytes(MAX_DOCUMENT_BYTES)} MB.`,
        });
      const form = new FormData();
      form.set('file', small, file.name);
      const saved = await upload<{ id: string; name: string }>('/media/evidence', form, setPercent);
      setFiles((before) => [...before, saved]);
    } catch (problem) {
      if (!(problem instanceof RequestError)) throw problem;
      setError(`${problem.message} You can choose the file again.`);
    } finally {
      setPercent(null);
      if (input.current) input.current.value = '';
    }
  }
  return (
    <div>
      <label htmlFor={id} className="block font-medium">
        {label}
      </label>
      <p id={`${id}-hint`} className="mb-2 text-sm text-muted">
        {hint} PDF, JPEG, PNG or WebP. PDFs can be up to {megabytes(MAX_DOCUMENT_BYTES)} MB.
      </p>
      {files.length > 0 && (
        <ul className="mb-2 space-y-1">
          {files.map((file) => (
            <li key={file.id} className="flex items-center gap-2">
              <FileCheck2 aria-hidden className="size-5 text-pitch-700" /> {file.name}
              <input type="hidden" name="evidenceIds" value={file.id} />
            </li>
          ))}
        </ul>
      )}
      {files.length < 5 && (
        <div className="relative flex min-h-20 items-center justify-center gap-2 rounded-control border border-dashed border-field text-muted has-focus-visible:outline-3 has-focus-visible:outline-info-700">
          <Upload aria-hidden className="size-5" />{' '}
          {files.length ? 'Add another document' : 'Choose a document'}
          <input
            ref={input}
            id={id}
            type="file"
            accept={DOCUMENT_MIME_TYPES.join(',')}
            aria-describedby={`${id}-hint`}
            disabled={percent !== null}
            onChange={(event) => void add(event.target.files?.[0])}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
          />
        </div>
      )}
      <div aria-live="polite" className="mt-2">
        {percent !== null && <Progress percent={percent} />}
        {error && <p className="text-sm font-medium text-danger-700">{error}</p>}
      </div>
    </div>
  );
}
