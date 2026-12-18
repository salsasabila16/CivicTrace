// Express 4 tidak meneruskan promise yang ditolak ke error handler.
export function asyncHandler(handler) {
  return (req, res, next) => {
    Promise.resolve(handler(req, res, next)).catch(next);
  };
}
