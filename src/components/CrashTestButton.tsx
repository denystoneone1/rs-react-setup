import { useState } from 'react';

export function CrashTestButton() {
  const [shouldThrow, setShouldThrow] = useState(false);

  if (shouldThrow) {
    throw new Error('Test error thrown by the "Throw test error" button.');
  }

  return (
    <button
      type="button"
      className="button button--small button--danger"
      onClick={() => setShouldThrow(true)}
    >
      Throw test error
    </button>
  );
}
