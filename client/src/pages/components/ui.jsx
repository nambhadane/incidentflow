import React from 'react';

// Simple reusable UI components
export function Card({ children, className = '' }) {
  return (
    <div className={`bg-card text-card-foreground rounded-lg border shadow-sm ${className}`}>
      {children}
    </div>
  );
}

export function Alert({ children, variant = 'default' }) {
  const styles = {
    default: 'bg-primary/10 text-primary',
    destructive: 'bg-destructive/10 text-destructive',
    success: 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200',
  };
  return (
    <div className={`rounded p-2 text-sm ${styles[variant]}`}>
      {children}
    </div>
  );
}
