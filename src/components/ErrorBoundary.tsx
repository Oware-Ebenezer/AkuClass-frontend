import { Component, type ErrorInfo, type ReactNode } from 'react';
import { ErrorState } from './ui/ErrorState';

interface Props { children: ReactNode; }
interface State { failed: boolean; }

/**
 * Shows a message instead of a blank page when a screen crashes while rendering.
 * The error itself is never shown to the user: it may contain student details.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };

  static getDerivedStateFromError(): State {
    return { failed: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    if (import.meta.env.DEV) console.error('Screen crashed:', error, info.componentStack);
  }

  render() {
    if (!this.state.failed) return this.props.children;
    return (
      <ErrorState title="Something went wrong" message="This screen could not be shown. Anything you had not saved may be lost."
        onRetry={() => this.setState({ failed: false })} />
    );
  }
}
