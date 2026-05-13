import React from "react";
import { AlertTriangle, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";

interface Props {
  children: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    console.error("ErrorBoundary caught:", error, info);
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-screen items-center justify-center bg-background px-6">
          <div className="max-w-md text-center">
            <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-destructive/10">
              <AlertTriangle className="h-8 w-8 text-destructive" />
            </div>
            <h1 className="mb-2 font-display text-2xl font-bold text-foreground">Something went wrong</h1>
            <p className="mb-2 text-sm text-muted-foreground">
              An unexpected error occurred.
            </p>
            {this.state.error && (
              <div className="mb-6 rounded-xl bg-secondary/50 p-4 text-left text-xs font-mono text-destructive">
                <p className="font-bold mb-1">{this.state.error.name}: {this.state.error.message}</p>
                <div className="max-h-32 overflow-auto opacity-70">
                  {this.state.error.stack}
                </div>
              </div>
            )}
            <div className="flex justify-center gap-3">
              <Button onClick={this.handleRetry} className="gradient-hero border-0 text-primary-foreground">
                <RefreshCw className="mr-2 h-4 w-4" /> Try Again
              </Button>
              <Button variant="outline" onClick={() => (window.location.href = "/")}>
                Go Home
              </Button>
            </div>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
