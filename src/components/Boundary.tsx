"use client";
import { Component, type ReactNode } from "react";
export class Boundary extends Component<
  { children: ReactNode; label: string },
  { failed: boolean }
> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="glass block" role="alert">
        <p>{this.props.label}</p>
        <button onClick={() => this.setState({ failed: false })}>
          Erneut versuchen · Retry
        </button>
      </div>
    ) : (
      this.props.children
    );
  }
}
