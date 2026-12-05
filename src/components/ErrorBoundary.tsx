import { Component, type ErrorInfo, type ReactNode } from 'react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = 'Something went wrong while loading Bradbury Town Hall.';
    try {
      const parsed = JSON.parse(error.message) as { error?: string };
      if (parsed.error) {
        readable = parsed.error.includes('Missing or insufficient permissions')
          ? 'Action blocked: creator sign-in with the authorized email is required.'
          : parsed.error;
      }
    } catch {
      if (error.message) readable = error.message;
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F6F8FB] flex items-center justify-center p-6">
          <div className="bg-white border border-[#DCE3EE] rounded-xl p-8 max-w-md w-full space-y-4">
            <h1 className="font-display text-2xl font-bold text-[#0B2240]">
              Bradbury Town Hall
            </h1>
            <p className="text-sm text-[#475569] leading-relaxed">{this.state.message}</p>
            <button
              type="button"
              onClick={() => this.setState({ hasError: false, message: '' })}
              className="px-4 py-2 text-sm font-semibold text-white bg-[#00539F] hover:bg-[#003D7A] rounded-lg transition-colors"
            >
              Return to Hall
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
