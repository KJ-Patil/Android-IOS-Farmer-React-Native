type CleanupHandler = () => void;

const cleanupHandlers: CleanupHandler[] = [];

/**
 * Register a callback to be executed when user signs out or auth session ends.
 */
export function registerAuthCleanup(handler: CleanupHandler) {
  cleanupHandlers.push(handler);
}

/**
 * Executes all registered store/storage cleanup routines.
 */
export function executeAuthCleanup() {
  cleanupHandlers.forEach((handler) => {
    try {
      handler();
    } catch (err) {
      // Ignore individual cleanup errors
    }
  });
}
