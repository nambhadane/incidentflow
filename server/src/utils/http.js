export class RequestError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

// Forward rejected promises to Express 4's error handler.
export const handle = action => (req, res, next) => {
  Promise.resolve(action(req, res, next)).catch(next);
};

export function checkVersion(req, document) {
  const expected = req.get('If-Match');
  if (expected === undefined) return;
  if (!/^(?:[0-9]+|"[0-9]+")$/.test(expected)) {
    throw new RequestError(400, 'Expected a numeric version in If-Match.');
  }
  if (Number(expected.replaceAll('"', '')) !== document.version) {
    throw new RequestError(409, 'This record changed. Refresh and try again.');
  }
}
