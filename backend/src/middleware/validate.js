import { ApiError } from '../utils/ApiError.js';

export function validateRequest({ body, query, params }) {
  return (req, _res, next) => {
    try {
      if (params) {
        const result = params.safeParse(req.params);
        if (!result.success) {
          throw ApiError.badRequest(result.error.issues[0]?.message || 'Invalid route parameters.');
        }
        req.validatedParams = result.data;
      }

      if (query) {
        const result = query.safeParse(req.query);
        if (!result.success) {
          throw ApiError.badRequest(result.error.issues[0]?.message || 'Invalid query parameters.');
        }
        req.validatedQuery = result.data;
      }

      if (body) {
        const result = body.safeParse(req.body);
        if (!result.success) {
          throw ApiError.badRequest(result.error.issues[0]?.message || 'Invalid request body.');
        }
        req.validatedBody = result.data;
      }

      return next();
    } catch (err) {
      return next(err);
    }
  };
}
