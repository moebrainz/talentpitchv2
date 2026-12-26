'use client';

import { X } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { AlertDialog, Dialog as Radix } from 'radix-ui';
import { type ComponentProps, type ReactNode, useState } from 'react';
import { toast } from 'sonner';
import { type Method, RequestError, send } from '@/lib/api-client';
import { Button } from './button';

const overlay = 'fixed inset-0 z-50 bg-pitch-950/60';
const panel =
  'fixed z-50 bg-white shadow-raised max-sm:inset-x-0 max-sm:bottom-0 max-sm:max-h-[92dvh] max-sm:rounded-t-2xl sm:top-1/2 sm:left-1/2 sm:max-h-[88dvh] sm:w-[calc(100%-3rem)] sm:max-w-lg sm:-translate-1/2 sm:rounded-card overflow-y-auto p-5 sm:p-6';

/** A bottom sheet on phones and a centred dialog on larger screens. */
export function Dialog({
  trigger,
  title,
  description,
  children,
}: {
  trigger: ReactNode;
  title: string;
  description?: ReactNode;
  children: (close: () => void) => ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <Radix.Root open={open} onOpenChange={setOpen}>
      <Radix.Trigger asChild>{trigger}</Radix.Trigger>
      <Radix.Portal>
        <Radix.Overlay className={overlay} />
        <Radix.Content className={panel} {...(!description && { 'aria-describedby': undefined })}>
          <div className="mb-4 flex items-start justify-between gap-4">
            <div>
              <Radix.Title className="text-xl">{title}</Radix.Title>
              {description && (
                <Radix.Description className="mt-1 text-muted">{description}</Radix.Description>
              )}
            </div>
            <Radix.Close
              className="-mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-control hover:bg-wash"
              aria-label="Close"
            >
              <X aria-hidden className="size-5" />
            </Radix.Close>
          </div>
          {children(() => setOpen(false))}
        </Radix.Content>
      </Radix.Portal>
    </Radix.Root>
  );
}

/** A button that calls the API once. With `confirm`, it asks first. */
export function ActionButton({
  method = 'POST',
  path,
  body,
  success,
  confirm,
  onDone,
  children,
  ...props
}: Omit<ComponentProps<typeof Button>, 'onClick'> & {
  method?: Method;
  path: string;
  body?: unknown;
  success?: string;
  confirm?: { title: string; text: ReactNode; action: string };
  onDone?: () => void;
}) {
  const router = useRouter();
  const [pending, setPending] = useState(false);
  async function run() {
    if (pending) return;
    setPending(true);
    try {
      await send(method, path, body);
      if (success) toast.success(success);
      onDone?.();
      router.refresh();
    } catch (error) {
      if (!(error instanceof RequestError)) throw error;
      toast.error(error.message);
    } finally {
      setPending(false);
    }
  }
  if (!confirm) {
    return (
      <Button aria-disabled={pending} onClick={run} {...props}>
        {children}
      </Button>
    );
  }
  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger asChild>
        <Button aria-disabled={pending} {...props}>
          {children}
        </Button>
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Overlay className={overlay} />
        <AlertDialog.Content className={panel}>
          <AlertDialog.Title className="text-xl">{confirm.title}</AlertDialog.Title>
          <AlertDialog.Description className="mt-2 text-muted">{confirm.text}</AlertDialog.Description>
          <div className="mt-6 flex flex-wrap justify-end gap-3">
            <AlertDialog.Cancel asChild>
              <Button variant="secondary">Cancel</Button>
            </AlertDialog.Cancel>
            <AlertDialog.Action asChild>
              <Button variant={props.variant === 'danger' ? 'danger' : 'primary'} onClick={run}>
                {confirm.action}
              </Button>
            </AlertDialog.Action>
          </div>
        </AlertDialog.Content>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
