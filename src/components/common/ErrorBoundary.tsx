import { Component, type ErrorInfo, type ReactNode } from 'react'
import { AlertTriangle, RotateCcw } from 'lucide-react'
import { Button } from '../ui/Button'

interface ErrorBoundaryProps {
  children: ReactNode
}

interface ErrorBoundaryState {
  hasError: boolean
  errorMessage: string
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  public state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: '',
  }

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error.message || 'An unexpected error occurred.',
    }
  }

  public componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('GATHR ErrorBoundary caught an error:', error, info.componentStack)
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: '' })
  }

  public render() {
    if (this.state.hasError) {
      return (
        <div className="flex min-h-[60vh] items-center justify-center p-6">
          <div className="gathr-card-accent max-w-md p-6 text-center">
            <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#6F2232]/35 text-[#FF6B93]">
              <AlertTriangle className="h-6 w-6" />
            </div>
            <h2 className="text-lg font-semibold text-[var(--gathr-text-primary)]">
              Something went wrong
            </h2>
            <p className="mt-2 text-sm text-[var(--gathr-text-secondary)]">
              {this.state.errorMessage}
            </p>
            <div className="mt-5 flex justify-center gap-3">
              <Button
                variant="primary"
                leftIcon={<RotateCcw className="h-4 w-4" />}
                onClick={this.handleReset}
              >
                Try again
              </Button>
            </div>
          </div>
        </div>
      )
    }

    return this.props.children
  }
}
