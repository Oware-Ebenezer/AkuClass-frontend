import { useState, type ComponentProps } from 'react';
import { Icon } from './Icon';
import { Input } from './Input';

type Props = Omit<ComponentProps<typeof Input>, 'type' | 'trailing'>;

export function PasswordInput({ label = 'Password', ...rest }: Props) {
  const [shown, setShown] = useState(false);
  return (
    <Input
      {...rest} label={label} type={shown ? 'text' : 'password'} autoCapitalize="none" autoCorrect="off" spellCheck={false}
      trailing={
        <button
          type="button" aria-pressed={shown} aria-label={`Show ${label.toLowerCase()}`}
          className="absolute right-1 flex size-8 items-center justify-center rounded-lg text-charcoal-muted hover:text-charcoal focus-visible:outline-2 focus-visible:outline-teal"
          onClick={() => setShown((s) => !s)}
        >
          <Icon name={shown ? 'visibility_off' : 'visibility'} />
        </button>
      }
    />
  );
}
