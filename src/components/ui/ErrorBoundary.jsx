'use client';
import { Component } from 'react';
import { ErrorState } from './States';

/** Client-side error boundary so one failing widget doesn't take the page down. */
export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error, info?.componentStack);
  }

  render() {
    if (this.state.error) {
      return (
        this.props.fallback ?? (
          <ErrorState
            className="container-vault my-4"
            title={this.props.title || 'This section failed to load'}
            message={this.state.error.message}
            action={
              <button type="button" className="btn-secondary" onClick={() => this.setState({ error: null })}>
                Try again
              </button>
            }
          />
        )
      );
    }
    return this.props.children;
  }
}
