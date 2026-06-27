/**
 * Wraps an async route handler and forwards any thrown errors to Express's
 * next() so the global error middleware can handle them uniformly.
 *
 * @param {Function} fn  Async (req, res, next) route handler
 * @returns {Function}   Express-compatible middleware
 */
const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export default asyncHandler;